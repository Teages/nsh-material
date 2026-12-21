/**
 * MD3 time pickers: `TimePicker` (the dial), `TimeInput` (the text-entry mode),
 * `SwitchableTimePicker`, `TimeScroll` and `TimePickerDialog` (a modal draft + confirm).
 *
 * The family is split by layer: `types` (props) and `types-dialog` (the modal's), `tokens` (the two
 * hub sets, split into contracts + value tables), `geometry` (the dial math and labels),
 * `data`/`colors` (resolvers over the token trees), `layout` (the dial's boxes and focus rings),
 * `constants` (the non-token lengths), `picker-model`/`input-model`/`scroll-model`/`dialog-model`
 * (the signals and the reads they combine with), `picker-gesture` (the dial's responder), and one
 * file per rendered layer: `period-selector`, `input-field`/`input-period`, `display-field`/
 * `display-fields` (the dial's hour and minute TOGGLES — text entry is `TimeInput`'s alone),
 * `dial-face`/`dial-label`/`dial-handle`/`dial-draw`, `toggle-glyph`, `dialog-scrim`/
 * `dialog-card`/`dialog-actions`. This file preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 *
 * UNIMPLEMENTED(variant): second granularity — accessibility.md §Use cases names it, but
 * no pinned source defines the scope. Do not add a `seconds` prop, phase or rows on a guess.
 *
 * NOTE: the hub's guidelines prose describes a NEWER 24h dial (even numbers inner, odd
 * outer); androidx v0_210 does not, and the ring-split interaction only works with
 * androidx's arrangement (outer 0–11, inner 12–23), so this port follows androidx.
 */

// Public time-math surface, re-exported so the barrel keeps exposing these
// through ./time-picker. Implementations live in ./time.
export { format12h, formatTime, isValidTime, normalizeTime, parseTime } from '../../foundation/time'
export type { AmPm } from '../../foundation/time'
export { TimePickerDialog } from './dialog'
// Public surface of the split-out module.
export { DIAL_METRICS, dialBearing, dialFaceHour, dialHourFromSector, dialHourLabel, dialLabels, dialLabelSelected, dialPoint, dialRadiusForValue, dialRingForHour, dialRingFromPoint, dialValueFromPoint, timePickerColors, timePickerMetrics } from './geometry'

export type { DialLabel, DialRing, PickerMetrics, TimePickerColorSet, TimePickerPhase, TimePickerVariant } from './geometry'
export { TimeInput } from './input'
export { TimePicker } from './picker'
export { TimeScroll } from './scroll'
export { SwitchableTimePicker } from './switchable'
export * from './tokens'
export type { SwitchableTimePickerProps, TimeInputProps, TimePickerProps, TimeScrollProps } from './types'
export type { TimePickerDialogProps } from './types-dialog'
