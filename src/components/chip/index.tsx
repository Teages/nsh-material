/**
 * MD3 chips: assist, filter, input and suggestion, each its own `md.comp.*` token namespace. Filter
 * and input are M3 Expressive by default (`md.comp.chips.*`); `appearance="baseline"` opts out, and a
 * single-select `ChipGroup` reports its chips as radios.
 *
 * The family is split by layer: `types` (props + state types), `data`/`shape` (resolvers over the
 * token tree), `layout` (pure placement math), `colors*` (the state rows), `model` (signals + the
 * reads over props/tokens), `keys` (keyboard input) and one file per rendered layer (`root`, `face`,
 * `ring`, `content`, `delete-glyph`, `delete-action`, `group`). This file is the public entry: it
 * re-exports the moved names, and `./chip` binds the context and composes the layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

export { Chip } from './chip'
export { chipColors } from './colors'
export { chipContainer, chipFocusIndicator, chipIconSize } from './data'
export { ChipGroup } from './group'
export { CHIP_SHAPES, chipCornerRadius, chipLadder, chipShape, chipShapeMotion } from './shape'
export type { ChipShapeMotionState, ChipShapeResolution, ChipShapeState } from './shape'
export * from './tokens'
export type {
  ChipAppearance,
  ChipColors,
  ChipColorState,
  ChipCorner,
  ChipGroupItem,
  ChipGroupProps,
  ChipIcon,
  ChipInteraction,
  ChipProps,
  ChipSelectionMode,
  ChipSelectionRole,
  ChipShapes,
  ChipTokenTrees,
  ChipVariant,
} from './types'
