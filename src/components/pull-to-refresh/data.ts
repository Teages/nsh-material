/**
 * Pull-to-refresh's resolvers over its component tokens: the default indicator's corner radius and
 * its re-tinted Level2 shadow.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`PullToRefreshDefaults` / `IndicatorBox`: indicatorShape = CircleShape,
 *   indicatorContainerColor = surfaceContainerHigh, ElevationTokens.Level2)
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { PullToRefreshTokenContract } from './tokens'

import { shadowWithColor } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'

/** `indicator.shape` resolved to a numeric radius at the box's own size. */
export function pullRefreshIndicatorRadius(
  tokens: ComponentTokenTree<PullToRefreshTokenContract>,
  md: BaseTheme,
  size: number,
): number {
  return cornerRadiusFrom(md, tokens.indicator.shape(), size)
}

/** The baseline indicator's box shadow, re-tinted through `indicator.container.shadowColor`. */
export function pullRefreshIndicatorShadow(
  tokens: ComponentTokenTree<PullToRefreshTokenContract>,
): string | null {
  return shadowWithColor(
    tokens.indicator.container.elevation().boxShadow,
    tokens.indicator.container.shadowColor(),
  )
}

/** `loadingIndicator.shape` resolved to a numeric radius at the indicator's own size. */
export function pullRefreshLoadingIndicatorRadius(
  tokens: ComponentTokenTree<PullToRefreshTokenContract>,
  md: BaseTheme,
  size: number,
): number {
  return cornerRadiusFrom(md, tokens.loadingIndicator.shape(), size)
}

/** The expressive indicator's box shadow (Level0 by default, so none). */
export function pullRefreshLoadingIndicatorShadow(
  tokens: ComponentTokenTree<PullToRefreshTokenContract>,
): string | null {
  return shadowWithColor(
    tokens.loadingIndicator.container.elevation().boxShadow,
    tokens.loadingIndicator.container.shadowColor(),
  )
}
