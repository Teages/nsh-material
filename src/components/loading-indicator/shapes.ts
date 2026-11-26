/**
 * The official LoadingIndicator cycle (sequence → radius tables).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-design/references/components/loading-indicator/specs.md
 *
 * NOTE: the construction lives here, not in `foundation/shape.ts` — the 7-shape
 * cycle is this component's own, and the dependency runs component → foundation.
 */

import type { Shape } from '../../foundation/shape'
import { buildShape, MATERIAL_SHAPES } from '../../foundation/shape'

/** The official cycle order (androidx IndeterminateIndicatorPolygons), as radius tables. */
const SHAPE_SEQUENCE = [
  'softBurst',
  'cookie9Sided',
  'pentagon',
  'pill',
  'sunny',
  'cookie4Sided',
  'oval',
] as const

export const LOADING_INDICATOR_SHAPES: readonly Shape[] = SHAPE_SEQUENCE
  .map(name => buildShape(MATERIAL_SHAPES[name]))
