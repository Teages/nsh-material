/**
 * MD3 pull-to-refresh: a wrapper over nsh's native `<Scroll>` refresh host
 * (`refreshing` / `onRefresh` / `refreshIndicator` / `pullValue`) with an
 * optional caller-drawn indicator overlay and refresh gating. m3.material.io
 * has no page for it (catalog-only); the semantics are androidx's
 * `PullToRefreshDefaults`.
 *
 * References:
 * - .agents/skills/material-3/references/androidx-material3/pulltorefresh/PullToRefresh.kt
 *
 * Accessibility: the refresh gesture alone is unusable with a screen reader,
 * so the scroll carries a custom "refresh" action and a busy state while
 * refreshing, the refresh trigger announces, and an invisible 1×1 progress
 * status node (role progressbar, busy) exposes the in-flight refresh. The
 * visible alternate refresh button belongs to app chrome (a menu/toolbar
 * action), which this layout wrapper cannot place without changing the M3
 * surface.
 */

import type { AnimatedValue, ScrollEvent, ScrollProps } from 'nsh'
import type { PullToRefreshTokenContract } from './tokens'

import { announce, createAnimatedValue, Scroll, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import {
  PULL_TO_REFRESH_TOKEN_NAME,
  PULL_TO_REFRESH_TOKENS,
} from './tokens'

/** androidx `PositionalThreshold`; the pure helper runs outside a component scope. */
const DEFAULT_THRESHOLD = 80

export * from './tokens'

/** The pull's fraction toward the refresh threshold, 0..1 (clamped). */
export function pullRefreshProgress(pull: number, threshold: number): number {
  const t = Number.isFinite(threshold) && threshold > 0
    ? threshold
    : DEFAULT_THRESHOLD
  const v = Number.isFinite(pull)
    ? pull
    : 0
  return Math.min(1, Math.max(0, v / t))
}

/**
 * A commonly used indicator scale: `min` at rest → 1 at the threshold. A
 * convenience, not a token — the references have no scale row.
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
  /**
   * Spoken while a refresh is in flight (role progressbar + busy) and on
   * the trigger; default `"Refreshing"`. The visible alternate control is
   * app chrome (a menu/toolbar refresh button) — pass the same idea there.
   */
  refreshLabel?: string
  /** Label of the custom "refresh" accessibility action; default `"Refresh"`. */
  refreshActionLabel?: string
}

/** Pull-to-refresh over the native nsh scroll host. */
export function PullToRefresh(props: PullToRefreshProps) {
  const pull = createAnimatedValue(0)
  // Bound here so an app override reaches the real refresh threshold.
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
  const refreshLabel = () => props.refreshLabel ?? 'Refreshing'
  const refreshActionLabel = () => props.refreshActionLabel ?? 'Refresh'
  const canRefresh = () => props.onRefresh !== undefined
    && props.disabled !== true
    && props.refreshing !== true

  const handleRefresh = () => {
    if (props.disabled === true || props.refreshing === true)
      return
    announce(refreshLabel())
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
        // The gesture is the primary path; AT users get the same trigger
        // through the actions rotor/menu (a non-gesture entry) and hear the
        // in-flight refresh through the busy state + status node below.
        accessibilityHint={canRefresh()
          ? 'Pull down to refresh'
          : undefined}
        accessibilityState={props.refreshing
          ? { busy: true }
          : undefined}
        accessibilityActions={canRefresh()
          ? [
              {
                name: 'refresh',
                label: refreshActionLabel(),
              },
            ]
          : undefined}
        onAccessibilityAction={(e) => {
          if (e.actionName === 'refresh')
            handleRefresh()
        }}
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
      {props.refreshing
        ? (
            <View
              testID={props.testID !== undefined
                ? `${props.testID}-status`
                : undefined}
              accessible
              role="progressbar"
              accessibilityLabel={refreshLabel()}
              accessibilityState={{ busy: true }}
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                top: 0,
                left: 0,
                width: 1,
                height: 1,
              }}
            />
          )
        : null}
      {custom()
        ? (
            <View
              testID={props.testID !== undefined
                ? `${props.testID}-indicator`
                : undefined}
              style={{
                pointerEvents: 'none',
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
