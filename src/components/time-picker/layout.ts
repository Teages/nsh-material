/**
 * TimePicker's pure placement math: the dial number's 48dp box and the selector handle's overlay
 * offset. Numbers in, boxes out.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { DialLabel } from './dial-labels'

/** A dial number's 48×48 target centered on its ring position. */
export function dialLabelBox(label: DialLabel, dialSize: number, box: number): ViewStyle {
  return {
    position: 'absolute',
    left: dialSize / 2 + label.x - box / 2,
    top: dialSize / 2 + label.y - box / 2,
    width: box,
    height: box,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** A centered overlay's offset on a dial point (the selector handle). */
export function dialPointBox(
  point: { x: number, y: number },
  dialSize: number,
  size: number,
): ViewStyle {
  return {
    position: 'absolute',
    left: dialSize / 2 + point.x - size / 2,
    top: dialSize / 2 + point.y - size / 2,
    width: size,
    height: size,
  }
}
