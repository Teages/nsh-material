/**
 * `md.comp.icon-button.*`: the thin public surface of the icon-button token tree — the contracts,
 * the assembled tree, the variant names and the size-row keys (the row and per-size builders stay
 * internal to their group file).
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 */

export * from './icon-button-tokens-contracts'
export { ICON_BUTTON_SIZE_TOKENS } from './icon-button-tokens-sizes'
export type { IconButtonSizeToken } from './icon-button-tokens-sizes'
export * from './icon-button-tokens-tree'
export { ICON_BUTTON_VARIANTS } from './icon-button-tokens-variants'
