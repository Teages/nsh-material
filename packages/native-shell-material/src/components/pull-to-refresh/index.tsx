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
 * `ArrowValues`), whose angles, translated frame and scale are
 * `AnimatedNode`s bound to the native `pullValue` — the drawing is recorded
 * once and the platform redraws it, with NO per-frame JS. The arrow alpha is
 * the pinned target (`progress >= 1` → MaxAlpha, else MinAlpha,
 * PullToRefresh.kt:825) sprung over DefaultEffects; nsh has no
 * pull-threshold event (AnimatedValue has no change event), so a 16ms
 * `getValue()` poll only DETECTS the target flip (the top-app-bar precedent)
 * — the spring itself is native, not a step. A caller `indicator` replaces
 * the whole default (the existing custom path). The decorative chrome is
 * hidden from assistive technologies (the scroll's refresh action and the
 * status node are the AT path).
 *
 * Behavior change vs the old platform spinner: the refresh now triggers at
 * the pinned 80dp app-drawn pull distance (the native spinner used the
 * platform's own metric), so a gesture travels farther through the scroll's
 * resistance before it fires; the gesture, AT action and gating contracts
 * are unchanged.
 */

import type { AnimatedValue, CanvasRenderingContext2D, ScrollEvent, ScrollProps } from 'nsh'
import type { PullToRefreshTokenContract } from './tokens'

import { announce, Canvas, cleanup, createAnimatedValue, effect, Scroll, View } from 'nsh'
import { springPresetFrom } from '../../foundation/motion'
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
/** Level2 penumbra room (`0 2px 6px 2px`, ~13px); the strip still clips above its top. */
const INDICATOR_SHADOW_BLEED = 16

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

/**
 * The arrow alpha's TARGET (androidx PullToRefresh.kt:825 `derivedStateOf`):
 * `progress >= 1` → MaxAlpha (1), otherwise MinAlpha (0.3). The component
 * springs its `AnimatedValue` toward this target over DefaultEffects (the
 * pinned `animateFloatAsState`), so the value is never stepped.
 */
export function pullRefreshAlphaTarget(pull: number, threshold: number): number {
  const t = Number.isFinite(threshold) && threshold > 0
    ? threshold
    : DEFAULT_THRESHOLD
  const v = Number.isFinite(pull)
    ? pull
    : 0
  return v >= t
    ? MAX_ALPHA
    : MIN_ALPHA
}

/**
 * The pinned pull indicator's arrow FRAME for a 16dp canvas (default), in the
 * order androidx actually draws it (PullToRefresh.kt:885-920 `drawArrow`):
 * the path is translated to the arc's edge FIRST, then the DrawScope
 * `rotate(degrees)` turns the CANVAS around its center — the outer
 * `rotate(degrees = values.rotation)` (a turn fraction used as degrees) and
 * the head's `rotate(degrees = values.endAngle - strokeWidth)` both pivot at
 * the canvas center, NOT at the translated arrow origin.
 *
 * Angles are radians (the Canvas `arc`/`rotate` units); `outerRotation` is the
 * tiny outer turn, `headRotation` is `outerRotation + endAngle - stroke`.
 * Pure so the headless tests can pin the transform order and pivot.
 */
export function pullRefreshArrowFrame(progress: number, size = 16): {
  pivot: { x: number, y: number }
  points: Array<{ x: number, y: number }>
  outerRotation: number
  headRotation: number
  startAngle: number
  endAngle: number
  arcRadius: number
  stroke: number
  scale: number
} {
  const arrow = pullRefreshArrow(progress)
  const center = size / 2
  const arcRadius = ARC_RADIUS + SPINNER_STROKE / 2
  const stroke = SPINNER_STROKE
  const inset = ARROW_WIDTH / 2 * arrow.scale
  const translateX = arcRadius + center - inset
  const translateY = center - stroke
  const rad = Math.PI / 180
  return {
    pivot: { x: center, y: center },
    points: [
      { x: translateX, y: translateY },
      { x: translateX + ARROW_WIDTH / 2 * arrow.scale, y: translateY + ARROW_HEIGHT * arrow.scale },
      { x: translateX + ARROW_WIDTH * arrow.scale, y: translateY },
    ],
    // DrawScope.rotate turns the canvas around its center: the outer call
    // receives the turn FRACTION as degrees; the head adds the END angle
    // (degrees) minus the stroke width.
    outerRotation: arrow.rotation * rad,
    headRotation: (arrow.rotation + arrow.endAngle - stroke) * rad,
    startAngle: arrow.startAngle * rad,
    endAngle: arrow.endAngle * rad,
    arcRadius,
    stroke,
    scale: arrow.scale,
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
   * The arrow's alpha — the pinned `derivedStateOf` target (`progress >= 1`
   * → MaxAlpha, else MinAlpha) animated over the DefaultEffects spring
   * (`animateFloatAsState`, PullToRefresh.kt:825/947-948). nsh has no
   * pull-threshold event and AnimatedValue has no change event (the
   * top-app-bar poll precedent), so a 16ms `getValue()` poll ONLY detects the
   * target flip; the change springs this real AnimatedValue (native
   * animation — never a stepped value), and the Canvas binds it natively.
   */
  const alpha = createAnimatedValue(MIN_ALPHA)
  effect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    // The last TARGET (not the animated value): the spring retargets only
    // when the pinned derived state flips, as animateFloatAsState does.
    let target = pullRefreshAlphaTarget(0, threshold())
    const poll = async () => {
      // `alive` is flipped by the cleanup below, not inside the loop body.
      // eslint-disable-next-line no-unmodified-loop-condition
      while (alive) {
        const v = await pull.getValue()
        if (!alive)
          return
        const next = pullRefreshAlphaTarget(v, threshold())
        if (next !== target) {
          target = next
          void alpha.spring(next, springPresetFrom(md, 'defaultEffects'))
        }
        await new Promise<void>((resolve) => {
          timer = setTimeout(resolve, 16)
        })
      }
    }
    void poll()
    cleanup(() => {
      alive = false
      clearTimeout(timer)
    })
  })
  /**
   * The drawing nodes for the pulling arc + arrow head — the pinned
   * `ArrowValues` (PullToRefresh.kt:822-950) expressed as AnimatedNodes on
   * the native pull. The Canvas records ONE drawing; the platform reads these
   * nodes while it draws and redraws them every frame, so NO JS runs per
   * frame, and the alpha is the separate sprung AnimatedValue above.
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
    const endAngle = rotation.add(adjusted.mul(0.8)).mul(360).mul(degreesToRadians)
    return {
      // startAngle = rotation*360; endAngle = (rotation + adjusted*0.8)*360.
      startAngle: rotation.mul(360).mul(degreesToRadians),
      endAngle,
      // DrawScope.rotate pivots at the canvas center: the outer rotate gets
      // the turn FRACTION as degrees; the head gets that plus the END angle
      // minus the stroke width (the pinned drawArrow order).
      outerRotation: rotation.mul(degreesToRadians),
      headRotation: rotation.mul(degreesToRadians)
        .add(endAngle)
        .sub(SPINNER_STROKE * degreesToRadians),
      scale: adjusted.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      }),
    }
  }
  /**
   * The pulling mark's recorded drawing (the pinned
   * `CircularArrowProgressIndicator`, PullToRefresh.kt:885-920): a 16dp
   * Canvas, a 2.5dp butt-cap arc of radius `ArcRadius + stroke/2` under the
   * outer rotation, then the 10×5 chevron whose path is translated to the
   * arc's edge FIRST and turned afterwards around the CANVAS CENTER (the
   * DrawScope `rotate` pivot) — not around its own translated origin. Every
   * varying argument is an AnimatedNode; `alpha` is the separately sprung
   * AnimatedValue bound natively.
   */
  const drawPullArrow = (cx: CanvasRenderingContext2D) => {
    const nodes = pullArrowNodes()
    const center = SPINNER_SIZE / 2
    const arcRadius = ARC_RADIUS + SPINNER_STROKE / 2
    const halfArrow = nodes.scale.mul(ARROW_WIDTH / 2)
    const translateX = halfArrow.mul(-1).add(arcRadius + center)
    const translateY = center - SPINNER_STROKE
    cx.lineWidth = SPINNER_STROKE
    cx.lineCap = 'butt'
    cx.strokeStyle = indicatorColor()
    cx.globalAlpha = alpha
    // The pinned outer `rotate(degrees = values.rotation)` wraps the whole
    // drawing and pivots at the canvas center; DrawScope rotates the canvas,
    // so the context is turned about (center, center) before the arc.
    cx.save()
    cx.translate(center, center)
    cx.rotate(nodes.outerRotation)
    cx.translate(-center, -center)
    cx.beginPath()
    cx.arc(center, center, arcRadius, nodes.startAngle, nodes.endAngle)
    cx.stroke()
    cx.restore()
    // The head: the pinned path is translated first, then turned around the
    // canvas center (`headRotation` = outer + endAngle - stroke).
    cx.save()
    cx.translate(center, center)
    cx.rotate(nodes.headRotation)
    cx.translate(-center, -center)
    cx.beginPath()
    cx.moveTo(translateX, translateY)
    cx.lineTo(center + arcRadius, nodes.scale.mul(ARROW_HEIGHT).add(translateY))
    cx.lineTo(halfArrow.add(center + arcRadius), translateY)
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
          fraction. The strip clips above its top (the resting box sits at
          −size) and extends past the travel distance so the Level2 shadow
          is not cut off (IndicatorBox's clipRect leaves the bottom open).
          Hidden from AT: the scroll's refresh action and the status node
          below are the accessible path (the pinned IndicatorBox's content
          is a visual indicator). */}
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
                height: indicatorMaxDistance() + INDICATOR_SHADOW_BLEED,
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
