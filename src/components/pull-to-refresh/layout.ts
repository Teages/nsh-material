/**
 * Pull-to-refresh's pure placement math: the default indicator box's travel offsets and the
 * clipping strip's height. Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`IndicatorBox`: `translation distanceFraction × maxDistance − size.height`)
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { elevationBleed, shadowBleed, shadowBleedGrid } from '../../foundation/style'

/** Level2's bottom penumbra room, on the 4dp grid; the strip still clips above its top. */
const INDICATOR_SHADOW_BLEED = shadowBleedGrid(elevationBleed('level2').bottom)

/** The indicator box's offsets along the pull axis, in px. */
export interface PullIndicatorOffsets {
  /** At rest: the box sits above the strip, fully clipped. */
  rest: number
  /** At the threshold: `travel − size`, so the box's bottom edge reaches the travel distance. */
  atThreshold: number
}

/**
 * The box's rest and threshold offsets for its size and the indicator's travel distance. The
 * wrapper ties that travel to `threshold`: nsh uses the same `refreshIndicator.height` for the
 * pull trigger and the room it keeps above the content, so the box must end at that boundary.
 */
export function pullIndicatorOffsets(input: {
  size: number
  travel: number
}): PullIndicatorOffsets {
  const { size, travel } = input
  return { rest: -size, atThreshold: travel - size }
}

/**
 * The clipping strip's height: the travel distance plus the shadow's bleed past it. Without a
 * shadow, the Level2 default bleed keeps pure callers on the shipped baseline.
 */
export function pullIndicatorStripHeight(travel: number, shadow?: string | null): number {
  const bleed = shadow === undefined
    ? INDICATOR_SHADOW_BLEED
    : shadowBleedGrid(shadowBleed(shadow).bottom)
  return travel + bleed
}

/**
 * The pull-to-refresh scroll host's keyboard focus ring: the sys focus indicator's thickness and
 * outer offset in `secondary`.
 */
export function pullToRefreshFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
