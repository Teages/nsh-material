/**
 * Desktop multi-selection for an ordered collection of items: the pure state
 * transitions behind primary-modifier toggle, Shift ranges, range steps,
 * Space toggle, select-all and click-away clear, plus the reactive controller
 * that binds them to `nsh` signals and `rovingFocus`.
 *
 * References:
 * - .agents/skills/material-design/references/foundations/desktop/interaction.md
 *   §"Making multiple selections" ("Select one-by-one: Control + click, or
 *   Cmd + click (Mac)", "Select a range: Shift + click", "Select all: Control + A,
 *   or Cmd + A (Mac)")
 * - nsh's `.nsh/types/nsh/types.d.ts` (`Modifiers`, `PressEvent`, `KeyEvent`)
 * - `foundation/roving-focus` (the one-Tab-stop arrow movement the controller
 *   follows)
 *
 * The pure functions return a new state (or the same state when nothing
 * changed): disabled items ignore every transition, ranges skip them, and an
 * anchor that is present in the items is preserved across range operations.
 */

import type { Modifiers } from 'nsh'
import type { RovingFocus, RovingOrientation } from './roving-focus'

import { signal } from 'nsh'
import { rovingFirstIndex, rovingLastIndex, rovingNextIndex } from './roving-focus'

/** The modifier keys selection reads (a subset of nsh's `Modifiers`). */
export type MultiSelectModifiers = Partial<Modifiers>

/** One selectable item: its identity and whether it is skipped by selection. */
export interface MultiSelectItem<K> {
  id: K
  disabled?: boolean
}

/** The selection's pure state: what is selected, the range anchor and the focused item. */
export interface MultiSelectState<K> {
  selected: ReadonlySet<K>
  anchor: K | null
  focused: K | null
}

/** Whether the primary selection modifier (Cmd on Apple, Ctrl elsewhere) is held. */
export function isPrimarySelectModifier(modifiers: MultiSelectModifiers | undefined | null): boolean {
  return Boolean(modifiers?.platform || modifiers?.control)
}

/** The item's index in `items`, or -1 when it is not part of the collection. */
function findItem<K>(items: readonly MultiSelectItem<K>[], id: K): number {
  return items.findIndex(item => item.id === id)
}

/** Whether `id` names an enabled item in `items`. */
function isEnabledItem<K>(items: readonly MultiSelectItem<K>[], id: K): boolean {
  const index = findItem(items, id)
  return index >= 0 && items[index]?.disabled !== true
}

/** Every enabled id between the two indices (inclusive, either order). */
function enabledRange<K>(
  items: readonly MultiSelectItem<K>[],
  from: number,
  to: number,
): K[] {
  if (from < 0 || to < 0)
    return []
  const low = Math.min(from, to)
  const high = Math.max(from, to)
  const ids: K[] = []
  for (let index = low; index <= high; index++) {
    const item = items[index]
    if (item !== undefined && item.disabled !== true)
      ids.push(item.id)
  }
  return ids
}

/**
 * The base of a range: the existing anchor when it is still part of the
 * collection, else the focused item when it is, else the fallback (the
 * target or the next focused item).
 */
function rangeAnchor<K>(
  items: readonly MultiSelectItem<K>[],
  state: MultiSelectState<K>,
  fallback: K,
): K {
  if (state.anchor !== null && findItem(items, state.anchor) >= 0)
    return state.anchor
  if (state.focused !== null && findItem(items, state.focused) >= 0)
    return state.focused
  return fallback
}

/** Whether two sets hold exactly the same members. */
function sameMembers<K>(a: ReadonlySet<K>, b: ReadonlySet<K>): boolean {
  if (a.size !== b.size)
    return false
  for (const id of a) {
    if (!b.has(id))
      return false
  }
  return true
}

/**
 * A press on `targetId`:
 * - plain click selects only the target and anchors on it;
 * - primary-modifier click (Cmd/Ctrl) toggles the target and anchors on it;
 * - Shift-click replaces the selection with the enabled range from the anchor
 *   (falling back to focus, then the target) to the target;
 * - primary-modifier + Shift-click adds that range onto the existing selection.
 *
 * A disabled or missing target is a no-op (the same state is returned).
 */
export function multiSelectClick<K>(
  items: readonly MultiSelectItem<K>[],
  state: MultiSelectState<K>,
  targetId: K,
  modifiers?: MultiSelectModifiers,
): MultiSelectState<K> {
  if (!isEnabledItem(items, targetId))
    return state
  const primary = isPrimarySelectModifier(modifiers)
  const shift = modifiers?.shift === true
  if (!shift) {
    if (primary) {
      const selected = new Set(state.selected)
      if (selected.has(targetId))
        selected.delete(targetId)
      else
        selected.add(targetId)
      return { selected, anchor: targetId, focused: targetId }
    }
    return {
      selected: new Set([targetId]),
      anchor: targetId,
      focused: targetId,
    }
  }
  const base = rangeAnchor(items, state, targetId)
  const targetIndex = findItem(items, targetId)
  const baseIndex = findItem(items, base)
  const range = enabledRange(items, baseIndex, targetIndex)
  const selected = primary
    ? new Set(state.selected)
    : new Set<K>()
  for (const id of range)
    selected.add(id)
  return { selected, anchor: base, focused: targetId }
}

/**
 * A keyboard step to `nextFocusedId` (Arrow / Home / End after the roving
 * focus moved):
 * - with Shift, replace the selection with the enabled range from the anchor
 *   to the newly focused item (keeping the anchor);
 * - without Shift, only move the focus — the selection is untouched.
 *
 * A disabled or missing target is a no-op.
 */
export function multiSelectRangeStep<K>(
  items: readonly MultiSelectItem<K>[],
  state: MultiSelectState<K>,
  nextFocusedId: K,
  modifiers?: MultiSelectModifiers,
): MultiSelectState<K> {
  if (!isEnabledItem(items, nextFocusedId))
    return state
  if (modifiers?.shift !== true) {
    if (state.focused === nextFocusedId)
      return state
    return { selected: state.selected, anchor: state.anchor, focused: nextFocusedId }
  }
  const base = rangeAnchor(items, state, nextFocusedId)
  const nextIndex = findItem(items, nextFocusedId)
  const baseIndex = findItem(items, base)
  const selected = new Set(enabledRange(items, baseIndex, nextIndex))
  return { selected, anchor: base, focused: nextFocusedId }
}

/** Toggles `targetId` in the selection (Space on the focused item) and anchors on it. */
export function multiSelectToggle<K>(
  items: readonly MultiSelectItem<K>[],
  state: MultiSelectState<K>,
  targetId: K,
): MultiSelectState<K> {
  if (!isEnabledItem(items, targetId))
    return state
  const selected = new Set(state.selected)
  if (selected.has(targetId))
    selected.delete(targetId)
  else
    selected.add(targetId)
  return { selected, anchor: targetId, focused: targetId }
}

/** Selects every enabled item (Cmd/Ctrl+A); disabled items are skipped. */
export function multiSelectAll<K>(
  items: readonly MultiSelectItem<K>[],
  state: MultiSelectState<K>,
): MultiSelectState<K> {
  const selected = new Set<K>()
  for (const item of items) {
    if (item.disabled !== true)
      selected.add(item.id)
  }
  if (sameMembers(state.selected, selected))
    return state
  return { selected, anchor: state.anchor, focused: state.focused }
}

/** Clears the selection and resets the anchor (Escape); the focus stays put. */
export function multiSelectClear<K>(state: MultiSelectState<K>): MultiSelectState<K> {
  if (state.selected.size === 0 && state.anchor === null)
    return state
  return {
    selected: new Set<K>(),
    anchor: null,
    focused: state.focused,
  }
}

/** How a keyboard step moves the focus (wired to `rovingFocus`'s `move`/`home`/`end`). */
export type MultiSelectStep = 'next' | 'previous' | 'first' | 'last'

/** What the reactive controller reads from its caller. */
export interface MultiSelectOptions<K> {
  /** The items, in order (a reactive accessor). */
  items: () => readonly MultiSelectItem<K>[]
  /** Controlled selection: read here and reported through `onSelectionChange`. */
  selected?: () => ReadonlySet<K> | readonly K[]
  /** Called with the next selection when the selection changes. */
  onSelectionChange?: (selected: ReadonlySet<K>) => void
  /** Uncontrolled starting selection. */
  initialSelected?: readonly K[]
  /** Uncontrolled starting anchor. */
  initialAnchor?: K | null
  /** Uncontrolled starting focused item. */
  initialFocused?: K | null
  /** Whether the group answers input (a reactive accessor; default true). */
  enabled?: () => boolean
  /**
   * The group's roving focus: the Shift+Arrow/Home/End steps move it and read
   * the item it landed on. Its `onActivate` should report the new focus back
   * (`rangeStep(id, {})`) so the controller's `focused()` follows plain arrows.
   */
  roving?: RovingFocus
  /** Which arrows the key bindings and `handleKey` answer (default `'vertical'`). */
  orientation?: RovingOrientation
}

/** Per-call override for `keyBindings`. */
export interface MultiSelectKeyBindingsOptions {
  /** Which arrows the bindings include (overrides the controller's `orientation`). */
  orientation?: RovingOrientation
}

/** A key event shaped like nsh's `KeyEvent` (only the fields selection reads). */
export interface MultiSelectKeyEvent {
  key: string
  modifiers?: MultiSelectModifiers
}

/** A press event shaped like nsh's `PressEvent` (only the fields selection reads). */
export interface MultiSelectPressEvent {
  modifiers?: MultiSelectModifiers
}

/** The reactive multi-selection controller (`createMultiSelect`). */
export interface MultiSelect<K> {
  /** The current selection (the controlled accessor when controlled). */
  selected: () => ReadonlySet<K>
  isSelected: (id: K) => boolean
  /** The range anchor. */
  anchor: () => K | null
  /** The focused item. */
  focused: () => K | null
  /** The full pure state of the controller right now. */
  state: () => MultiSelectState<K>
  /** Applies a press's selection rule (reads `event.modifiers`). */
  handlePress: (id: K, event?: MultiSelectPressEvent) => boolean
  /** Toggles one item (Space on the focused item). */
  toggle: (id: K) => boolean
  /** Selects every enabled item (Cmd/Ctrl+A). */
  selectAll: () => boolean
  /** Clears the selection and resets the anchor (Escape). */
  clear: () => boolean
  /** Moves focus to `nextFocusedId`, extending the range when Shift is held. */
  rangeStep: (nextFocusedId: K, modifiers?: MultiSelectModifiers) => boolean
  /** Applies the keyboard rules (`Shift+Arrow*`, `Shift+Home`/`End`, `Mod+A`, `Space`, `Escape`). */
  handleKey: (event: MultiSelectKeyEvent) => boolean
  /** The handlers to spread into `keymap.bind` for the selection shortcuts. */
  keyBindings: (options?: MultiSelectKeyBindingsOptions) => Record<string, () => void>
}

/**
 * Builds the reactive multi-selection controller. Call it from a component
 * body (its signals and roving follow the caller's lifetime); it works in
 * uncontrolled mode or controlled through a `selected` accessor and
 * `onSelectionChange`.
 */
export function createMultiSelect<K>(options: MultiSelectOptions<K>): MultiSelect<K> {
  const controlled = options.selected !== undefined
  const uncontrolled = signal<ReadonlySet<K>>(new Set(options.initialSelected ?? []))
  const anchorSignal = signal<K | null>(options.initialAnchor ?? null)
  const focusedSignal = signal<K | null>(options.initialFocused ?? null)
  const items = () => options.items()
  const isEnabled = () => options.enabled?.() ?? true
  const normalize = (value: ReadonlySet<K> | readonly K[]): ReadonlySet<K> =>
    Array.isArray(value)
      ? new Set(value)
      : value as ReadonlySet<K>
  const selected = (): ReadonlySet<K> => controlled && options.selected !== undefined
    ? normalize(options.selected())
    : uncontrolled()
  const state = (): MultiSelectState<K> => ({
    selected: selected(),
    anchor: anchorSignal(),
    focused: focusedSignal(),
  })
  const apply = (next: MultiSelectState<K>): boolean => {
    const previous = selected()
    const selectionChanged = !sameMembers(previous, next.selected)
    const anchorChanged = next.anchor !== anchorSignal()
    const focusChanged = next.focused !== focusedSignal()
    if (!selectionChanged && !anchorChanged && !focusChanged)
      return false
    if (selectionChanged && !controlled)
      uncontrolled.set(next.selected)
    if (anchorChanged)
      anchorSignal.set(next.anchor)
    if (focusChanged)
      focusedSignal.set(next.focused)
    if (selectionChanged)
      options.onSelectionChange?.(next.selected)
    return true
  }
  const disabledAt = (index: number) => items()[index]?.disabled === true
  const focusedIndex = () => {
    const focused = focusedSignal()
    return focused === null
      ? -1
      : findItem(items(), focused)
  }
  /** Moves the focus one step (through the roving group when wired, else over `items`). */
  const moveTo = (step: MultiSelectStep): K | undefined => {
    const list = items()
    const roving = options.roving
    if (roving !== undefined) {
      if (step === 'next')
        roving.move(1)
      else if (step === 'previous')
        roving.move(-1)
      else if (step === 'first')
        roving.home()
      else
        roving.end()
      return list[roving.active()]?.id
    }
    const movement = { wrap: false, disabled: disabledAt }
    let index = -1
    if (step === 'first') {
      index = rovingFirstIndex(list.length, movement)
    }
    else if (step === 'last') {
      index = rovingLastIndex(list.length, movement)
    }
    else {
      index = rovingNextIndex(focusedIndex(), step === 'next'
        ? 1
        : -1, list.length, movement)
    }
    return index < 0
      ? undefined
      : list[index]?.id
  }
  const toggle = (id: K): boolean =>
    isEnabled() && apply(multiSelectToggle(items(), state(), id))
  const selectAll = (): boolean =>
    isEnabled() && apply(multiSelectAll(items(), state()))
  const clear = (): boolean =>
    isEnabled() && apply(multiSelectClear(state()))
  const rangeStep = (nextFocusedId: K, modifiers?: MultiSelectModifiers): boolean =>
    isEnabled() && apply(multiSelectRangeStep(items(), state(), nextFocusedId, modifiers))
  const handlePress = (id: K, event?: MultiSelectPressEvent): boolean =>
    isEnabled() && apply(multiSelectClick(items(), state(), id, event?.modifiers))
  const toggleFocused = (): boolean => {
    const focused = focusedSignal()
    return focused === null
      ? false
      : toggle(focused)
  }
  const stepFocus = (step: MultiSelectStep): boolean => {
    if (!isEnabled())
      return false
    // Snapshot the state BEFORE moving: with a roving group wired, move/home/end
    // fires `onActivate` synchronously (the caller usually reports the new
    // focus through `rangeStep(id, {})`), which would otherwise overwrite the
    // starting focus before the range is computed — losing it as the anchor
    // when there is no anchor yet (Shift on a freshly Tab-focused row).
    const before = state()
    const next = moveTo(step)
    if (next === undefined)
      return false
    return apply(multiSelectRangeStep(items(), before, next, { shift: true }))
  }
  const handleKey = (event: MultiSelectKeyEvent): boolean => {
    if (!isEnabled())
      return false
    const key = event.key.toLowerCase()
    const modifiers = event.modifiers
    if (key === 'escape' || key === 'esc')
      return clear()
    if (key === ' ' || key === 'space' || key === 'spacebar')
      return toggleFocused()
    if (modifiers?.shift === true) {
      const orientation = options.orientation ?? 'vertical'
      const vertical = orientation !== 'horizontal'
      const horizontal = orientation !== 'vertical'
      if (vertical && (key === 'arrowdown' || key === 'down'))
        return stepFocus('next')
      if (vertical && (key === 'arrowup' || key === 'up'))
        return stepFocus('previous')
      if (horizontal && (key === 'arrowright' || key === 'right'))
        return stepFocus('next')
      if (horizontal && (key === 'arrowleft' || key === 'left'))
        return stepFocus('previous')
      if (key === 'home')
        return stepFocus('first')
      if (key === 'end')
        return stepFocus('last')
      return false
    }
    if (isPrimarySelectModifier(modifiers) && key === 'a')
      return selectAll()
    return false
  }
  const keyBindings = (bindingOptions: MultiSelectKeyBindingsOptions = {}): Record<string, () => void> => {
    const orientation = bindingOptions.orientation ?? options.orientation ?? 'vertical'
    const bindings: Record<string, () => void> = {}
    if (orientation !== 'horizontal') {
      bindings['shift+down'] = () => {
        stepFocus('next')
      }
      bindings['shift+up'] = () => {
        stepFocus('previous')
      }
    }
    if (orientation !== 'vertical') {
      bindings['shift+right'] = () => {
        stepFocus('next')
      }
      bindings['shift+left'] = () => {
        stepFocus('previous')
      }
    }
    bindings['shift+home'] = () => {
      stepFocus('first')
    }
    bindings['shift+end'] = () => {
      stepFocus('last')
    }
    bindings['mod+a'] = () => {
      selectAll()
    }
    bindings.space = () => {
      toggleFocused()
    }
    bindings.escape = () => {
      clear()
    }
    return bindings
  }

  return {
    selected,
    isSelected: (id: K) => selected().has(id),
    anchor: () => anchorSignal(),
    focused: () => focusedSignal(),
    state,
    handlePress,
    toggle,
    selectAll,
    clear,
    rangeStep,
    handleKey,
    keyBindings,
  }
}
