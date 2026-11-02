/**
 * The official LoadingIndicator cycle (L1 sequence → radius tables).
 *
 * Construction lives here, not in `foundation/shape.ts`: the generic shape
 * library and the morph maths are foundation, but the 7-shape cycle is this
 * component's design data (`./token-data.ts` shapes.officialSequence), so the
 * dependency runs component → foundation, never the other way.
 */

import type { Shape } from '../../foundation/shape'
import { buildShape, MATERIAL_SHAPES } from '../../foundation/shape'
import { LOADING_INDICATOR_TOKEN_DATA as data } from './token-data'

/**
 * The official indeterminate sequence as radius tables, in cycle order:
 * SoftBurst → Cookie9Sided → Pentagon → Pill → Sunny → Cookie4Sided →
 * Oval (wrapping back to SoftBurst). Constructions:
 * `foundation/tokens/material-shapes.json` (verbatim MaterialShapes.kt);
 * sequence: `./token-data.ts` shapes.officialSequence.
 */
export const LOADING_INDICATOR_SHAPES: readonly Shape[] = data.shapes.officialSequence
  .map(name => buildShape(MATERIAL_SHAPES[name]))
