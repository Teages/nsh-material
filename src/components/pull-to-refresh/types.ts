/**
 * Pull-to-refresh's public props: the native scroll surface plus the refresh contract and the
 * caller's indicator slot.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 */

import type { AnimatedValue, ScrollProps } from 'nsh'

export type PullToRefreshIndicatorVariant = 'expressive' | 'baseline'

export interface PullToRefreshProps extends ScrollProps {
  /** Whether a refresh is in flight (controlled). */
  refreshing: boolean
  /** Starts a refresh; never called while `refreshing` or `disabled`. */
  onRefresh?: () => void
  /** Draws the app's own indicator in place of the built-in one; the wrapper keeps the geometry (clips it above the content and translates it with the pull). */
  indicator?: (pull: AnimatedValue) => import('nsh').JSX.Element
  /** Built-in indicator when `indicator` is not given: the M3 Expressive contained LoadingIndicator (default) or the baseline circular arc/spinner. */
  indicatorVariant?: PullToRefreshIndicatorVariant
  /** Pull distance that triggers a refresh and the overlay height while refreshing (default 80dp). */
  threshold?: number
  /** Refuses refreshes and scrolling. */
  disabled?: boolean
  /** Spoken while a refresh is in flight (role progressbar + busy) and on the trigger; default `"Refreshing"`. */
  refreshLabel?: string
  /** Label of the custom "refresh" accessibility action; default `"Refresh"`. */
  refreshActionLabel?: string
}
