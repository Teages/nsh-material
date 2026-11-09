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
 *
 * The DEFAULT indicator is the androidx Material chrome (no caller
 * `indicator`): the native spinner is hidden and this wrapper always drives
 * the app-drawn mode (`refreshIndicator` + `pullValue`), drawing the
 * PullToRefreshDefaults box — 40dp, full corner, surfaceContainerHigh,
 * Level2 elevation only while pulling/refreshing, translated
 * `fraction × IndicatorMaxDistance − size` behind the content — with the
 * pinned content (a 16dp / 2.5dp circular indicator; while pulling, the
 * pull-bound mark). A caller `indicator` replaces it entirely (the existing
 * custom path). The decorative chrome is hidden from assistive technologies
 * (the scroll's refresh action and the status node are the AT path).
 *
 * Behavior change vs the old platform spinner: the refresh now triggers at
 * the pinned 80dp app-drawn pull distance (the native spinner used the
 * platform's own metric), so a gesture travels farther through the scroll's
 * resistance before it fires; the gesture, AT action and gating contracts
 * are unchanged.
 */

import type { AnimatedValue, ScrollEvent, ScrollProps } from 'nsh'
import type { PullToRefreshTokenContract } from './tokens'

import { announce, createAnimatedValue, Scroll, View } from 'nsh'
import { Icon } from '../../foundation/icon'
import { shadowWithColor } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { CircularProgress } from '../progress'
import {
  PULL_TO_REFRESH_TOKEN_NAME,
  PULL_TO_REFRESH_TOKENS,
} from './tokens'

/** androidx `PositionalThreshold`; the pure helper runs outside a component scope. */
const DEFAULT_THRESHOLD = 80

/**
 * The default indicator content's glyph size and stroke (PullToRefresh.kt
 * `SpinnerSize` 16.dp and `StrokeWidth` 2.5.dp — internal vals, not
 * PullToRefreshDefaults properties, so they stay renderer constants).
 */
const SPINNER_SIZE = 16
const SPINNER_STROKE = 2.5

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
  /**
   * Draws the app's own indicator in place of the Material default (the
   * PullToRefreshDefaults chrome); the caller's element owns its look while
   * this wrapper keeps the size/offset/clipping/trigger behavior.
   */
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
  const md = useMaterialTheme()
  const indicatorSize = () => tokens.indicator.size()
  const indicatorRadius = () => cornerRadiusFrom(md, tokens.indicator.shape(), indicatorSize())
  const indicatorMaxDistance = () => tokens.indicator.maxDistance()
  const indicatorColor = () => tokens.indicator.color()
  const indicatorShadow = () =>
    shadowWithColor(
      tokens.indicator.container.elevation().boxShadow,
      tokens.indicator.container.shadowColor(),
    )
  /**
   * The default indicator's translation: `fraction × maxDistance − size`
   * (PullToRefreshDefaults.IndicatorBox). The fraction is the pull over the
   * trigger threshold; `interpolate` clamps it (the box stops at the
   * threshold instead of following an over-pull). While refreshing the box
   * holds the threshold position even if a programmatic refresh never pulled
   * (the pinned distanceFraction animates to 1 there).
   */
  const indicatorTranslateY = () => {
    const size = indicatorSize()
    const maxDistance = indicatorMaxDistance()
    if (props.refreshing)
      return maxDistance - size
    return pull.interpolate({
      inputRange: [
        0,
        threshold(),
      ],
      outputRange: [-size, maxDistance - size],
    })
  }
  /**
   * The Level2 elevation shows only while pulling or refreshing
   * (PullToRefreshDefaults.IndicatorBox: `distanceFraction > 0 ||
   * isRefreshing`); the pull side is an animated near-step over the first
   * 1dp of pull.
   */
  const indicatorShadowOpacity = () =>
    props.refreshing
      ? 1
      : pull.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        })
  /**
   * The pulling content: the existing 'refresh' mark, turned through the
   * circle as the pull grows (the pinned `ArrowValues` arc END travels about
   * one turn, −45° → ~315°) with the pinned alpha (`MinAlpha` 0.3 below the
   * threshold, `MaxAlpha` 1 at it, PullToRefresh.kt:947-948). The pinned
   * default draws a Canvas arc + arrow head whose sweep follows the native
   * distanceFraction; a Canvas draw runs in JS and cannot bind the native
   * pull value, so the glyph carries the cue through native styles.
   */
  const pullMarkStyle = () => [
    {
      transform: [
        {
          rotate: pull.interpolate({
            inputRange: [
              0,
              threshold(),
            ],
            outputRange: ['0deg', '360deg'],
          }),
        },
      ],
      opacity: pull.interpolate({
        inputRange: [
          0,
          threshold(),
          threshold() + 0.001,
        ],
        outputRange: [0.3, 0.3, 1],
        extrapolate: 'clamp',
      }),
    },
  ]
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
      {/* The Material default indicator (no caller `indicator`): the
          PullToRefreshDefaults box behind the content — Level2 elevation
          only while pulling/refreshing, translated by the clamped pull
          fraction, clipped by this 80dp strip. Hidden from AT: the scroll's
          refresh action and the status node below are the accessible path
          (the pinned IndicatorBox's content is a visual indicator). */}
      {!custom()
        ? (
            <View
              testID={props.testID !== undefined
                ? `${props.testID}-default-indicator`
                : undefined}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: indicatorMaxDistance(),
                alignItems: 'center',
                overflow: 'hidden',
              }}
            >
              <View
                testID={props.testID !== undefined
                  ? `${props.testID}-default-indicator-box`
                  : undefined}
                style={{
                  position: 'absolute',
                  top: 0,
                  width: indicatorSize(),
                  height: indicatorSize(),
                  transform: [
                    {
                      translateY: indicatorTranslateY(),
                    },
                  ],
                }}
              >
                {/* The elevation layer: a duplicate of the container under
                    it so the Level2 shadow (md.sys.color.shadow tint) can
                    fade in without a transparent-box shadow. */}
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    borderRadius: indicatorRadius(),
                    backgroundColor: tokens.indicator.container.color(),
                    boxShadow: indicatorShadow() ?? undefined,
                    opacity: indicatorShadowOpacity(),
                  }}
                />
                <View
                  testID={props.testID !== undefined
                    ? `${props.testID}-default-indicator-content`
                    : undefined}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    borderRadius: indicatorRadius(),
                    backgroundColor: tokens.indicator.container.color(),
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {props.refreshing
                    ? (
                        <CircularProgress
                          size={SPINNER_SIZE}
                          strokeWidth={SPINNER_STROKE}
                          color={indicatorColor()}
                        />
                      )
                    : (
                        <View style={pullMarkStyle()}>
                          <Icon name="refresh" size={SPINNER_SIZE} color={indicatorColor()} />
                        </View>
                      )}
                </View>
              </View>
            </View>
          )
        : null}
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
        // Always app-drawn: the native spinner is hidden; the default
        // Material chrome below (or the caller's indicator) follows
        // pullValue. The height is the trigger/inset distance.
        refreshIndicator={{
          height: threshold(),
        }}
        pullValue={pull}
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
