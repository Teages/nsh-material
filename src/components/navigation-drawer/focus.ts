/**
 * The navigation drawer's focus layer: the modal's open pass. It moves the screen reader AND the
 * keyboard focus onto the sheet's first interactive element — the caller's `initialFocus`, else
 * the destination list's active item — silently: no tooltip on the node it lands on reveals for a
 * pass the library made. A sheet that names no element (a `children` body without `initialFocus`)
 * gets the screen reader on the sheet itself and leaves the keyboard focus to the native modal
 * layer, whose own open pass lands on the sheet's first control.
 *
 * The Tab cycle is the native modal layer's too (`foundation/modal-surface`): nsh keeps Tab and
 * Shift+Tab among the sheet's own stops, wrapping at its ends, on the desktops and the web
 * (`crates/nsh-testing/src/screen.rs` `focus_scope`/`tab_stops`, `nsh-platform-web/web/nsh.js`
 * `trapTab`, `nsh-platform-macos/src/navigation.rs` `focus_scope`). The sheet adds no sentinels of
 * its own: a wrap target it could name (the active item, `initialFocus`) sits in the MIDDLE of the
 * cycle whenever the `header`, `footer` or `children` slots hold controls, and wrapping onto it
 * would cut those controls off.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/accessibility.md
 *   ("Initial focus", "Keyboard navigation")
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 *   (ModalNavigationDrawer / DismissibleNavigationDrawer: `focusRequester.requestFocus()` on open)
 * - nsh's crates/nsh-core/src/core/mod.rs `focus_opened_modals`: a dialog opening gives the
 *   keyboard focus to its first control unless a `focus()` inside it is queued in that commit
 */

import type { ViewRef } from 'nsh'
import type { NavigationDrawerProps } from './types'

import { effect, setAccessibilityFocus } from 'nsh'
import { focusSilently } from '../../foundation/focus'

/** What the open pass resolves its target from. */
export interface DrawerOpenFocusSources {
  /** The caller's `initialFocus` (a function is read when the pass asks). */
  initialFocus: () => NavigationDrawerProps['initialFocus']
  /** The destination list's active item: the roving group's ONE Tab stop. */
  activeItem: () => ViewRef | undefined
  /** The sheet's own container: the screen reader's landing when nothing inside is named. */
  surface: () => ViewRef | undefined
}

/** The open pass's target. */
export interface DrawerOpenFocusTarget {
  node: ViewRef
  /**
   * Whether the keyboard focus follows. The sheet's own container is no keyboard stop: a `focus()`
   * on it moves nothing, and the command alone makes nsh skip its first-control focus for the
   * opening dialog — so that pass is left to do it.
   */
  keyboard: boolean
}

/** The caller's `initialFocus`: a getter is read at open, for a node that does not exist yet. */
export function drawerRequestedFocus(initial: NavigationDrawerProps['initialFocus']): ViewRef | undefined {
  return typeof initial === 'function'
    ? initial()
    : initial
}

/**
 * The open pass's target (accessibility.md §Initial focus: the first interactive element): the
 * caller's `initialFocus`, else the active destination, else the sheet itself.
 */
export function drawerOpenFocusTarget(sources: DrawerOpenFocusSources): DrawerOpenFocusTarget | undefined {
  const requested = drawerRequestedFocus(sources.initialFocus())
  if (requested !== undefined)
    return { node: requested, keyboard: true }
  const item = sources.activeItem()
  if (item !== undefined)
    return { node: item, keyboard: true }
  const sheet = sources.surface()
  return sheet === undefined
    ? undefined
    : { node: sheet, keyboard: false }
}

/**
 * Binds the modal's open pass. The overlay mounts fresh per open, so this pass IS the open edge;
 * it waits for its target's node (a row reports its node as it mounts) and runs once.
 */
export function bindDrawerOpenFocus(input: DrawerOpenFocusSources & {
  /** The modal overlay only (a dock keeps the page's focus where it is). */
  enabled: () => boolean
}): void {
  let focused = false
  effect(() => {
    if (!input.enabled() || focused)
      return
    const target = drawerOpenFocusTarget(input)
    if (target === undefined)
      return
    focused = true
    // Screen-reader focus AND keyboard focus (the native layer's own auto-focus would land on
    // the sheet's first stop); for the sheet itself, the screen reader's alone.
    setAccessibilityFocus(target.node)
    if (target.keyboard)
      focusSilently(target.node)
  })
}
