/**
 * TimeScroll's pure wheel math: how many hour items a clock shows, the value↔index mapping and the
 * 12h period inversion. Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { AmPm } from '../../foundation/time'
import { from12h } from '../../foundation/time'

/**
 * The item's text: 12h hours read 1..12 (androidx scrolls 12 items), the 24h
 * clock reads 0..23, minutes are zero-padded.
 */
export function scrollHourCount(is24: boolean): number {
  return is24
    ? 24
    : 12
}

/** The wheel index a 24h hour value sits at on the current clock. */
export function scrollHourIndex(hour: number, is24: boolean): number {
  return is24
    ? hour
    : hour % 12 === 0
      ? 11
      : (hour % 12) - 1
}

/** The hour a wheel index prints on the current clock. */
export function scrollHourAt(index: number, is24: boolean): number {
  return is24
    ? index
    : index + 1
}

/** The 24h hour value of a wheel index (12h keeps the period's own half-day). */
export function scrollHourFromIndex(
  index: number,
  period: AmPm,
  fallback: number,
  is24: boolean,
): number {
  if (is24)
    return index
  return from12h(index + 1, period) ?? fallback
}
