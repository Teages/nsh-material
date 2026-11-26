/**
 * MD3 buttons: `Button` and `IconButton`.
 *
 * The family is split by layer: `types` (the public props and unions), `tokens`/
 * `icon-button-tokens` (the `md.comp.*` values, one thin re-export module per tree),
 * `colors`/`icon-button-colors` and `data` (resolvers over the token tree), `layout`/
 * `icon-button-layout` (pure placement math), `geometry` (pure value math), `gesture`/
 * `icon-button-gesture` (pointer input), `action-theme`/`action-scope` (a host family's action rows
 * projected onto the text Button), `interaction` (the press/hover/focus state both buttons
 * share), `a11y` (the root accessibility state and the tooltip label), `toggle` (the toggle glyph
 * state), `icons`/`loading-slot` (the rendered slots) and `button`/`icon-button` (the two
 * components, which bind the context and compose those layers). This file is the family's public
 * entry.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines}.md
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   {guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{IconButton,ToggleButton}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 */

export * from './action-theme'
export { Button } from './button'
export { buttonColors } from './colors'
export type { ButtonColors, ButtonInteraction, ButtonStateLayer } from './colors'
export { iconButtonTouchFrame } from './geometry'
export { IconButton } from './icon-button'
export { iconButtonColors } from './icon-button-colors'
export type { IconButtonColors, IconButtonInteraction, IconButtonStateLayerValues } from './icon-button-colors'
export * from './icon-button-tokens'
export { buttonFocusIndicator } from './layout'
export { TOGGLE_SELECTED_STROKE_WIDTH, toggleIconState } from './toggle'
export type { ToggleIconState } from './toggle'
export * from './tokens'
export type {
  ButtonIcon,
  ButtonProps,
  ButtonShape,
  ButtonSize,
  ButtonVariant,
  IconButtonProps,
  IconButtonSize,
  IconButtonVariant,
  IconButtonWidth,
} from './types'
