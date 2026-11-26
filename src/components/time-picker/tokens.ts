/**
 * The Time picker family's component tokens: TWO independent hub sets, each its own
 * registration / override namespace — `md.comp.time-picker` (the DIAL picker,
 * `comp.timePicker.*`) and `md.comp.time-input` (the TEXT-ENTRY picker, `comp.timeInput.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 *
 * NOTE: the rows below the hub's published sets are documented extensions, not
 * transcriptions: `surface-tint-layer.color` is [Deprecated] and has no consumer;
 * `dialog.*` copies the md.comp.dialog roles (a component token may only reference
 * SYSTEM roles); `timeInputField.supportingText.error` is androidx's invalid-range hint;
 * `timePicker.supportingText.*` is the dial's caption; `scroll.*` is androidx's
 * ScrollField; `vibrant.*` is the Expressive style (the pinned hub is silent on it).
 *
 * This file is the set's public surface: the contracts live in `./tokens-contracts`
 * (shared + dial) and `./tokens-contracts-input`, the two value tables in `./tokens-dial`
 * and `./tokens-input`, and their shared row builders in `./tokens-common`.
 */

export type {
  TimeInteractionStateTokenContract,
  TimeInteractionTokenContract,
  TimePickerPeriodSelectorTokenContract,
  TimePickerTokenContract,
  TimePickerVibrantTokenContract,
  TimeScrollTokenContract,
  TimeSelectionStateContract,
  TimeStateOpacityContract,
  TimeTypeTokenContract,
} from './tokens-contracts'
export type {
  TimeInputPeriodSelectorTokenContract,
  TimeInputTokenContract,
} from './tokens-contracts-input'
export { TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS } from './tokens-dial'
export { TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS, timeInputFocusIndicator } from './tokens-input'
