/**
 * MD3 Expressive split button: a leading action and a trailing menu toggle as
 * two independent press hosts, separated by the size set's between-space.
 *
 * The family is split by layer: `types` (props + item), `tokens` (values), `data` (the colour
 * resolver), `layout` (segment radii, faces, the clipped ink layer, the menu gap), `model` (the open
 * signal, the trailing anchor and every read over the two token trees), and one file per rendered
 * layer (`action-button`, `menu-trigger`, `menu`). This file is the entry: it re-exports the public
 * surface, and `./split-button` composes the halves.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

export { splitButtonColors } from './data'

export { SplitButton } from './split-button'
export * from './tokens'
export type {
  SplitButtonIcon,
  SplitButtonItem,
  SplitButtonProps,
  SplitButtonSize,
  SplitButtonVariant,
} from './types'
