/**
 * The Side sheet's focus layer: the open pass onto the close button, the Tab-cycle wrap targets and
 * the keyboard focus ring of its hosted buttons.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/accessibility.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SideSheetFocusNodes, SideSheetOverlayModel } from './model'
import type { SideSheetTokenContract } from './tokens'
import type { SideSheetProps } from './types'

import { effect, setAccessibilityFocus } from 'nsh'

/**
 * NOTE: the hosted Button and IconButton pass `class` and `style` only, so the
 * ring rides `focus-visible:` classes built from `docked.focus.indicator.*`.
 */
export function sideSheetFocusClass(tokens: ComponentTokenTree<SideSheetTokenContract>): string {
  const thickness = tokens.docked.focus.indicator.thickness()
  const offset = tokens.docked.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return ''
  return `focus-visible:outline-[${thickness}px] focus-visible:outline-offset-[${offset}px]`
}

/** The ring's colour for those classes: an outline class takes the view's text colour. */
export function sideSheetFocusRing(tokens: ComponentTokenTree<SideSheetTokenContract>) {
  return {
    color: tokens.docked.focus.indicator.color(),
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
