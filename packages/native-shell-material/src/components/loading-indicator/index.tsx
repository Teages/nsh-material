/**
 * MD3 Expressive loading indicator: the indeterminate shape-morph loop (seven
 * Material shapes, a quarter-turn per morph plus a global spin) and the
 * determinate progress form, plus the contained variants.
 *
 * Display-only: one role="progressbar" node with a caller label (default
 * "Loading") — accessibilityValue 0..100 when `progress` is given, and
 * accessibilityState busy on the looping forms (the platform's
 * "indeterminate range" semantic). The contained variant keeps the inner
 * canvas out of the accessibility tree so the container is the one node.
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
  /**
   * Component footprint, square edge in points (default 48 — the hub
   * default; clamped to the guidelines' 24–240 range). The morphing shape
   * draws at 38/48 of it, which is where the spec's margin lands.
   */
  size?: number
  /**
   * Fill color; defaults to the theme-reactive `primary` token
   * (md.comp.loading-indicator.active-indicator.color). Consumed as a
   * Canvas paint (`fillStyle`/`strokeStyle` — `CanvasPaint` accepts an
   * `AnimatedNode`), so an animated color binds unchanged.
   */
  color?: AnimatedColor
  /**
   * DETERMINATE progress, 0..1 (androidx's determinate overload): the
   * morph freezes into the progress-driven Circle → SoftBurst geometry
   * (determinateShape) with the −progress·180° counterclockwise rotation
   * and no global spin — no timeline runs, the value is announced through
   * the progressbar semantics (accessibilityValue 0..100). Coerced into
   * 0..1 (NaN reports 0). Omit for the indeterminate morph loop (the
   * default). The guidelines' 'Don't transition a loading indicator into
   * a progress indicator' is a usage rule: don't morph an in-flight
   * loading indicator into progress semantics mid-wait (tokens
   * …determinate.source).
   */
  progress?: number
  testID?: string
  /**
   * Announced to assistive technologies (default "Loading"); renders
   * with the progressbar role the hub accessibility page requires.
   * Describe the purpose ("loading news article"), not the component.
   */
  accessibilityLabel?: string
  /**
   * Hides this canvas from the accessibility tree (nsh View prop,
   * .nsh/types HostProps). Internal wiring: ContainedLoadingIndicator
   * sets it on the morph it wraps so the container is the ONE announced
   * node (role progressbar + label ride the container; tokens
   * loading-indicator.json the prior build).
   */
  accessibilityElementsHidden?: boolean
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string
  style?: any
}

export interface ContainedLoadingIndicatorProps {
  /**
   * Container footprint, square edge in points (default 48 — the hub
   * container width AND height; clamped to the guidelines' 24–240 range).
   * The morph draws at 38/48 of it inside.
   */
  size?: number
  /**
   * Morphing shape color; defaults to the theme-reactive
   * `onPrimaryContainer` token (the official
   * contained.active-indicator.color — the container-visible color rule).
   * Consumed as the inner indicator's Canvas paint (animated-capable —
   * see LoadingIndicatorProps.color).
   */
  color?: AnimatedColor
  /**
   * Container fill; defaults to the theme-reactive `primaryContainer`
   * token (the official contained.container.color).
   */
  containerColor?: string
  /**
   * DETERMINATE progress, 0..1 (androidx's determinate contained
   * overload): the inner morph freezes into the progress-driven Circle →
   * SoftBurst geometry with no looping; the container announces the value
   * (accessibilityValue 0..100 — the inner canvas stays hidden). Coerced
   * into 0..1 (NaN reports 0). Omit for the indeterminate morph loop.
   */
  progress?: number
  testID?: string
  /**
   * Announced to assistive technologies (default "Loading"); the role
   * and label ride the container (the inner canvas is hidden).
   */
  accessibilityLabel?: string
  /** Extra classes, merged after the container's own (later classes win). */
  class?: string
  style?: any
}

/** androidx MorphIntervalMillis: one morph per 650ms (7 × 650 cycle). */
const MORPH_INTERVAL_MILLIS = 650
const QUARTER_TURN_DEGREES = 90
const GLOBAL_ROTATION_MILLIS = 4666
/** Empirical cubic-Bézier fit to the d0.6/s200 morph spring. */
const SPRING_RAMP = {
  riseMillis: 278,
  riseBezier: [0.256, 0.032, 0.434, 1.032],
  settleMillis: 196,
  settleBezier: [0.265, 0.004, 0.54, 0.763],
  overshoot: 0.0948,
} as const
/** The guidelines' size bounds, rendered as a clamp. */
const FOOTPRINT_MIN = 24
const FOOTPRINT_MAX = 240

/**
 * The morph cycle, in draw order (wraps back to SoftBurst): the OFFICIAL
 * seven-shape sequence — constructions src/foundation/shape-data.ts,
 * resolution shape.ts buildShape, sequence tokens …shapes.officialSequence
 * (the audit-era 4-shape approximation: tokens …shapes.appliedRetired).
 */
const RADII: readonly Shape[] = LOADING_INDICATOR_SHAPES
const SHAPE_COUNT = RADII.length // also the number of morphs per cycle

/**
 * The determinate sequence (androidx DeterminateIndicatorPolygons): the
 * Circle — RoundedPolygon.Companion.circle(numVertices = 10), the
 * graphics.shapes circle factory's CIRCULAR silhouette (official KDoc:
 * "approximating the rounding of the shape around the underlying polygon
 * vertices"; the audit-era unrounded-decagon reading is RETIRED, tokens
 * shape-data.ts …shapes.circle carries the construction) —
 * rotated 360/20 = 18° ('Rotating the circle gets us a smoother morphing
 * to the soft-burst shapes'): a no-op on the rotation-invariant radius
 * table, kept verbatim. Morphing into SoftBurst — ONE morph, NO wrap
 * (androidx morphSequence, circularSequence = false). The circle is not
 * a foundation-library row (shape-data.ts holds exactly the
 * 7-cycle shapes) — its construction is resolved by buildShape kind
 * "circle" at module load.
 */
const DETERMINATE_RADII: readonly Shape[] = [
  buildShape({
    shape: { kind: 'circle' },
    transform: { rotateDeg: 360 / 20 },
  }),
  RADII[0],
]

/**
 * The determinate morph's shape at `progress` (0..1 — coerced, NaN reports
 * 0, androidx fastCoerceIn + the NaN guard): the per-vertex radius lerp
 * from the Circle (0) to SoftBurst (1) — androidx's activeMorphIndex /
 * adjustedProgress draw math collapses to the identity over its ONE
 * determinate morph (tokens …determinate.geometry). Static: no animation
 * runs in determinate mode. Pure data-in/data-out; exported because the
 * headless tests can only read TEXT spans and the indicator renders none
 * (the evidence-boundary pattern: pin the geometry-from-progress mapping
 * here, structural presence through the fixture).
 */
export function determinateShape(progress: number): Shape {
  const p = clamp01(progress)
  const circle = DETERMINATE_RADII[0]
  const burst = DETERMINATE_RADII[1]
  return circle.map((r, v) => r + ((burst[v] ?? r) - r) * p)
}

/**
 * The determinate whole-shape rotation at `progress`, in degrees:
 * −progress × 180 COUNTerclockwise (androidx draw rotate(-progressValue *
 * 180); the indeterminate's quarter-turns + global spin are absent).
 * Clamped like determinateShape.
 */
export function determinateRotationDegrees(progress: number): number {
  return -clamp01(progress) * 180
}

/**
 * Per-vertex interpolate keyframes over 0 → SHAPE_COUNT: one output range
 * per vertex, ending with shape 0 again so the loop closes seamlessly at
 * the wrap.
 */
const KEYS = morphKeyframes(RADII)

/**
 * One morph lasts the androidx MorphIntervalMillis (650) → a 4550 ms
 * cycle over the official 7-shape set (7 × 650).
 */
const MORPH_PERIOD = MORPH_INTERVAL_MILLIS * SHAPE_COUNT

/** The quarter-turn per morph, in radians (androidx QuarterRotation). */
const QUARTER_TURN = (QUARTER_TURN_DEGREES / 360) * Math.PI * 2

/**
 * Corner polish, as a fraction of the DRAWN shape's size — a 0.01
 * residual round-join stroke over the real tangent-arc corners (a residual polish;
 * the audit-era 0.075 stand-in is retired in the design data).
 */
const CORNER_FRACTION = 0.01

/**
 * The per-morph ramp+plateau keyframes over 0 → SHAPE_COUNT (fitted curves):
 * rise (Bézier fitted to the spring's 0 → +9.48% peak), settle (peak → 1.0
 * exact — the plateau lands ON the target with no snap), hold. The final
 * plateau frame at offset 1 keeps the wrap on shape 0.
 */
/**
 * A cubic Bézier (an array of four control points) as nsh's easing
 * tuple. The length is checked, so a truncated row is a throw, not a silent
 * mis-easing.
 */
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

/** The guidelines' size bounds (24–240), rendered as a clamp. */
function clampFootprint(size: number): number {
  return Math.max(
    FOOTPRINT_MIN,
    Math.min(FOOTPRINT_MAX, size),
  )
}

/**
 * The INDETERMINATE MD3 Expressive loading indicator: a shape-morphing,
 * slowly spinning form on a native two-timeline animation (see the
 * header). Display-only: no press machinery, no state layers. Mounted by
 * the public LoadingIndicator below when `progress` is undefined (the
 * impl split mirrors progress.tsx: the mode branch is a JSX expression —
 * a live flip unmounts these loops via cleanup).
 */
function MorphingIndicator(props: LoadingIndicatorProps) {
  /**
   * The indicator's own component tokens (md.comp.loading-indicator.*),
   * bound to the nearest theme (an UNREGISTERED indicator still renders —
   * the defaults live in the component definition).
   */
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  // Timeline 1 — the morph: 0 → SHAPE_COUNT through per-morph ramp+plateau
  // keyframes (rise+settle Béziers fitted to the official d0.6/s200 spring,
  // fitted curves) at the androidx 650 ms cadence. The timeline RESTARTS per
  // cycle through a minimal JS loop (ONE wakeup per 4550 ms — zero JS per
  // frame) because 7 quarter-turns (630°) don't close a 360° multiple: the
  // restart steps the rotation accumulator +630° in the same task, emulating
  // androidx's unbounded morphRotationTargetAngle (tokens …rotation.applied).
  const morph = createAnimatedValue(0)
  // Timeline 2 — the global spin: 360° per GlobalRotationDurationMillis
  // (4666 ms), linear, restarting (androidx infiniteRepeatable tween).
  const spin = createAnimatedValue(0)
  // The accumulator: +90° per completed morph, mod-free (androidx's angle
  // grows unboundedly; f64 radians stay precise for years of spinning).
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
    // `cycling` is flipped by the cleanup above, not inside the loop body.
    // eslint-disable-next-line no-unmodified-loop-condition
    while (cycling) {
      const { finished } = await pending
      if (!cycling || !finished)
        break
      // Restart FIRST, step the accumulator SECOND — both synchronous in
      // this task, so no frame can observe (morph = 7, turns stepped) or
      // (morph = 0, turns not stepped): the effective rotation is continuous
      // across the seam either way.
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

  // Rotation = a 90° quarter-turn per morph + the cycle accumulator + the
  // global spin (androidx draw: rotate(progress·90 + morphRotationTargetAngle
  // + globalRotation) — the ramp rides the same spring-shaped morph value,
  // so it overshoots +8.5° at each peak exactly like androidx's). Static
  // node algebra, built once; the values themselves animate.
  const rotation = morph
    .mul(QUARTER_TURN)
    .add(turns)
    .add(spin.mul(TWO_PI / 360))

  // Reactive: closures so a later `size`/token change resizes the canvas
  // (captured consts would keep the first size forever).
  const width = () => clampFootprint(props.size ?? tokens.container.width())
  const height = () => clampFootprint(props.size ?? tokens.container.height())
  // androidx ActiveIndicatorScale = IndicatorSize / min(ContainerWidth,
  // ContainerHeight) = 38/48 — the guidelines' resize invariant.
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
        // The spec shape: 38/48 of the footprint (the margin note baked
        // in), re-derived from the measured width so resizes hold the
        // ratio (guidelines ratio invariant).
        const shapeSize = width * indicatorScale()
        // The stroke straddles the path by half its width, so keep the
        // shape inside the canvas by the rounding radius.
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
        // Fill + the 0.01 residual round-join stroke (polish over the
        // sampled corners — the real corner arcs come from buildShape).
        cx.fill()
        cx.stroke()
        cx.restore()
      }}
    />
  )
}

/**
 * The DETERMINATE MD3 Expressive loading indicator (androidx's determinate
 * overload, mounted by the public LoadingIndicator when `progress` is
 * given): the Circle → SoftBurst morph frozen AT progress — STATIC
 * geometry, no timeline (the impl split from MorphingIndicator exists so
 * none is even created), the whole shape rotated −progress·180°
 * counterclockwise (tokens …determinate), the value announced through the
 * progressbar semantics. Display-only.
 */
function DeterminateMorphingIndicator(
  props: LoadingIndicatorProps & { progress: number },
) {
  /**
   * The indicator's own component tokens (md.comp.loading-indicator.*) —
   * the static form draws the same rows as the loop.
   */
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  // Reactive: closures so a later `size`/token change resizes the canvas.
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
        // The spec shape: 38/48 of the footprint, as in the indeterminate
        // impl (androidx determinate scales by the same ActiveIndicatorScale
        // — its extra calculateScaleFactor term is the bounds centering the
        // radius tables' max-radius-1 normalization already covers, tokens
        // …determinate.scale).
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
        // androidx draw: rotate(-progressValue * 180) — counterclockwise.
        cx.rotate((determinateRotationDegrees(p) * Math.PI) / 180)
        cx.beginPath()
        // The Circle → SoftBurst radius lerp AT progress — androidx's
        // activeMorphIndex/adjustedProgress math collapses to the identity
        // over its ONE determinate morph (no wrap), with progress = 1
        // landing exactly ON SoftBurst (the source pins the mod-1
        // snap-to-zero case to 1.0; morphPolygonPoints extrapolates only
        // outside 0..1, already clamped).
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
        // Fill + the same 0.01 residual polish stroke as the loop.
        cx.fill()
        cx.stroke()
        cx.restore()
      }}
    />
  )
}

/**
 * The public MD3 Expressive loading indicator: the indeterminate
 * shape-morph loop by default; passing `progress` renders the androidx
 * determinate overload instead (header "Determinate mode"). The mode
 * branch is a JSX expression over the live prop — a progress ↔ undefined
 * flip unmounts one impl and mounts the other (the loops die via
 * cleanup, like every looping indicator).
 */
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
 * The contained MD3 loading indicator: the same morph (the indeterminate
 * loop, or the progress-frozen Circle → SoftBurst when `progress` is
 * given — the mode split rides the inner LoadingIndicator) on a filled
 * circle container (the hub's Contained configuration — 48dp, corner
 * full, primary-container fill, the indicator swapping to
 * on-primary-container).
 *
 * The container is a BACKGROUND, not a smaller stage: the inner canvas
 * takes the full footprint and its draw shrinks to the 38/48 ratio
 * (androidx renders the same Impl in both variants). No track ring is drawn:
 * the hub set defines no track token and androidx draws none. Role+label —
 * and the determinate VALUE
 * (androidx's ProgressBarRangeInfo rides the Box) — ride THIS view; the
 * inner canvas is hidden from the accessibility tree (one announced
 * node).
 */
export function ContainedLoadingIndicator(props: ContainedLoadingIndicatorProps) {
  /**
   * The indicator's own component tokens (md.comp.loading-indicator.*) —
   * the contained rows are `contained.container` / `contained.activeIndicator`.
   */
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  const md = useMaterialTheme()
  // Reactive: as in LoadingIndicator above.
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
        // corner full → half the side (an exact number keeps CSS
        // transitions interpolating if a caller ever animates the size).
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
