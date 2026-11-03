/**
 * The official LoadingIndicator cycle (sequence → radius tables).
 *
 * Construction lives here, not in `foundation/shape.ts`: the generic shape
 * library and the morph maths are foundation, but the 7-shape cycle is this
 * component's own; the dependency runs component → foundation.
 */

import type { Shape } from '../../foundation/shape'
import { buildShape, MATERIAL_SHAPES } from '../../foundation/shape'

/**
 * The official indeterminate sequence as radius tables, in cycle order:
 * SoftBurst → Cookie9Sided → Pentagon → Pill → Sunny → Cookie4Sided →
 * Oval (wrapping back to SoftBurst). Constructions:
 * `foundation/tokens/material-shapes.json` (verbatim MaterialShapes.kt);
 * sequence: androidx IndeterminateIndicatorPolygons.
 */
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
