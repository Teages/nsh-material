/**
 * TimePicker's public geometry surface: the dial math and label sets, the family's non-token
 * lengths, and the two token resolvers — split into `./dial-math`, `./dial-labels`,
 * `./constants`, `./data` and `./colors` and re-exported here so the family keeps one path.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

export { timePickerColors } from './colors'
export type { TimePickerColorSet } from './colors'
export {
  CARD_PADDING,
  CONTROL_TARGET,
  DIAL_BOTTOM_MARGIN,
  DIALOG_ACTIONS_GAP,
  DISABLED_CONTENT_OPACITY,
  DISABLED_OUTLINE_OPACITY,
  DISPLAY_TO_DIAL_GAP,
  HORIZONTAL_DIAL_GAP_VIBRANT,
  HORIZONTAL_PERIOD_GAP,
  PERIOD_GAP,
  SCROLL_LABEL_TYPE_ROLE,
  SUPPORTING_TEXT_TOP_GAP,
} from './constants'
export { timePickerMetrics } from './data'
export type { PickerMetrics, TimePickerTokenSource } from './data'
export { dialHourLabel, dialLabels, dialLabelSelected } from './dial-labels'
export type { DialLabel } from './dial-labels'
export {
  DEG,
  DIAL_METRICS,
  dialBearing,
  dialFaceHour,
  dialHourFromSector,
  dialPoint,
  dialRadiusForValue,
  dialRingForHour,
  dialRingFromPoint,
  dialValueFromPoint,
} from './dial-math'
export type { DialRing, TimePickerPhase, TimePickerVariant } from './types'
