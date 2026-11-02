/**
 * The Pull-to-Refresh wrapper's component tokens — registration key
 * `pullToRefresh`, namespace `comp.pullToRefresh.*`.
 *
 * m3.material.io has NO pull-to-refresh page (catalog-only), so there is no
 * `md.comp.pull-to-refresh` hub namespace. androidx `PullToRefreshDefaults`
 * is the only specification, and this component is a thin wrapper over nsh's
 * NATIVE scroll host (the host owns the gesture, the platform spinner and
 * the pull curve). The only androidx row that has a channel in this wrapper
 * is the refresh threshold:
 *
 *   comp.pullToRefresh.threshold   // PullToRefreshDefaults.PositionalThreshold = 80dp
 *
 * `IndicatorMaxDistance` (= PositionalThreshold) has no separate channel:
 * nsh's `refreshIndicator={{ height }}` is one height, so publishing a
 * second address that can never disagree would be a fake row. It stays in
 * ./token-data.ts `notExposed.indicatorMaxDistance` with the reason.
 *
 * The indicator CHROME rows (`indicatorShape` CircleShape,
 * `indicatorContainerColor` surfaceContainerHigh, `indicatorColor`
 * onSurfaceVariant, `Elevation` level2; the expressive
 * `loadingIndicator*` rows) describe the androidx BUILT-IN indicator. This
 * wrapper deliberately does not draw it: without a custom `indicator` prop
 * the PLATFORM spinner renders (native pixels, no nsh style channel), and
 * with a custom `indicator` the CALLER owns the drawing. Those rows are
 * recorded in ./token-data.ts `notExposed.indicatorChrome` rather than
 * published as tokens with no consumer.
 *
 * The behavior contract (refresh fires once the pull passes the threshold;
 * the indicator holds at the threshold while refreshing; the callback is
 * never re-entered while refreshing/disabled) stays in ./token-data.ts.
 */

import type { ComponentDefaults } from '../../foundation/component-tokens'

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
  // PullToRefreshDefaults.PositionalThreshold = 80.dp.
  threshold: 80,
}
