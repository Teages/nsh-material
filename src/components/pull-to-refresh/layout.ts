/**
 * Pull-to-refresh's pure placement math: the default indicator box's travel offsets and the
 * clipping strip's height. Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`IndicatorBox`: `translation distanceFraction × maxDistance − size.height`)
 */

/** Level2 penumbra room (`0 2px 6px 2px`, ~13px); the strip still clips above its top. */
const INDICATOR_SHADOW_BLEED = 16

/** The indicator box's offsets along the pull axis, in px. */
export interface PullIndicatorOffsets {
  /** At rest: the box sits above the strip, fully clipped. */
  rest: number
  /** At the threshold: `maxDistance − size`, so the box's bottom edge reaches the travel distance. */
  atThreshold: number
}

/** The box's rest and threshold offsets for its size and the indicator's travel distance. */
export function pullIndicatorOffsets(input: {
  size: number
  maxDistance: number
}): PullIndicatorOffsets {
  const { size, maxDistance } = input
  return { rest: -size, atThreshold: maxDistance - size }
}

/** The clipping strip's height: the travel distance plus the Level2 shadow's bleed past it. */
export function pullIndicatorStripHeight(maxDistance: number): number {
  return maxDistance + INDICATOR_SHADOW_BLEED
}
