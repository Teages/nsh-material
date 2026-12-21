/**
 * MD3 progress indicators: linear and circular, flat and wavy, determinate and indeterminate.
 *
 * The family is split by layer: `types` (the four forms' props), `geometry` (the pure linear,
 * circular and wave math), `animated` (the indeterminate cycles and the sine nodes), `data` (the
 * token rows a canvas pass resolves), `draw` (the shared canvas draw helpers) and one file per
 * rendered layer — the four public forms (`linear`, `circular`, `wavy-linear`, `wavy-ring`) and the
 * determinate/indeterminate implementations they switch between; the wavy forms share one persistent
 * canvas across the mode switch and interpolate the handoff through `wavy-handoff`. This file only
 * re-exports the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 *
 * Display-only, no press machinery: every form is `role="progressbar"` with accessibilityValue 0..100
 * when determinate and accessibilityState `busy` when indeterminate (the platform's
 * "indeterminate range" semantic).
 */

export { CircularProgress } from './circular'
export { circularArcGeometry, clamp01, linearSegments, wavyArcGate, wavyArcTopology, wavyLinearGeometry, wavyRingGeometry } from './geometry'
export type { CircularArc, LinearSegments, WavyLinearGeometry, WavyRingGeometry } from './geometry'
export { LinearProgress } from './linear'
export * from './tokens'
export type { CircularProgressProps, CircularWavyProgressProps, LinearProgressProps, ProgressShape, WavyLinearProgressProps } from './types'
export {
  circularForwardRotation,
  circularHandoffDurationMs,
  circularHandoffFrame,
  initialWavyHandoff,
  linearHandoffFrame,
  nextWavyHandoff,
  resolveWavyProgress,
  wavyAccessibilityState,
  wavyAccessibilityValue,
  wavyHandoffCycleAction,
  wavyHandoffGoal,
  wavyLerp,
} from './wavy-handoff'
export type { CircularHandoffFrame, LinearHandoffFrame, WavyHandoffPhase, WavyHandoffState, WavyProgress } from './wavy-handoff'
export { WavyLinearProgress } from './wavy-linear'
export { CircularWavyProgress } from './wavy-ring'
