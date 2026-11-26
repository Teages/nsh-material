/**
 * LoadingIndicator's pure value math: the footprint clamp, the canvas paint frame a shape draws in
 * and the determinate Circle → SoftBurst morph.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type { Shape } from '../../foundation/shape'

import { buildShape } from '../../foundation/shape'
import { clamp01 } from '../progress'
import { LOADING_INDICATOR_SHAPES } from './shapes'

/** `md.comp.loading-indicator`'s 24–240 size bounds. */
const FOOTPRINT_MIN = 24
const FOOTPRINT_MAX = 240

/** NOTE: 0.01 of the drawn size — a residual round-join stroke hides the sampled corners' edge. */
const CORNER_FRACTION = 0.01

export function clampFootprint(size: number): number {
  return Math.max(
    FOOTPRINT_MIN,
    Math.min(FOOTPRINT_MAX, size),
  )
}

/** The frame both canvas layers paint in, resolved once per draw from the drawn width. */
export interface LoadingIndicatorShapeFrame {
  /** The canvas center, where the rotated path is translated to. */
  center: number
  /** The round-join stroke's half-width: the stroke straddles the path by half its width. */
  corner: number
  /** The radius the polygon's vertices are scaled by, pulled in by the corner. */
  pathRadius: number
}

/** A canvas `drawWidth` at `indicatorScale` (androidx ActiveIndicatorScale) → the paint frame. */
export function shapeFrame(drawWidth: number, indicatorScale: number): LoadingIndicatorShapeFrame {
  const shapeSize = drawWidth * indicatorScale
  const corner = shapeSize * CORNER_FRACTION
  return {
    center: drawWidth / 2,
    corner,
    pathRadius: Math.max(0, shapeSize / 2 - corner),
  }
}

/**
 * The determinate form's two ends: the circle and SoftBurst (the cycle's first shape).
 *
 * NOTE: the circle is not a cycle shape, so it is resolved here; the 18° rotation is androidx's no-op.
 */
export const DETERMINATE_RADII: readonly Shape[] = [
  buildShape({
    shape: { kind: 'circle' },
    transform: { rotateDeg: 360 / 20 },
  }),
  LOADING_INDICATOR_SHAPES[0],
]

/** The determinate morph at `progress`: the per-vertex lerp from Circle to SoftBurst. Static. */
export function determinateShape(progress: number): Shape {
  const p = clamp01(progress)
  const circle = DETERMINATE_RADII[0]
  const burst = DETERMINATE_RADII[1]
  return circle.map((r, v) => r + ((burst[v] ?? r) - r) * p)
}

export function determinateRotationDegrees(progress: number): number {
  return -clamp01(progress) * 180
}
