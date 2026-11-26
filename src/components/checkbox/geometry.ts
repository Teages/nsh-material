/**
 * The Checkbox's pure value math: the androidx `drawCheck` polyline and its stroke constants, the
 * indeterminate dash's size, and the web press host's 48dp frame with the ink frame's inset in it.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import { platform } from 'nsh'
import { SYS_A11Y } from '../../foundation/theme/tokens/sys'

/** The indeterminate dash: a centered 9×2dp bar (androidx `drawCheck` gravitation). */
export const CHECKBOX_DASH = { dashWidth: 9, dashHeight: 2 }

/** The androidx `CheckboxDefaults.StrokeWidth` (2dp) along `drawCheck`'s fractions. */
export const CHECKBOX_ROUNDED_STROKES = {
  strokeWidth: 2,
  cap: 'round',
  join: 'round',
  path: {
    leftX: 0.25,
    leftY: 0.5,
    crossX: 0.4,
    crossY: 0.65,
    rightX: 0.75,
    rightY: 0.3,
  },
} as const

/**
 * The androidx `drawCheck` polyline for a box size with the indeterminate
 * gravitation applied on Y (0 = check, 1 = dash). Exported pure for the headless
 * probes: the Canvas marks render no text.
 */
export function checkmarkPath(size: number, gravitation: number): Array<{ x: number, y: number }> {
  const p = CHECKBOX_ROUNDED_STROKES.path
  const gravitate = (value: number): number => value + (0.5 - value) * gravitation
  return [
    { x: size * p.leftX, y: size * gravitate(p.leftY) },
    { x: size * gravitate(p.crossX), y: size * gravitate(p.crossY) },
    { x: size * p.rightX, y: size * gravitate(p.rightY) },
  ]
}

const IS_WEB = platform.os === 'web'

/** The web press host's 48dp frame, its margins keeping the drawn circle where it was. */
export interface CheckboxTouchFrame {
  width: number
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
}

/**
 * NOTE: web hit-tests the border box, so the press host grows to the 48dp target
 * with equal negative margins (native keeps `hitSlop`). Undefined off web or when
 * the circle is already the target.
 */
export function checkboxTouchFrame(visual: number): CheckboxTouchFrame | undefined {
  if (!IS_WEB || visual >= SYS_A11Y.minTouchTarget)
    return undefined
  const inset = (visual - SYS_A11Y.minTouchTarget) / 2
  return {
    width: SYS_A11Y.minTouchTarget,
    height: SYS_A11Y.minTouchTarget,
    marginTop: inset,
    marginRight: inset,
    marginBottom: inset,
    marginLeft: inset,
  }
}

/** How far the ink's 40dp frame sits inside that grown host, or `undefined` when they coincide. */
export function checkboxInkInset(visual: number): { x: number, y: number } | undefined {
  const frame = checkboxTouchFrame(visual)
  return frame
    ? { x: (frame.width - visual) / 2, y: (frame.height - visual) / 2 }
    : undefined
}
