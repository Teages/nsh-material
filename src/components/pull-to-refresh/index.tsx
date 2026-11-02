/**
 * MD3 pull-to-refresh for nsh, rebuilt on the token-data architecture (L1
 * ./tokens.json → this wrapper). m3.material.io has NO
 * page for this topic (the catalog entry is catalogOnly); the gesture,
 * spinner and pull physics belong to nsh's native scroll host
 * (`refreshing` / `onRefresh` / `refreshIndicator` / `pullValue`, see
 * website/docs/scrolling.md §Pull to refresh), and androidx Material3
 * `PullToRefresh.kt` supplies the threshold/indicator semantics cited in
 * the JSON: PositionalThreshold 80dp, the pull refreshes once it passes
 * the threshold, refreshing keeps the indicator at the threshold, and
 * the callback is not re-entered while refreshing.
 *
 * ── API ────────────────────────────────────────────────────────────────
 * - `PullToRefresh({ refreshing, onRefresh, indicator?, threshold?,
 *   children, ...Scroll props })` wraps the real `<Scroll>`. Without an
 *   `indicator`, the platform control stays (UIRefreshControl / the
 *   NSH spinner / the Android refresh control) — the basic demo.
 * - With `indicator={(pull) => <.../>}`, the component passes
 *   `refreshIndicator={{ height: threshold }}` (hiding the platform
 *   spinner) and `pullValue` (an AnimatedValue: 0 at rest, growing with
 *   the pull, `threshold` while refreshing). The overlay is pointer-none
 *   and the caller draws whatever it wants, binding styles to `pull` on
 *   the UI thread — no JS per frame.
 * - `disabled` gates refreshes (and scrolling); a `refreshing` value
 *   already true refuses a second `onRefresh`, so duplicate pulls cannot
 *   start parallel work.
 *
 * ── Evidence boundary ──────────────────────────────────────────────────
 * The platform spinner's pixels, the resistance curve past the top and
 * fling inertia are native and cannot be read headlessly. Tests drive a
 * real drag past the threshold (nsh refreshes on drag-past-top), pin the
 * gating through the controlled `refreshing` prop, and pin the pure
 * `pullRefreshProgress` / `pullRefreshScale` helpers; a custom indicator's
 * own Text can bind an interpolated color to `pull` so a spanStyle read
 * proves it received a nonzero pull.
 */

import type { AnimatedValue, ScrollEvent, ScrollProps } from 'nsh'
import type { PullToRefreshTokenContract } from './tokens'

import { createAnimatedValue, Scroll, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import {
  PULL_TO_REFRESH_TOKEN_NAME,
  PULL_TO_REFRESH_TOKENS,

} from './tokens'
import refreshData from './tokens.json'

interface PullToRefreshData {
  threshold: number
  indicatorMaxDistance: number
}

const P = refreshData as unknown as PullToRefreshData

export * from './tokens'

/** The pull's fraction toward the refresh threshold, 0..1 (clamped). */
export function pullRefreshProgress(pull: number, threshold: number): number {
  const t = Number.isFinite(threshold) && threshold > 0
    ? threshold
    : P.threshold
  const v = Number.isFinite(pull)
    ? pull
    : 0
  return Math.min(1, Math.max(0, v / t))
}

/**
 * A commonly used indicator scale: `min` at rest → 1 at the threshold.
 * A documented convenience, not a token (the M3 pull-to-refresh family has
 * no scale row; the demos choose their own interpolation).
 */
export function pullRefreshScale(pull: number, threshold: number, min = 0.6): number {
  const lo = Number.isFinite(min)
    ? Math.min(1, Math.max(0, min))
    : 0.6
  return lo + (1 - lo) * pullRefreshProgress(pull, threshold)
}

export interface PullToRefreshProps extends ScrollProps {
  /** Whether a refresh is in flight (controlled). */
  refreshing: boolean
  /** Starts a refresh; never called while `refreshing` or `disabled`. */
  onRefresh?: () => void
  /** Draws the app's own indicator instead of the platform spinner. */
  indicator?: (pull: AnimatedValue) => import('nsh').JSX.Element
  /**
   * Pull distance that triggers a refresh and the overlay height while
   * refreshing (default 80dp — androidx PositionalThreshold).
   */
  threshold?: number
  /** Refuses refreshes and scrolling. */
  disabled?: boolean
}

/** Pull-to-refresh over the native nsh scroll host. */
export function PullToRefresh(props: PullToRefreshProps) {
  const pull = createAnimatedValue(0)
  /**
   * The wrapper's own token (comp.pullToRefresh.threshold), bound here so
   * an app override reaches the real refresh threshold.
   */
  const tokens = useCompTokens<PullToRefreshTokenContract>(
    PULL_TO_REFRESH_TOKEN_NAME,
    PULL_TO_REFRESH_TOKENS,
  )
  const threshold = () => {
    const fallback = tokens.threshold()
    const t = props.threshold ?? fallback
    return Number.isFinite(t) && t > 0
      ? t
      : fallback
  }
  const custom = () => props.indicator !== undefined

  const handleRefresh = () => {
    if (props.disabled === true || props.refreshing === true)
      return
    props.onRefresh?.()
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'column', position: 'relative', flex: 1 },
        props.style,
      ]}
    >
      <Scroll
        testID={props.testID !== undefined
          ? `${props.testID}-scroll`
          : undefined}
        horizontal={props.horizontal}
        scrollable={props.disabled === true
          ? false
          : props.scrollable}
        bounces={props.bounces}
        scrollbar={props.scrollbar}
        contentInset={props.contentInset}
        contentOffset={props.contentOffset}
        decelerationRate={props.decelerationRate}
        pagingEnabled={props.pagingEnabled}
        snapToInterval={props.snapToInterval}
        snapToOffsets={props.snapToOffsets}
        snapToAlignment={props.snapToAlignment}
        disableIntervalMomentum={props.disableIntervalMomentum}
        keyboardShouldPersistTaps={props.keyboardShouldPersistTaps}
        keyboardDismissMode={props.keyboardDismissMode}
        scrollEventThrottle={props.scrollEventThrottle}
        refreshing={props.refreshing}
        onRefresh={handleRefresh}
        refreshIndicator={custom()
          ? {
              height: threshold(),
            }
          : undefined}
        pullValue={custom()
          ? pull
          : undefined}
        scrollValue={props.scrollValue}
        onScroll={(e: ScrollEvent) => props.onScroll?.(e)}
        onScrollEnd={props.onScrollEnd}
        onScrollDragStart={props.onScrollDragStart}
        onScrollDragEnd={props.onScrollDragEnd}
        onMomentumStart={props.onMomentumStart}
        onMomentumEnd={props.onMomentumEnd}
        style={{ flex: 1 }}
      >
        <View style={props.contentStyle} class={props.contentClass}>
          {props.children}
        </View>
      </Scroll>
      {custom()
        ? (
            <View
              pointerEvents="none"
              testID={props.testID !== undefined
                ? `${props.testID}-indicator`
                : undefined}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: threshold(),
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {props.indicator?.(pull)}
            </View>
          )
        : null}
    </View>
  )
}
