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
 * pinned content: while refreshing a 16dp / 2.5dp `CircularProgress`; while
 * pulling the pinned Canvas arc + arrow head (PullToRefresh.kt:822-950
 * `ArrowValues`), whose start/end angles, arrow scale and alpha are
 * `AnimatedNode`s bound to the native `pullValue` — the drawing is recorded
 * once and the platform redraws it, with NO per-frame JS. One recorded
 * difference: androidx springs the arrow alpha between MinAlpha/MaxAlpha over
 * time (DefaultEffects) while this draws it as a pull-position near-step at
 * the threshold. A caller `indicator` replaces the whole default (the
 * existing custom path). The decorative chrome is hidden from assistive
 * technologies (the scroll's refresh action and the status node are the AT
 * path).
 *
 * Behavior change vs the old platform spinner: the refresh now triggers at
 * the pinned 80dp app-drawn pull distance (the native spinner used the
 * platform's own metric), so a gesture travels farther through the scroll's
 * resistance before it fires; the gesture, AT action and gating contracts
 * are unchanged.
 */

import type { AnimatedValue, CanvasRenderingContext2D, ScrollEvent, ScrollProps } from 'nsh'
import type { PullToRefreshTokenContract } from './tokens'

import { announce, Canvas, createAnimatedValue, Scroll, View } from 'nsh'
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
/** The pinned arrow's arc radius, arrow width/height and alpha ends. */
const ARC_RADIUS = 5.5
const ARROW_WIDTH = 10
const ARROW_HEIGHT = 5
const MIN_ALPHA = 0.3
const MAX_ALPHA = 1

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

/**
 * The pinned pull indicator's arc/arrow values (androidx PullToRefresh.kt:
 * 822-950 `ArrowValues`), in DEGREES (androidx carries turn fractions and
 * multiplies by 360 when it draws):
 *
 *   adjustedPercent = max(min(1, p) - 0.4, 0) * 5/3
 *   linearTension   = clamp(|p| - 1, 0, 2)
 *   tensionPercent  = linearTension - linearTension² / 4
 *   endTrim         = adjustedPercent * 0.8
 *   rotation        = (-0.25 + 0.4*adjustedPercent + tensionPercent) * 0.5
 *   startAngle      = rotation * 360
 *   endAngle        = (rotation + endTrim) * 360
 *   scale           = min(1, adjustedPercent)
 *
 * A negative/NaN progress reads as 0; progress above 1 keeps the tension term
 * (the over-pull stretch). Pure so the headless tests can pin the maths; the
 * Canvas binds AnimatedNode versions of the same expressions to the native
 * pull, so this function never runs per frame.
 */
export function pullRefreshArrow(progress: number): {
  rotation: number
  startAngle: number
  endAngle: number
  scale: number
} {
  const p = Number.isFinite(progress)
    ? Math.max(0, progress)
    : 0
  const adjustedPercent = Math.max(Math.min(1, p) - 0.4, 0) * 5 / 3
  const overshootPercent = Math.abs(p) - 1
  const linearTension = Math.min(2, Math.max(0, overshootPercent))
  const tensionPercent = linearTension - linearTension ** 2 / 4
  const endTrim = adjustedPercent * 0.8
  const rotation = (-0.25 + 0.4 * adjustedPercent + tensionPercent) * 0.5
  return {
    rotation,
    startAngle: rotation * 360,
    endAngle: (rotation + endTrim) * 360,
    scale: Math.min(1, adjustedPercent),
  }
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
   * The drawing nodes for the pulling arc + arrow head — the pinned
   * `ArrowValues` (PullToRefresh.kt:822-950) expressed as AnimatedNodes on
   * the native pull. The Canvas records ONE drawing; the platform reads these
   * nodes while it draws and redraws them every frame, so NO JS runs per
   * frame. The values mirror [[pullRefreshArrow]] (which pins the maths):
   * start/end angles in radians for `arc`, the head's `scale`, and the alpha.
   *
   * The alpha's pinned behaviour is a TIME spring between MinAlpha/MaxAlpha
   * (`animateFloatAsState` over DefaultEffects, PullToRefresh.kt:947-948);
   * here it is a pull-POSITION near-step at the threshold (0.999 → 1 of the
   * fraction). That is the one recorded difference — not an identical
   * reproduction.
   */
  const pullArrowNodes = () => {
    const fraction = pull.div(threshold())
    // adjustedPercent = max(min(1, p) - 0.4, 0) * 5/3, clamped.
    const adjusted = fraction.interpolate({
      inputRange: [0.4, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    })
    // linearTension = clamp(|p| - 1, 0, 2).
    const tension = fraction.sub(1).interpolate({
      inputRange: [0, 2],
      outputRange: [0, 2],
      extrapolate: 'clamp',
    })
    // tensionPercent = tension - tension²/4.
    const tensionPercent = tension.sub(tension.mul(tension).div(4))
    // rotation = (-0.25 + 0.4*adjusted + tensionPercent) * 0.5 (a TURN).
    const rotation = adjusted.mul(0.4).add(tensionPercent).sub(0.25).mul(0.5)
    const degreesToRadians = Math.PI / 180
    return {
      // startAngle = rotation*360; endAngle = (rotation + adjusted*0.8)*360.
      startAngle: rotation.mul(360).mul(degreesToRadians),
      endAngle: rotation.add(adjusted.mul(0.8)).mul(360).mul(degreesToRadians),
      scale: adjusted.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      }),
      alpha: fraction.interpolate({
        inputRange: [0.999, 1],
        outputRange: [MIN_ALPHA, MAX_ALPHA],
        extrapolate: 'clamp',
      }),
    }
  }
  /**
   * The pulling mark's recorded drawing (the pinned
   * `CircularArrowProgressIndicator`): a 16dp Canvas, a 2.5dp butt-cap arc
   * of radius `ArcRadius + stroke/2` from startAngle to endAngle, then the
   * 10×5 chevron scaled by the pull, translated to the arc's edge and turned
   * with `endAngle - stroke`. Every varying argument is an AnimatedNode. The
   * pinned source wraps both in `rotate(degrees = values.rotation)` — a turn
   * FRACTION where degrees are expected (≤0.5°, a no-op) — so no outer
   * rotation is recorded: the arc's angles and the head's own turn carry the
   * real orientation.
   */
  const drawPullArrow = (cx: CanvasRenderingContext2D) => {
    const nodes = pullArrowNodes()
    const center = SPINNER_SIZE / 2
    const arcRadius = ARC_RADIUS + SPINNER_STROKE / 2
    const halfArrow = nodes.scale.mul(ARROW_WIDTH / 2)
    cx.lineWidth = SPINNER_STROKE
    cx.lineCap = 'butt'
    cx.strokeStyle = indicatorColor()
    cx.globalAlpha = nodes.alpha
    cx.beginPath()
    cx.arc(center, center, arcRadius, nodes.startAngle, nodes.endAngle)
    cx.stroke()
    cx.save()
    cx.translate(
      halfArrow.mul(-1).add(arcRadius + center),
      center - SPINNER_STROKE,
    )
    cx.rotate(nodes.endAngle.sub(SPINNER_STROKE * Math.PI / 180))
    cx.beginPath()
    cx.moveTo(0, 0)
    cx.lineTo(halfArrow, nodes.scale.mul(ARROW_HEIGHT))
    cx.lineTo(nodes.scale.mul(ARROW_WIDTH), 0)
    cx.stroke()
    cx.restore()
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
                        <Canvas
                          style={{ width: SPINNER_SIZE, height: SPINNER_SIZE }}
                          draw={drawPullArrow}
                        />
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
