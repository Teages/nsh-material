/**
 * The Side sheet's focus layer: the open pass onto the close button, the Tab-cycle wrap targets and
 * the ring the pinned theme's null focus rows cannot paint.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/accessibility.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SideSheetFocusNodes, SideSheetOverlayModel } from './model'
import type { SideSheetProps } from './types'

import { effect, setAccessibilityFocus } from 'nsh'

/**
 * NOTE: `md.sys.state.focusIndicator` is null in the pinned theme, so the ring
 * lives in these classes. `focus-visible:` keeps a tap-moved focus ringless.
 */
export const SIDE_SHEET_FOCUS_CLASS = 'focus-visible:outline-3 focus-visible:outline-offset-2'

/** The ring's colour for those classes. */
export function sideSheetFocusRing(md: BaseTheme) {
  return {
    color: md.sys.color.secondary(),
  }
}

/** Shift+Tab off the first control: the leading button when it has a handler, else the close. */
export function sideSheetFocusFirst(props: SideSheetProps, nodes: SideSheetFocusNodes) {
  if (props.onLeadingPress !== undefined && nodes.leading !== undefined) {
    nodes.leading.focus()
    return
  }
  nodes.close?.focus()
}

/** Tab off the last control: the last enabled action, else the close. */
export function sideSheetFocusLast(props: SideSheetProps, nodes: SideSheetFocusNodes) {
  const actions = props.actions ?? []
  for (let i = actions.length - 1; i >= 0; i--) {
    const node = nodes.actions[i]
    if (node !== undefined && actions[i]?.disabled !== true) {
      node.focus()
      return
    }
  }
  nodes.close?.focus()
}

/** The native focus scope needs a focus inside on open: the close button. */
export function bindSideSheetOpenFocus(model: SideSheetOverlayModel) {
  effect(() => {
    const node = model.closeNode()
    if (!model.open() || node === undefined)
      return
    node.focus()
    setAccessibilityFocus(node)
  })
}
