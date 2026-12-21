/**
 * The Pull-to-Refresh wrapper's component tokens (`comp.pullToRefresh.*`): the androidx
 * refresh threshold, the M3 Expressive LoadingIndicator chrome and the baseline circular
 * indicator chrome. m3.material.io has no page for it (catalog-only); androidx
 * `PullToRefreshDefaults` is the specification.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`PullToRefreshDefaults`: indicatorShape = CircleShape, indicatorContainerColor =
 *   colorScheme.surfaceContainerHigh, indicatorColor = colorScheme.onSurfaceVariant,
 *   Elevation = ElevationTokens.Level2, PositionalThreshold = 80.dp, IndicatorMaxDistance =
 *   PositionalThreshold; `IndicatorBox`: SpinnerContainerSize = 40.dp, translation
 *   distanceFraction × maxDistance − size.height, shadow only while `distanceFraction > 0`
 *   or refreshing; `SpinnerSize` 16.dp and `StrokeWidth` 2.5.dp for the indicator content;
 *   `LoadingIndicator`: loadingIndicatorContainerColor = LoadingIndicatorDefaults.containedContainerColor
 *   = primaryContainer, loadingIndicatorColor = LoadingIndicatorDefaults.containedIndicatorColor
 *   = onPrimaryContainer, LoadingIndicatorElevation = ElevationTokens.Level0,
 *   LoaderIndicatorWidth/Height = LoadingIndicatorDefaults.ContainerWidth/Height = 48.dp,
 *   shape = LoadingIndicatorDefaults.containerShape = CornerFull). This wrapper's travel
 *   distance is tied to `threshold`, because nsh's `refreshIndicator.height` is both the pull
 *   trigger and the room kept above the content.
 */

import type { ComponentDefaults, StaticColor } from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'
import { colorRef, elevationRef } from '../../foundation/token/component-refs'

export const PULL_TO_REFRESH_TOKEN_NAME = 'pullToRefresh'

export interface PullToRefreshIndicatorTokenContract {
  readonly size: number
  readonly shape: 'full'
  readonly color: StaticColor
  readonly container: {
    readonly color: StaticColor
    /**
     * The elevation's shadow tint — `md.sys.color.shadow`, the role the Level2 row is baked
     * from (the hub publishes no separate shadow-color row for this androidx-only family).
     */
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
}

/** The wrapper's PUBLIC value contract. */
export interface PullToRefreshTokenContract {
  /** The pull distance that triggers a refresh (and the overlay height while refreshing). */
  readonly threshold: number
  /** The baseline circular-arc / spinner indicator (`PullToRefreshDefaults.Indicator`). */
  readonly indicator: PullToRefreshIndicatorTokenContract
  /** The M3 Expressive contained LoadingIndicator (`PullToRefreshDefaults.LoadingIndicator`). */
  readonly loadingIndicator: PullToRefreshIndicatorTokenContract
}

export const PULL_TO_REFRESH_TOKENS: ComponentDefaults<PullToRefreshTokenContract> = {
  threshold: 80,
  indicator: {
    size: 40,
    shape: 'full',
    color: colorRef('onSurfaceVariant'),
    container: {
      color: colorRef('surfaceContainerHigh'),
      shadowColor: colorRef('shadow'),
      elevation: elevationRef('level2'),
    },
  },
  loadingIndicator: {
    size: 48,
    shape: 'full',
    color: colorRef('onPrimaryContainer'),
    container: {
      color: colorRef('primaryContainer'),
      shadowColor: colorRef('shadow'),
      elevation: elevationRef('level0'),
    },
  },
}
