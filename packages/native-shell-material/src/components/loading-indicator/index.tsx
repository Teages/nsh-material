/**
 * MD3 Expressive loading indicator: the indeterminate shape-morph loop and the
 * determinate progress form, plus the contained variants.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type { KeyframeValue } from 'nsh'
import type { Shape } from '../../foundation/shape'

import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { LoadingIndicatorTokenContract } from './tokens'
import { Canvas, cleanup, createAnimatedValue, View } from 'nsh'
import { buildShape, morphKeyframes, morphPolygonPoints, VERTEX_COUNT } from '../../foundation/shape'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { clamp01 } from '../progress'
import { LOADING_INDICATOR_SHAPES } from './shapes'

import {
  LOADING_INDICATOR_TOKENS,
} from './tokens'

export * from './shapes'
export * from './tokens'

export interface LoadingIndicatorProps {
  /** Square edge in points (default 48, clamped to 24–240); the morph draws at 38/48 of it. */
  size?: number
  /** Fill colour; defaults to the theme's `primary`. Canvas paint, so an animated colour binds. */
  color?: AnimatedColor
  /** Determinate progress 0..1 (clamped, NaN reports 0); omit for the morph loop. */
  progress?: number
  testID?: string
  /** Announced name (default "Loading"); describe the purpose, not the component. */
  accessibilityLabel?: string
  /** Internal: the contained variant hides the inner canvas so its container is the one node. */
  accessibilityElementsHidden?: boolean
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string
  style?: any
}

export interface ContainedLoadingIndicatorProps {
  /** Square edge in points (default 48, clamped to 24–240); the morph draws at 38/48 inside it. */
  size?: number
  /** Morphing shape colour; defaults to the theme's `onPrimaryContainer`. */
  color?: AnimatedColor
  /** Container fill; defaults to the theme's `primaryContainer`. */
  containerColor?: string
  /** Determinate progress 0..1 (clamped); omit for the morph loop. */
  progress?: number
  testID?: string
  /** Announced name (default "Loading"); role and label ride the container. */
  accessibilityLabel?: string
  /** Extra classes, merged after the container's own (later classes win). */
  class?: string
  style?: any
}

/** androidx MorphIntervalMillis: one morph per 650 ms. */
const MORPH_INTERVAL_MILLIS = 650
const QUARTER_TURN_DEGREES = 90
const GLOBAL_ROTATION_MILLIS = 4666
/** NOTE: an empirical cubic-Bézier fit to the d0.6/s200 morph spring, which publishes no curve. */
const SPRING_RAMP = {
  riseMillis: 278,
  riseBezier: [0.256, 0.032, 0.434, 1.032],
  settleMillis: 196,
  settleBezier: [0.265, 0.004, 0.54, 0.763],
  overshoot: 0.0948,
} as const
/** `md.comp.loading-indicator`'s 24–240 size bounds. */
const FOOTPRINT_MIN = 24
const FOOTPRINT_MAX = 240

/** The official seven-shape cycle, in draw order (androidx IndeterminateIndicatorPolygons). */
const RADII: readonly Shape[] = LOADING_INDICATOR_SHAPES
const SHAPE_COUNT = RADII.length

/** NOTE: the circle is not a cycle shape, so it is resolved here; the 18° rotation is androidx's no-op. */
const DETERMINATE_RADII: readonly Shape[] = [
  buildShape({
    shape: { kind: 'circle' },
    transform: { rotateDeg: 360 / 20 },
  }),
  RADII[0],
]

/** The determinate morph at `progress`: the per-vertex lerp from Circle to SoftBurst. Static. */
export function determinateShape(progress: number): Shape {
  const p = clamp01(progress)
  const circle = DETERMINATE_RADII[0]
  const burst = DETERMINATE_RADII[1]
  return circle.map((r, v) => r + ((burst[v] ?? r) - r) * p)
}

export function determinateRotationDegrees(progress: number): number {
  return -clamp01(progress) * 180
}

const KEYS = morphKeyframes(RADII)

const MORPH_PERIOD = MORPH_INTERVAL_MILLIS * SHAPE_COUNT

const QUARTER_TURN = (QUARTER_TURN_DEGREES / 360) * Math.PI * 2

/** NOTE: 0.01 of the drawn size — a residual round-join stroke hides the sampled corners' edge. */
const CORNER_FRACTION = 0.01

/** A cubic Bézier as nsh's easing tuple; a truncated row throws. */
function bezier(points: readonly number[]): [number, number, number, number] {
  if (points.length !== 4)
    throw new Error(`a cubic Bézier needs four control points, got ${points.length}`)
  const [a, b, c, d] = points as [number, number, number, number]
  return [a, b, c, d]
}

const MORPH_FRAMES: KeyframeValue[] = (() => {
  const ramp = SPRING_RAMP
  const interval = MORPH_INTERVAL_MILLIS
  const riseEnd = ramp.riseMillis / MORPH_PERIOD
  const settleEnd = (ramp.riseMillis + ramp.settleMillis) / MORPH_PERIOD
  const frames: KeyframeValue[] = [
    {
      offset: 0,
      value: 0,
      easing: bezier(ramp.riseBezier),
    },
  ]
  for (let m = 0; m < SHAPE_COUNT; m++) {
    const start = (m * interval) / MORPH_PERIOD
    frames.push({
      offset: start + riseEnd,
      value: m + 1 + ramp.overshoot,
      easing: bezier(ramp.settleBezier),
    })
    frames.push({ offset: start + settleEnd, value: m + 1 })
    if (m < SHAPE_COUNT - 1) {
      frames.push({
        offset: start + interval / MORPH_PERIOD,
        value: m + 1,
        easing: bezier(ramp.riseBezier),
      })
    }
  }
  frames.push({ offset: 1, value: SHAPE_COUNT })
  return frames
})()

const TWO_PI = Math.PI * 2

function clampFootprint(size: number): number {
  return Math.max(
    FOOTPRINT_MIN,
    Math.min(FOOTPRINT_MAX, size),
  )
}

function MorphingIndicator(props: LoadingIndicatorProps) {
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  // Timeline 1 (the morph). It restarts each cycle through a one-wakeup loop:
  // 7 quarter-turns do not close a 360° multiple, so the restart steps the
  // accumulator in the same task.
  const morph = createAnimatedValue(0)
  const spin = createAnimatedValue(0)
  const turns = createAnimatedValue(0)
  let accumulatedTurns = 0
  let cycling = true
  cleanup(() => {
    cycling = false
    void morph.stop()
    void spin.stop()
  })
  void (async () => {
    let pending = morph.keyframes(MORPH_FRAMES, { duration: MORPH_PERIOD, iterations: 1 })
    // eslint-disable-next-line no-unmodified-loop-condition
    while (cycling) {
      const { finished } = await pending
      if (!cycling || !finished)
        break
      // Restart then step in one task, so no frame sees (morph = 7, turns
      // unstepped) or (morph = 0, stepped).
      pending = morph.keyframes(MORPH_FRAMES, { duration: MORPH_PERIOD, iterations: 1 })
      accumulatedTurns += QUARTER_TURN * SHAPE_COUNT
      turns.set(accumulatedTurns)
    }
  })()
  void spin.keyframes([0, 360], {
    duration: GLOBAL_ROTATION_MILLIS,
    easing: 'linear',
    iterations: 'infinite',
  })

  // androidx's rotation sum: quarter-turn × morph + accumulator + global spin.
  const rotation = morph
    .mul(QUARTER_TURN)
    .add(turns)
    .add(spin.mul(TWO_PI / 360))

  // Closures, so a later `size`/token change resizes the canvas.
  const width = () => clampFootprint(props.size ?? tokens.container.width())
  const height = () => clampFootprint(props.size ?? tokens.container.height())
  // androidx ActiveIndicatorScale = indicator size / min(container w, h) = 38/48.
  const indicatorScale = () =>
    tokens.activeIndicator.size()
    / Math.min(tokens.container.width(), tokens.container.height())

  return (
    <Canvas
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
      accessibilityElementsHidden={props.accessibilityElementsHidden}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{
        width: width(),
        height: height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const center = width / 2
        const shapeSize = width * indicatorScale()
        // The stroke straddles the path by half its width.
        const corner = shapeSize * CORNER_FRACTION
        const pathRadius = Math.max(0, shapeSize / 2 - corner)
        const color = props.color ?? tokens.activeIndicator.color()
        cx.fillStyle = color
        cx.strokeStyle = color
        cx.lineWidth = 2 * corner
        cx.lineJoin = 'round'
        cx.save()
        cx.translate(center, center)
        cx.rotate(rotation)
        cx.beginPath()
        for (let v = 0; v < VERTEX_COUNT; v++) {
          const x = morph
            .interpolate({ inputRange: KEYS.inputRange, outputRange: KEYS.xOutputs[v] })
            .mul(pathRadius)
          const y = morph
            .interpolate({ inputRange: KEYS.inputRange, outputRange: KEYS.yOutputs[v] })
            .mul(pathRadius)
          if (v === 0) {
            cx.moveTo(x, y)
          }
          else {
            cx.lineTo(x, y)
          }
        }
        cx.closePath()
        cx.fill()
        cx.stroke()
        cx.restore()
      }}
    />
  )
}

/** The determinate form: the Circle → SoftBurst morph frozen at `progress`, no timeline. */
function DeterminateMorphingIndicator(
  props: LoadingIndicatorProps & { progress: number },
) {
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  const width = () => clampFootprint(props.size ?? tokens.container.width())
  const height = () => clampFootprint(props.size ?? tokens.container.height())
  const indicatorScale = () =>
    tokens.activeIndicator.size()
    / Math.min(tokens.container.width(), tokens.container.height())
  return (
    <Canvas
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.progress) * 100),
      }}
      accessibilityElementsHidden={props.accessibilityElementsHidden}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{
        width: width(),
        height: height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const center = width / 2
        const shapeSize = width * indicatorScale()
        const corner = shapeSize * CORNER_FRACTION
        const pathRadius = Math.max(0, shapeSize / 2 - corner)
        const color = props.color ?? tokens.activeIndicator.color()
        const p = clamp01(props.progress)
        cx.fillStyle = color
        cx.strokeStyle = color
        cx.lineWidth = 2 * corner
        cx.lineJoin = 'round'
        cx.save()
        cx.translate(center, center)
        cx.rotate((determinateRotationDegrees(p) * Math.PI) / 180)
        cx.beginPath()
        const points = morphPolygonPoints(
          DETERMINATE_RADII[0],
          DETERMINATE_RADII[1],
          p,
          pathRadius * 2,
        )
        for (let v = 0; v < VERTEX_COUNT; v++) {
          const [x, y] = points[v]
          if (v === 0) {
            cx.moveTo(x, y)
          }
          else {
            cx.lineTo(x, y)
          }
        }
        cx.closePath()
        cx.fill()
        cx.stroke()
        cx.restore()
      }}
    />
  )
}

/** The public indicator: the morph loop by default, the determinate form when `progress` is given. */
export function LoadingIndicator(props: LoadingIndicatorProps) {
  return (
    <>
      {props.progress === undefined
        ? (
            <MorphingIndicator
              size={props.size}
              color={props.color}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              accessibilityElementsHidden={props.accessibilityElementsHidden}
              class={props.class}
              style={props.style}
            />
          )
        : (
            <DeterminateMorphingIndicator
              progress={props.progress}
              size={props.size}
              color={props.color}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              accessibilityElementsHidden={props.accessibilityElementsHidden}
              class={props.class}
              style={props.style}
            />
          )}
    </>
  )
}
/**
 * NOTE: the container is a background, not a smaller stage (the inner canvas takes
 * the whole footprint and shrinks its draw to 38/48); no track ring exists.
 */
export function ContainedLoadingIndicator(props: ContainedLoadingIndicatorProps) {
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  const md = useMaterialTheme()
  const width = () => clampFootprint(props.size ?? tokens.container.width())
  const height = () => clampFootprint(props.size ?? tokens.container.height())
  const footprint = () => Math.min(width(), height())
  return (
    <View
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={
        props.progress === undefined
          ? undefined
          : {
              min: 0,
              max: 100,
              now: Math.round(clamp01(props.progress) * 100),
            }
      }
      accessibilityState={props.progress === undefined
        ? { busy: true }
        : undefined}
      class={`shrink-0 items-center justify-center ${props.class ?? ''}`}
      style={{
        width: width(),
        height: height(),
        borderRadius: cornerRadiusFrom(md, tokens.container.shape(), footprint()),
        backgroundColor:
          props.containerColor ?? tokens.contained.container.color(),
        ...props.style,
      }}
    >
      <LoadingIndicator
        size={footprint()}
        color={props.color ?? tokens.contained.activeIndicator.color()}
        progress={props.progress}
        accessibilityElementsHidden
      />
    </View>
  )
}
