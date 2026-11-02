/**
 * PullToRefresh design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.pull-to-refresh — catalog-only (m3.material.io has no page). The nsh Scroll host owns the native pull gesture/spinner; this module adds the wrapper, custom-indicator overlay and gating. Threshold is a component TOKEN now (comp.pullToRefresh.threshold, ./tokens.ts); the indicator chrome and indicatorMaxDistance are recorded under notExposed below. Metrics are androidx Material3 PullToRefreshDefaults (2026).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface PullToRefreshTokenData {
  $comment: string
  version: number
  source: {
    androidx: string
    nsh: string
  }
  threshold: number
  indicatorMaxDistance: number
  behavior: {
    gating: string
    evidenceBoundary: string
  }
  thresholdToken: string
  notExposed: {
    indicatorMaxDistance: string
    indicatorChrome: string
  }
}

/** `pull-to-refresh` design data — values transcribed with their sources in the records below. */
export const PULL_TO_REFRESH_TOKEN_DATA = {
  $comment: 'md.comp.pull-to-refresh — catalog-only (m3.material.io has no page). The nsh Scroll host owns the native pull gesture/spinner; this module adds the wrapper, custom-indicator overlay and gating. Threshold is a component TOKEN now (comp.pullToRefresh.threshold, ./tokens.ts); the indicator chrome and indicatorMaxDistance are recorded under notExposed below. Metrics are androidx Material3 PullToRefreshDefaults (2026).',
  version: 1,
  source: {
    androidx: 'androidx-material3/pulltorefresh/PullToRefresh.kt — PullToRefreshDefaults.PositionalThreshold = 80.dp; IndicatorMaxDistance = PositionalThreshold; default indicator shape CircleShape, container surfaceContainerHigh, indicator color onSurfaceVariant (PullToRefreshDefaults.Indicator); refresh triggers when adjustedDistancePulled > thresholdPx; while isRefreshing the indicator animates to the threshold and the content stays offset; onRefresh is not called again while a gesture is in flight or refreshing.',
    nsh: 'website/docs/scrolling.md §Pull to refresh: `refreshing` + `onRefresh` add the platform control; `refreshIndicator={{ height }}` hides the platform spinner and makes the app draw its own; `pullValue` is an animated value fed with the pull distance (0 at rest, height while refreshing); on desktop/browser a mouse does not pull, so offer a button.',
  },
  threshold: 80,
  indicatorMaxDistance: 80,
  behavior: {
    gating: 'The wrapper refuses to call onRefresh while refreshing or disabled, so a repeated pull cannot start a second refresh (the controlled `refreshing` prop is the source of truth).',
    evidenceBoundary: 'The native spinner\'s pixels and the pull curve are platform/native and not readable headlessly; tests pin the threshold/gating through the public state and pure helpers.',
  },
  thresholdToken: 'comp.pullToRefresh.threshold (./tokens.ts) — the wrapper binds it; the JSON threshold below is the fallback the pure helpers (which run outside a component scope) use.',
  notExposed: {
    indicatorMaxDistance: 'PullToRefreshDefaults.IndicatorMaxDistance = PositionalThreshold (80dp). nsh exposes ONE refreshIndicator height, so a second address could never diverge — recorded, not published.',
    indicatorChrome: 'PullToRefreshDefaults.indicatorShape = CircleShape, indicatorContainerColor = surfaceContainerHigh, indicatorColor = onSurfaceVariant, Elevation = level2; the expressive loadingIndicatorContainerColor/loadingIndicatorColor/loadingIndicatorElevation = level0. This wrapper does NOT draw the androidx built-in indicator: without a custom indicator the PLATFORM spinner renders (native pixels, no nsh style channel) and with a custom indicator the caller owns the drawing. No fake tokens are published.',
  },
} satisfies PullToRefreshTokenData
