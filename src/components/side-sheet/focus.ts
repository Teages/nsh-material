/**
 * The Side sheet's focus layer: the open pass onto the close button (silent: no tooltip reveals
 * for it) and the Tab-cycle wrap targets (ordinary focuses: a Tab that wraps onto the close button
 * reveals its tooltip as any keyboard focus does).
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { SideSheetFocusNodes, SideSheetOverlayModel } from './model'
import type { SideSheetProps } from './types'

import { effect, setAccessibilityFocus } from 'nsh'
import { focusSilently } from '../../foundation/focus'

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

/** The native focus scope needs a focus inside on open: the close button, focused silently — it is the library's act, not a Tab, so the tooltip the keyboard focus reveals stays down (and the first Escape is the sheet's). */
export function bindSideSheetOpenFocus(model: SideSheetOverlayModel) {
  effect(() => {
    const node = model.closeNode()
    if (!model.open() || node === undefined)
      return
    focusSilently(node)
    setAccessibilityFocus(node)
  })
}
