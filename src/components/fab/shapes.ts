/**
 * The two silhouettes `AnimatedFab` morphs between, as radius tables on the shared 72-vertex
 * grid, and their canvas-space endpoints.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/floating-action-button/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 */

import type { Shape, Vertex } from '../../foundation/shape'
import type { AnimatedFabShape } from './types'
import { toVertices, VERTEX_COUNT } from '../../foundation/shape'
import { LOADING_INDICATOR_SHAPES } from '../loading-indicator'

/**
 * The two silhouettes [[AnimatedFab]] morphs between, as radius tables on the
 * shared 72-vertex grid: the circle is r(θ) = 1, the cookie the official
 * 9-sided construction (shape-data.ts `cookie9Sided`, from MaterialShapes.kt).
 */
export const ANIMATED_FAB_SHAPES: { circle: Shape, cookie: Shape } = {
  circle: Array.from<number>({ length: VERTEX_COUNT }).fill(1),
  cookie: LOADING_INDICATOR_SHAPES[1],
}

/** One endpoint's canvas points: its radius table scaled to the canvas and centered. */
export function animatedFabPoints(shape: AnimatedFabShape, canvasSize: number): readonly Vertex[] {
  const radii = shape === 'cookie'
    ? ANIMATED_FAB_SHAPES.cookie
    : ANIMATED_FAB_SHAPES.circle
  const radius = Math.max(0, canvasSize / 2 - 0.5)
  return toVertices(radii).map(([x, y]) => [
    canvasSize / 2 + x * radius,
    canvasSize / 2 + y * radius,
  ] as const)
}
