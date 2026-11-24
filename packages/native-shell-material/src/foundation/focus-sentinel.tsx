/**
 * The boxless Tab stop a modal's focus trap wraps on: Shift+Tab off the first control and Tab off
 * the last focus this sentinel instead, and the family's handler moves the focus back inside.
 *
 * References:
 * - .agents/skills/nsh-development/source-code/website/docs/accessibility.md (`focusable`, `ViewRef.focus()`)
 * - .agents/skills/material-design/references/components/dialogs/accessibility.md ("Keyboard navigation")
 */

import { View } from 'nsh'

/**
 * A Tab stop with no box of its own. Not hidden from assistive tech — that
 * would also drop it from the Tab order.
 */
export function FocusTrapSentinel(props: { onFocus: () => void }) {
  return (
    <View
      focusable
      onFocus={props.onFocus}
      style={{
        position: 'absolute',
        width: 1,
        height: 1,
        opacity: 0,
        pointerEvents: 'none',
      }}
    />
  )
}
