/**
 * MD3 text fields: `TextField` (outlined default / filled), `SecureTextField` and the
 * `ConnectedTextFields` composition.
 *
 * The family is split by layer: `types` (props), `tokens` (values — the baseline filled/outlined
 * sets and the M3 Expressive `md.comp.textFields.*` set, the default appearance), `colors` (the state
 * resolver), `geometry`/`layout` (pure value and placement math), `model` (signals + the reads they combine
 * with), one file per rendered layer (`outline`, `indicator`, `label`, `row`, `input`,
 * `supporting`, `error-icon`, `eye-icon`) and the two compositions (`text-field`, `secure`,
 * `connected`). This file preserves the public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,Outlined}TextFieldTokens.kt
 */

export { expressiveTextFieldColors, textFieldColors, textFieldColorsFor } from './colors'
export type { TextFieldColors, TextFieldFocusIndicator, TextFieldTokenSet } from './colors'
export { ConnectedTextFields } from './connected'
export { connectedCornerRadii, notchGeometry, seamEdges, textAreaHeight } from './geometry'
export type { CornerRadii } from './geometry'
export { focusIndicatorStyle, iconShift, labelFloatShift, labelRestShift, textFieldFocusRing, textShift } from './layout'
export type { LabelPlacement, TextPlacement } from './layout'
export { SecureTextField } from './secure'
export { TextField } from './text-field'
export * from './tokens'
export type {
  ConnectedEdge,
  ConnectedTextFieldsProps,
  FieldIcon,
  SecureTextFieldProps,
  TextFieldAppearance,
  TextFieldColorState,
  TextFieldDensity,
  TextFieldProps,
  TextFieldVariant,
} from './types'
