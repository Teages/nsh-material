/**
 * The Pull-to-Refresh wrapper's component tokens (`comp.pullToRefresh.*`): the androidx
 * refresh threshold and the Material default indicator's chrome. m3.material.io has no page
 * for it (catalog-only); androidx `PullToRefreshDefaults` is the specification.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`PullToRefreshDefaults`: indicatorShape = CircleShape, indicatorContainerColor =
 *   colorScheme.surfaceContainerHigh, indicatorColor = colorScheme.onSurfaceVariant,
 *   Elevation = ElevationTokens.Level2, PositionalThreshold = 80.dp, IndicatorMaxDistance =
 *   PositionalThreshold; `IndicatorBox`: SpinnerContainerSize = 40.dp, translation
 *   distanceFraction × maxDistance − size.height, shadow only while `distanceFraction > 0`
 *   or refreshing; `SpinnerSize` 16.dp and `StrokeWidth` 2.5.dp for the indicator content).
 *   This wrapper's travel distance is tied to `threshold`, because nsh's `refreshIndicator.height`
 *   is both the pull trigger and the room kept above the content.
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
  readonly indicator: PullToRefreshIndicatorTokenContract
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
}
