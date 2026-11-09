/**
 * The Pull-to-Refresh wrapper's component tokens (`comp.pullToRefresh.*`): the
 * androidx refresh threshold and the Material default indicator's chrome.
 * m3.material.io has no page for it (catalog-only); androidx
 * `PullToRefreshDefaults` is the specification.
 *
 * References:
 * - .agents/skills/material-3/references/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`PullToRefreshDefaults`: indicatorShape = CircleShape,
 *   indicatorContainerColor = colorScheme.surfaceContainerHigh,
 *   indicatorColor = colorScheme.onSurfaceVariant, Elevation =
 *   ElevationTokens.Level2, PositionalThreshold = 80.dp,
 *   IndicatorMaxDistance = PositionalThreshold; `IndicatorBox`:
 *   SpinnerContainerSize = 40.dp, translation
 *   distanceFraction × maxDistance − size.height, shadow only while
 *   `distanceFraction > 0` or refreshing; `SpinnerSize` 16.dp and
 *   `StrokeWidth` 2.5.dp for the indicator content)
 *
 * Override paths:
 *
 *   comp.pullToRefresh.threshold
 *   comp.pullToRefresh.indicator.{size,maxDistance,shape,color}
 *   comp.pullToRefresh.indicator.container.{color,shadowColor,elevation}
 */

import type { ComponentDefaults, StaticColor } from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'
import { colorRef, elevationRef } from '../../foundation/token/component-refs'

/** The registration key / override address (`comp.pullToRefresh.*`). */
export const PULL_TO_REFRESH_TOKEN_NAME = 'pullToRefresh'

/** The default indicator's chrome (`PullToRefreshDefaults.Indicator`). */
export interface PullToRefreshIndicatorTokenContract {
  /** The box's edge — `SpinnerContainerSize` (40dp). */
  readonly size: number
  /**
   * The distance the box travels before a refresh triggers —
   * `IndicatorMaxDistance` (= PositionalThreshold).
   */
  readonly maxDistance: number
  /** The box's shape — `indicatorShape` (CircleShape; the full corner). */
  readonly shape: 'full'
  /** The pull/refresh mark color — `indicatorColor` (onSurfaceVariant). */
  readonly color: StaticColor
  readonly container: {
    /** `indicatorContainerColor` (surfaceContainerHigh). */
    readonly color: StaticColor
    /**
     * The elevation's shadow tint — `md.sys.color.shadow`, the role the
     * Level2 row is baked from (the hub publishes no separate shadow-color
     * row for this androidx-only family).
     */
    readonly shadowColor: StaticColor
    /** `Elevation` (ElevationTokens.Level2). */
    readonly elevation: ElevationRow
  }
}

/** The wrapper's PUBLIC value contract, declared BEFORE the defaults. */
export interface PullToRefreshTokenContract {
  /**
   * The pull distance that triggers a refresh (and the overlay height
   * while refreshing).
   */
  readonly threshold: number
  readonly indicator: PullToRefreshIndicatorTokenContract
}

/** `comp.pullToRefresh.*` — the wrapper's token definitions. */
export const PULL_TO_REFRESH_TOKENS: ComponentDefaults<PullToRefreshTokenContract> = {
  threshold: 80,
  indicator: {
    size: 40,
    maxDistance: 80,
    shape: 'full',
    color: colorRef('onSurfaceVariant'),
    container: {
      color: colorRef('surfaceContainerHigh'),
      shadowColor: colorRef('shadow'),
      elevation: elevationRef('level2'),
    },
  },
}
