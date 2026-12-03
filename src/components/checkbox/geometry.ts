/**
 * The Checkbox's pure value math: the androidx `drawCheck` polyline and its stroke constants and the
 * indeterminate dash's size.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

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
