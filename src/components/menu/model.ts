/**
 * Menu's surface model: the signals a row, a key or the open pass writes, the row registry
 * and keyboard focus model built on them, and the values the panel resolves through the
 * token trees. Every member is a closure over the same props object — the surface body
 * runs once, so a style expression is where a read becomes a dependency. Placement stays
 * out: the render layers call `./layout` and `./data` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { Motion } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { MenuContextValue, MenuFocusRow } from './context'
import type { MenusTokenContract, MenuTokenContract } from './tokens'
import type { MenuColor, MenuProps, MenuVariant } from './types'

import { effect, Keyboard, platform, setAccessibilityFocus, signal, untracked, windowSize } from 'nsh'
import { menuMaxHeight } from './geometry'

/** The menu's own props plus the unmount report; `{...props}` keeps every prop a getter. */
export type MenuSurfaceProps = MenuProps & { onExited: () => void, onCancel: () => void }

export function createMenuModel(
  props: MenuSurfaceProps,
  input: {
    md: BaseTheme
    tokens: ComponentTokenTree<MenuTokenContract>
    menus: ComponentTokenTree<MenusTokenContract>
    /** The panel's entrance handle (the surface creates it, `./motion` plays it both ways). */
    panel: Motion
  },
) {
  const { md, tokens, menus, panel } = input
  const variant = (): MenuVariant => props.variant ?? 'expressive'
  const color = (): MenuColor => props.color ?? 'standard'
  const expressive = () => variant() === 'expressive'
  // The placement the core actually used (overlay mode only; null until the
  // first placement).
  const placed = signal<'top' | 'bottom' | 'left' | 'right' | null>(null)
  // The room on the placed side, as the Overlay last told it (`onPosition`'s
  // `available.height`); null until the first placement, and always in-place.
  const availableHeight = signal<number | null>(null)
  /**
   * The scroll cap: an anchored menu takes the room on its side, never more than
   * `maxHeight`; before the first placement — and always in the in-place mode — the
   * androidx-derived window cap stands in.
   */
  const capHeight = (): number => {
    const fallback = props.maxHeight ?? menuMaxHeight(windowSize().height)
    if (!props.anchor)
      return fallback
    const room = availableHeight()
    if (room === null)
      return fallback
    return props.maxHeight !== undefined
      ? Math.min(props.maxHeight, room)
      : room
  }
  /** The panel's content as last measured (its vertical padding included); 0 until then. */
  const contentHeight = signal(0)
  /**
   * Whether the entries sit in a Scroll: a scrollable menu whose measured content is
   * taller than its cap. Decided on measurements alone, never on the groups: the content
   * box lays out at its natural height in and out of the Scroll alike, so mounting one
   * cannot change what mounted it. Until then a menu is unclipped, and one that fits
   * stays so (a Scroll would cut its groups' shadows off at the panel's edges).
   */
  const scrolling = () => props.scrollable === true && contentHeight() > capHeight() + 0.5
  // The open cascading submenu (at most one). The panel drops its clipping while one is
  // open, or the side panel would be cut off at the parent's edge.
  const submenuPath = signal<readonly unknown[]>([])
  const rowsVersion = signal(0)
  const focusWithin = signal(false)
  /** The row holding the keyboard focus, by identity. */
  const activeRow = signal<MenuFocusRow | null>(null)
  /** A panel whose first row should take the focus as soon as it has rows (a plain request). */
  let pendingPanel: { panel: unknown | null } | null = null
  /** Bumped by a handler's `focusPanel` request so the panel-focus effect re-runs. */
  const panelFocusRequest = signal(0)
  /** Whether a body registration has not been published yet. */
  let rowsPending = false
  /** The panel's rows in tree order (row bodies run in tree order). */
  const rows: MenuFocusRow[] = []
  /** Registered groups per panel (`null` = root), in tree order. */
  const groupsVersion = signal(0)
  /** Whether a body group registration has not been published yet. */
  let groupsPending = false
  const groups: { panel: unknown | null }[] = []
  const groupsOf = (panel: unknown | null) => {
    groupsVersion()
    return groups.filter(group => group.panel === panel)
  }
  const rowsOf = (panel: unknown | null) => {
    rowsVersion()
    return rows.filter(row => row.panel === panel)
  }
  /**
   * The rows of one panel the roving focus walks, in order — the arrows' and
   * type-ahead's search space. Disabled rows stay in the chain: the hub says
   * disabled menu items can receive focus but aren't selectable, and only
   * hidden submenu rows are out.
   */
  const focusableRowsOf = (panel: unknown | null) =>
    rowsOf(panel).filter(row => !row.hidden())
  const parentRowOf = (panel: unknown | null) => {
    if (panel == null)
      return null
    rowsVersion()
    return rows.find(row => row.token === panel) ?? null
  }
  const focusRow = (row: MenuFocusRow | null) => {
    activeRow.set(row)
    const node = row?.node()
    if (!row || !node)
      return
    node.focus()
    setAccessibilityFocus(node)
    // Accessibility focus lands on the DOM node without the keyboard `onFocus` the web
    // player requires (`:focus-visible` / `_focusCall`); latch so the keymap installs.
    row.noteFocus()
    if (platform.os === 'web') {
      // Web's `focus()` only moves a view that is already a tab stop, and the stop
      // flips on the next commit.
      setTimeout(() => row.node()?.focus(), 0)
    }
  }
  const menuContext: MenuContextValue = {
    path: () => submenuPath(),
    variant,
    color,
    active: () => activeRow(),
    isStop: (row) => {
      const current = focusWithin()
        ? activeRow()
        : null
      if (current)
        return current === row
      return focusableRowsOf(null)[0] === row
    },
    focusWithin: () => focusWithin(),
    setFocus: focused => focusWithin.set(focused),
    noteFocus: (row) => {
      focusWithin.set(true)
      activeRow.set(row)
    },
    focusRow,
    rowsOf,
    parentRowOf,
    focusPanel: (panel) => {
      pendingPanel = { panel }
      panelFocusRequest.update(n => n + 1)
    },
    openAt: (token, parent) => {
      const current = submenuPath()
      const at = parent == null
        ? -1
        : current.indexOf(parent)
      submenuPath.set(at >= 0
        ? [
            ...current.slice(0, at + 1),
            token,
          ]
        : [token])
    },
    closeAll: () => submenuPath.set([]),
    closeChildrenOf: (parent) => {
      if (parent == null) {
        submenuPath.set([])
        return
      }
      const current = submenuPath()
      const at = current.indexOf(parent)
      if (at >= 0 && at + 1 < current.length)
        submenuPath.set(current.slice(0, at + 1))
    },
    closeFrom: (token) => {
      const current = submenuPath()
      const at = current.indexOf(token)
      submenuPath.set(at < 0
        ? current
        : current.slice(0, at))
    },
    registerRow: (row) => {
      rows.push(row)
      rowsPending = true
      return {
        sync: () => {
          if (!rowsPending)
            return
          rowsPending = false
          rowsVersion.update(n => n + 1)
        },
        unregister: () => {
          const at = rows.indexOf(row)
          if (at < 0)
            return
          rows.splice(at, 1)
          // A row that leaves takes the focus latch with it.
          if (activeRow() === row)
            activeRow.set(null)
          rowsVersion.update(n => n + 1)
        },
      }
    },
    groupCount: panel => groupsOf(panel).length,
    registerGroup: (panel) => {
      const entry = { panel }
      groups.push(entry)
      groupsPending = true
      return {
        sync: () => {
          if (!groupsPending)
            return
          groupsPending = false
          groupsVersion.update(n => n + 1)
        },
        index: () => groupsOf(panel).indexOf(entry),
        count: () => groupsOf(panel).length,
        unregister: () => {
          const at = groups.indexOf(entry)
          if (at < 0)
            return
          groups.splice(at, 1)
          groupsVersion.update(n => n + 1)
        },
      }
    },
  }

  // The first row takes the focus on open, disabled rows included: the hub says a
  // disabled menu item can receive focus (it just cannot be selected). Once per open —
  // later registrations must not yank the focus back. A panel that starts (or stops)
  // scrolling after its first layout remounts its rows, and the focused one leaves with
  // them: the new first row takes the focus again, whether this pass runs before or
  // after the remount.
  let focusedForOpen = false
  let focusedScrolling: boolean | null = null
  let focusedRow: MenuFocusRow | null = null
  effect(() => {
    const scrollingNow = scrolling()
    if (!props.open) {
      focusedForOpen = false
      focusedRow = null
      return
    }
    if (focusedForOpen && focusedScrolling === scrollingNow)
      return
    if (props.focusOnOpen === false)
      return
    const first = focusableRowsOf(null)[0]
    if (!first)
      return
    // Still the row focused before: this pass ran before the remount, and focusing it
    // again would only be undone when it unmounts. The rows the remount registers
    // bring the next pass.
    if (first === focusedRow)
      return
    focusedForOpen = true
    focusedScrolling = scrollingNow
    focusedRow = first
    // The focus transfer and its latches are imperative; keep their writes outside
    // the effect's tracking scope.
    untracked(() => focusRow(first))
  })

  // The queued panel focus: a submenu's rows register when its panel mounts, so the
  // request waits for them; a request for a panel no longer on the open path is stale.
  effect(() => {
    panelFocusRequest()
    const pending = pendingPanel
    if (pending === null)
      return
    if (pending.panel != null && !menuContext.path().includes(pending.panel)) {
      pendingPanel = null
      return
    }
    const list = rowsOf(pending.panel)
    const target = focusableRowsOf(pending.panel)[0] ?? list[0]
    if (target === undefined)
      return
    pendingPanel = null
    untracked(() => focusRow(target))
  })

  // The outside-press dismissal, keyboard first: the panel, the field or nothing may
  // hold focus when the press or Escape lands.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  return {
    props,
    md,
    tokens,
    menus,
    variant,
    color,
    expressive,
    panel,
    placed,
    availableHeight,
    capHeight,
    contentHeight,
    scrolling,
    submenuPath,
    focusWithin,
    activeRow,
    focusableRowsOf,
    focusRow,
    parentRowOf,
    menuContext,
    dismiss,
    cancel: props.onCancel,
  }
}

export type MenuModel = ReturnType<typeof createMenuModel>
