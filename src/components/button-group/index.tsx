/**
 * MD3 Expressive button groups: CONNECTED (one silhouette whose segments share
 * the surface width) and STANDARD (independent buttons that hug their content,
 * grow the held button by the published 15% and flip the selected shape), over
 * the five published size sets each, plus a trailing overflow menu.
 *
 * The family is split by layer: `types` (the public props), `tokens` (the `md.comp.*` values),
 * `data` (the resolvers over the token tree), `geometry` (pure value math), `layout`/`chrome` (pure
 * placement), `model` (signals + the reads over props/tokens), `keys` (the group's one Tab stop) and
 * one file per rendered layer (`segment`, `overflow-trigger`, `overflow-menu`, `weight-shell`),
 * plus the two components. This file is the family's public entry.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 */

export { ButtonGroup } from './button-group'
export { ConnectedButtonGroup } from './connected-button-group'
export { buttonGroupColors } from './data'
export { buttonGroupStandardRadius, segmentGrow, standardPressWidths } from './geometry'
export { buttonGroupSegmentRadii } from './layout'
export * from './tokens'
export type {
  ButtonGroupIcon,
  ButtonGroupOption,
  ButtonGroupOverflow,
  ButtonGroupProps,
  ButtonGroupShape,
  ButtonGroupSize,
  ButtonGroupVariant,
  ConnectedButtonGroupProps,
} from './types'
