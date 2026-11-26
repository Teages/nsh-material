/**
 * MD3 Expressive loading indicator: the indeterminate shape-morph loop and the
 * determinate progress form, plus the contained variants.
 *
 * The family is split by layer: `types` (the two prop contracts), `geometry` (the footprint clamp,
 * the canvas paint frame and the determinate Circle → SoftBurst morph), `animated` (the morph
 * timeline and the rotation node), `model` (the footprint, scale and colour reads), `draw` (the
 * shared canvas paint) and one file per rendered layer — the morph loop, the determinate form, the
 * public `LoadingIndicator` that picks between them and the contained variant. This file only
 * re-exports the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

export { ContainedLoadingIndicator } from './contained'
export { determinateRotationDegrees, determinateShape } from './geometry'
export { LoadingIndicator } from './loading-indicator'
export * from './shapes'
export * from './tokens'
export type { ContainedLoadingIndicatorProps, LoadingIndicatorProps } from './types'
