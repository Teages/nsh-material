/**
 * Roving focus for a one-Tab-stop group (radio groups, segmented rows,
 * toolbars): exactly one item is the group's Tab stop, the arrow keys move the
 * keyboard focus inside it, and Home/End jump to the ends — plus the web host's
 * refocus once a Tab-stop change has landed (`rovingWebHandoff`).
 *
 * References:
 * - .agents/skills/nsh-development/source-code/website/docs/accessibility.md
 *   (keyboard focus: a view is a Tab stop when it takes presses or says
 *   `focusable`; `ViewRef.focus()` moves the keyboard focus)
 * - .agents/skills/nsh-development/source-code/crates/nsh-core/src/props.rs
 *   (`focus_stop`, `keymap`)
 * - .agents/skills/material-design/references/components/radio-button/
 *   accessibility.md ("Arrows: Moves focus and selects the previous or next
 *   radio button. Wraps focus and selection between the first and last radio
 *   buttons.")
 *
 * The group keeps its own roles, labels and states: this module only moves
 * focus, and reports the movement so a select-on-focus group can commit.
 *
 * A group that declares `id` addresses its items by IDENTITY instead of
 * position, which is what keeps the stop and the keyboard focus on the same
 * element when a caller re-orders the list. It relies on the framework rule
 * for keyed rows (website/docs/coding-guides.md §"Understand what runs once
 * and what runs again": "A row of `each` / `<Each>` | When its key first
 * appears | Never; its item and index signals change"): a row's identity is
 * therefore taken when the row is BUILT, never re-read from its index. When the
 * active item leaves the list its identity stops resolving, `active()` is -1,
 * and the focus leaving the group lets the effect below re-seat the stop at
 * `initial()` — there is no separate removal rule.
 */

import type { ViewRef } from 'nsh'
import { cleanup, computed, effect, keymap, platform, signal } from 'nsh'

/** Which arrows a group answers (a grid answers all four). */
export type RovingOrientation = 'horizontal' | 'vertical' | 'grid'

/** The options every pure movement helper takes. */
export interface RovingIndexOptions {
  /** Items that cannot take focus (skipped by every movement). Default: none. */
  disabled?: (index: number) => boolean
  /** Move past the ends (default true). When false a movement past the end is a no-op. */
  wrap?: boolean
}

/** The first enabled item, or -1 when there is none. */
export function rovingFirstIndex(count: number, options: RovingIndexOptions = {}): number {
  const n = Number.isFinite(count)
    ? Math.floor(count)
    : 0
  const disabled = options.disabled
  for (let index = 0; index < n; index++) {
    if (!(disabled?.(index) ?? false))
      return index
  }
  return -1
}

/** The last enabled item, or -1 when there is none. */
export function rovingLastIndex(count: number, options: RovingIndexOptions = {}): number {
  const n = Number.isFinite(count)
    ? Math.floor(count)
    : 0
  const disabled = options.disabled
  for (let index = n - 1; index >= 0; index--) {
    if (!(disabled?.(index) ?? false))
      return index
  }
  return -1
}

/**
 * The index `delta` items away from `from`, skipping disabled items and
 * wrapping past the ends unless `wrap` is off. `from = -1` (nothing active
 * yet) lands on the first enabled item going forward and the last going
 * backward. Returns -1 when there is no target (an empty group, every item
 * disabled, or a boundary with `wrap` off).
 *
 * PURE — the whole movement contract lives here; the group binding below only
 * applies it.
 */
export function rovingNextIndex(
  from: number,
  delta: 1 | -1,
  count: number,
  options: RovingIndexOptions = {},
): number {
  const n = Number.isFinite(count)
    ? Math.floor(count)
    : 0
  if (n <= 0)
    return -1
  const wrap = options.wrap ?? true
  const disabled = options.disabled
  const start = Number.isFinite(from)
    ? Math.floor(from)
    : -1
  // From "nothing active": start just outside the end the movement comes from,
  // so the first step lands on that end's first enabled item.
  let cursor = start < 0 || start >= n
    ? (delta > 0
        ? -1
        : n)
    : start
  for (let step = 0; step < n; step++) {
    cursor += delta
    if (cursor < 0) {
      if (!wrap)
        return -1
      cursor = n - 1
    }
    else if (cursor >= n) {
      if (!wrap)
        return -1
      cursor = 0
    }
    if (!(disabled?.(cursor) ?? false))
      return cursor
  }
  return -1
}

/** What a group tells the helper about itself. */
export interface RovingFocusOptions {
  /** The item count (a reactive accessor). */
  count: () => number
  /**
   * The item's identity at `index` — the value the group keys its rows by (a
   * chip's `id`). Items are then addressed by identity: the Tab stop is the
   * item the user last focused, so a re-order moves it with that item instead
   * of handing it to whatever lands on the position. An item without an id
   * falls back to its position, the same fallback the group's list key uses;
   * ids are unique because they are that list's keys. Omit it and items are
   * addressed by position (every read stays O(1)).
   */
  id?: (index: number) => string | undefined
  /** The arrows the group answers (default `"vertical"`). */
  orientation?: RovingOrientation
  /** Move past the ends (default true). */
  wrap?: boolean
  /** Items that cannot take focus (a reactive predicate). */
  disabled?: (index: number) => boolean
  /**
   * The item that owns the group's Tab stop — a select-on-focus group returns
   * its selected item, a focus-only group the item it wants entered at. An
   * unusable value (out of range, disabled) falls back to the first enabled
   * item (a reactive accessor).
   */
  initial?: () => number
  /** Called after an arrow/Home/End moved the focus there (commit the selection here). */
  onActivate?: (index: number) => void
}

/** The `ref`/`onFocus`/`onBlur` an item carries. */
export interface RovingItemProps {
  ref: (node: ViewRef) => void
  onFocus: () => void
  onBlur: () => void
}

/** The handle a group spreads into its items. */
export interface RovingFocus {
  /** The active item's index (-1: the group has none, or the active item left). */
  active: () => number
  /** The active item's identity (`active()` as the item, not as a position). */
  activeKey: () => string | undefined
  /** The identity of the item at `index`. */
  key: (index: number) => string
  /** Whether item `index` is the group's single Tab stop. */
  isStop: (index: number) => boolean
  /**
   * The `ref`/`onFocus`/`onBlur` an item must carry. `focusable` is the
   * caller's: spread `isStop(index)` into it (a disabled item is never a stop).
   */
  itemProps: (index: number) => RovingItemProps
  /** The node item `index` reported (the web handoff re-focuses it). */
  node: (index: number) => ViewRef | undefined
  /** Moves the focus one item forward/backward (wrapping and skipping). */
  move: (delta: 1 | -1) => void
  /** Focuses the first/last enabled item. */
  home: () => void
  end: () => void
}

/**
 * Builds the group's roving focus. Call it from a component body: the signals
 * and effects it creates live with the group.
 */
export function rovingFocus(options: RovingFocusOptions): RovingFocus {
  const count = () => {
    const n = options.count()
    return Number.isFinite(n)
      ? Math.max(0, Math.floor(n))
      : 0
  }
  const disabledAt = (index: number) => options.disabled?.(index) ?? false
  const movement = { wrap: options.wrap, disabled: disabledAt }
  /** The Tab stop the group wants: the requested item, else the first enabled. */
  const initial = () => {
    const n = count()
    const wanted = options.initial?.() ?? -1
    return Number.isInteger(wanted) && wanted >= 0 && wanted < n && !disabledAt(wanted)
      ? wanted
      : rovingFirstIndex(n, movement)
  }
  const keyed = options.id !== undefined
  /**
   * The item's identity at `index`: the group's own `id`, else its position —
   * the same fallback its list key uses. A positional group keeps every read
   * of it O(1) (its keys are `#index`, parsed back rather than looked up).
   */
  const keyAt = (index: number) => {
    if (!keyed)
      return `#${index}`
    const id = options.id?.(index)
    return id === undefined
      ? `#${index}`
      : `id:${id}`
  }
  /** The keyed group's identity → index map (read only in keyed mode). */
  const positions = computed(() => {
    const map = new Map<string, number>()
    for (let index = 0; index < count(); index++)
      map.set(keyAt(index), index)
    return map
  })
  const indexOfKey = (key: string | undefined) => {
    if (key === undefined)
      return -1
    return keyed
      ? positions().get(key) ?? -1
      : Number(key.slice(1))
  }
  /** The identity of the group's Tab stop — the one item state this module owns. */
  const activeKey = signal(keyAt(initial()))
  /** The active item's CURRENT index (a keyed group follows its item when the list re-orders). */
  const active = () => indexOfKey(activeKey())
  const focused = signal(false)
  /** The item nodes, by identity (the arrows move the keyboard focus through them). */
  const nodes = new Map<string, ViewRef>()

  // While the focus is OUTSIDE the group, the Tab stop follows the group's own
  // choice (a value change from the caller moves it); inside, the user's
  // arrows own it.
  effect(() => {
    if (focused())
      return
    const next = keyAt(initial())
    if (next !== activeKey())
      activeKey.set(next)
  })

  const focusAt = (index: number) => {
    if (index < 0 || !(index < count()) || disabledAt(index))
      return
    const key = keyAt(index)
    if (key === activeKey()) {
      nodes.get(key)?.focus()
      return
    }
    activeKey.set(key)
    nodes.get(key)?.focus()
    options.onActivate?.(index)
  }

  /** One item forward/backward, wrapped and skipping as the group configured. */
  const move = (delta: 1 | -1) => {
    focusAt(rovingNextIndex(active(), delta, count(), movement))
  }

  // The arrows and Home/End exist only while the focus is inside the group:
  // `keymap` is app-wide, so the effect's gate is what scopes it (and its
  // cleanup unbinds when the focus leaves).
  effect(() => {
    if (!focused())
      return
    const orientation = options.orientation ?? 'vertical'
    const bindings: Record<string, () => void> = {}
    if (orientation !== 'horizontal') {
      bindings.down = () => move(1)
      bindings.up = () => move(-1)
    }
    if (orientation !== 'vertical') {
      bindings.right = () => move(1)
      bindings.left = () => move(-1)
    }
    bindings.home = () => focusAt(rovingFirstIndex(count(), movement))
    bindings.end = () => focusAt(rovingLastIndex(count(), movement))
    const unbind = keymap.bind(bindings, { repeat: true })
    cleanup(unbind)
  })

  return {
    active,
    activeKey: () => activeKey(),
    key: keyAt,
    isStop: (index: number) => keyAt(index) === activeKey(),
    itemProps: (index: number) => {
      // The row's identity, taken where the row is built (see the header): the
      // row's item and index signals change, its identity does not.
      const key = keyAt(index)
      return {
        ref: (node: ViewRef) => {
          nodes.set(key, node)
        },
        onFocus: () => {
          focused.set(true)
          activeKey.set(key)
        },
        onBlur: () => {
          focused.set(false)
        },
      }
    },
    node: (index: number) => nodes.get(keyAt(index)),
    move,
    home: () => focusAt(rovingFirstIndex(count(), movement)),
    end: () => focusAt(rovingLastIndex(count(), movement)),
  }
}

/** The caller's own per-item focus/blur handlers, which run after the group's. */
export interface RovingHandoffItem {
  onFocus?: () => void
  /** A handoff blur skips it, like the group's own (see `rovingWebHandoff`). */
  onBlur?: () => void
}

/** What `rovingWebHandoff` hands a group. */
export interface RovingWebHandoff {
  /**
   * The `ref`/`onFocus`/`onBlur` item `index` must carry INSTEAD of
   * `roving.itemProps(index)` (it wraps that binding and keeps its node).
   */
  itemProps: (index: number, item?: RovingHandoffItem) => RovingItemProps
}

/**
 * Web's focus handoff after a Tab-stop change, for a group that re-focuses once
 * the new stop exists.
 *
 * TODO(nsh-web): a view's `focusable` lands one commit after the stop moved, so
 * the `focus()` that moved with the arrows is a no-op and the host drops the
 * keyboard focus onto the body — remove when `ViewRef.focus()` reaches a view in
 * the turn its Tab stop is assigned (then the group's own `focus()` suffices).
 */
export function rovingWebHandoff(roving: RovingFocus): RovingWebHandoff {
  /** Whether the keyboard focus is inside the group (a handoff blur keeps it). */
  let keyed = false
  effect(() => {
    const index = roving.active()
    if (platform.os !== 'web' || !keyed || index < 0)
      return
    const node = roving.node(index)
    if (node === undefined)
      return
    const timer = setTimeout(() => {
      // The identity that moved, not its index: a re-order may have moved the
      // item meanwhile, and the stop is still the same item.
      if (!keyed || roving.node(roving.active()) !== node)
        return
      node.focus()
    }, 0)
    cleanup(() => clearTimeout(timer))
  })
  return {
    itemProps: (index: number, item?: RovingHandoffItem) => {
      const key = roving.key(index)
      const base = roving.itemProps(index)
      return {
        ref: base.ref,
        onFocus: () => {
          keyed = true
          base.onFocus()
          item?.onFocus?.()
        },
        onBlur: () => {
          // The active identity already moved: this blur is the handoff itself.
          if (roving.activeKey() !== key)
            return
          keyed = false
          base.onBlur()
          item?.onBlur?.()
        },
      }
    },
  }
}
