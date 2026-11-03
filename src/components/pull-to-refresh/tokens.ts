/**
 * The Pull-to-Refresh wrapper's component tokens (`comp.pullToRefresh.*`): the
 * androidx refresh threshold, the one row this wrapper has a channel for.
 * m3.material.io has no page for it (catalog-only).
 *
 * References (under .agents/skills/material-3/references/):
 * - androidx-material3/pulltorefresh/PullToRefresh.kt
 *
 * `IndicatorMaxDistance` and the built-in indicator chrome have no channel
 * here (nsh exposes one `refreshIndicator` height, and a custom `indicator` is
 * caller-drawn), so they are not published.
 *
 * Override paths:
 *
 *   comp.pullToRefresh.threshold
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'

/** The registration key / override address (`comp.pullToRefresh.*`). */
export const PULL_TO_REFRESH_TOKEN_NAME = 'pullToRefresh'

/** The wrapper's PUBLIC value contract, declared BEFORE the defaults. */
export interface PullToRefreshTokenContract {
  /**
   * The pull distance that triggers a refresh (and the overlay height
   * while refreshing).
   */
  readonly threshold: number
}

/** `comp.pullToRefresh.*` — the wrapper's token definitions. */
export const PULL_TO_REFRESH_TOKENS: ComponentDefaults<PullToRefreshTokenContract> = {
  threshold: 80,
}
