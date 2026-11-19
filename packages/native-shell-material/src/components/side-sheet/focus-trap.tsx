/**
 * The side sheet's focus-trap sentinel: a boxless Tab stop whose focus handler wraps the trap.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/accessibility.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

import { View } from 'nsh'

/**
 * A Tab stop with no box: Shift+Tab off the first control and Tab off the last
 * wrap. Not hidden from assistive tech — that would drop it from the Tab order.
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
