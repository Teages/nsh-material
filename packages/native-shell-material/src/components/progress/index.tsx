/**
 * MD3 progress indicators: linear and circular, flat and wavy, determinate and indeterminate.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 *
 * Display-only, no press machinery: every form is `role="progressbar"` with accessibilityValue 0..100
 * when determinate and accessibilityState `busy` when indeterminate (the platform's
 * "indeterminate range" semantic).
 *
 * NOTE: the hard circular size clamp is [12, 400] so escape-hatch uses keep working (Button's 18dp
 * in-button spinner); the hub's 24..240 range is placement guidance.
 */

import type { AnimatedNode } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { ProgressTokenContract } from './tokens'
import { Canvas } from 'nsh'

import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import {
  amplitudeEnvelope,
  collapseAfter,
  indeterminateCycle,
  linePositionNode,
  segmentEndBefore,
  segmentStartAfter,
  segmentWidth,
  sinNode,
  sinTurns,
  wavePhase,
} from './animated'
import { circularArcGeometry, clamp01, linearSegments, TWO_PI, wavyLinearGeometry, wavyRingGeometry } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

export { circularArcGeometry, clamp01, linearSegments, wavyLinearGeometry, wavyRingGeometry } from './geometry'

export type { CircularArc, LinearSegments, WavyLinearGeometry, WavyRingGeometry } from './geometry'
export * from './tokens'

/** The official indeterminate linear choreography (androidx ProgressIndicator.kt): two lines over a 1750ms cycle. */
const LINEAR_INDETERMINATE = {
  cycle: 1750,
  lines: [
    {
      headDelay: 0,
      headDuration: 1000,
      tailDelay: 250,
      tailDuration: 1000,
    },
    {
      headDelay: 650,
      headDuration: 850,
      tailDelay: 900,
      tailDuration: 850,
    },
  ],
} as const

export type ProgressShape = 'flat' | 'wavy'

export interface LinearProgressProps {
  /** Progress from 0 to 1 (NaN/±Infinity report 0); leave out for the indeterminate animation. */
  value?: number
  /** Bar height in points (default 4, or the 10dp wavy row for `shape="wavy"`). */
  height?: number
  /** Active-indicator shape: flat (default) or wavy. */
  shape?: ProgressShape
  /** The 4dp stop dot at the track's end (determinate only, default true; required below 3:1 track contrast). */
  stopIndicator?: boolean
  /**
   * Active color (default: the active-indicator role). Embedded in another component, pass the same
   * color as its label/icon (accessibility.md).
   */
  color?: string
  /** Track color; `null` removes the track for embedded use (accessibility.md: "The track should be removed"). */
  trackColor?: string | null
  testID?: string
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface CircularProgressProps {
  /** Progress from 0 to 1 (NaN/±Infinity report 0); leave out for the indeterminate animation. */
  value?: number
  /** Rendered square edge in points (default 40, or the 48dp wavy row for `shape="wavy"`). */
  size?: number
  /** Stroke thickness in points (default 4). */
  strokeWidth?: number
  /** Arc color; defaults to the theme-reactive active-indicator role. */
  color?: string
  /** Track color; the indeterminate ring draws no track unless this is passed (androidx default transparent). */
  trackColor?: string
  /** Active-indicator shape: flat (default) or wavy. */
  shape?: ProgressShape
  testID?: string
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface WavyLinearProgressProps {
  /** Progress from 0 to 1; leave out for the indeterminate two-line wavy loop. */
  value?: number
  /** Full drawn height in points (default the 10dp row); finite values < 4 clamp to 4. */
  height?: number
  /** Wave color; defaults to the theme-reactive active-indicator role. */
  color?: string
  /** Track color; defaults to the theme-reactive track role. */
  trackColor?: string
  /** Wave height around the centerline in points (default 3, clamped to [0.5, height/2 − 1]). */
  amplitude?: number
  /** Crest-to-crest distance in points (default 40 determinate / 20 indeterminate, clamped to [8, 400]). */
  wavelength?: number
  /** The 4dp stop dot at the track's end (determinate only, default true). */
  stopIndicator?: boolean
  testID?: string
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface CircularWavyProgressProps {
  /** Outer diameter in points (default the 48dp row, clamped to [12, 400]). */
  size?: number
  /** Wave color; defaults to the theme-reactive active-indicator role. */
  color?: string
  /** Track color; the indeterminate loop draws no track unless this is passed (androidx default transparent). */
  trackColor?: string
  /** Radial wave depth in points (default 1.6, clamped to [0.5, size/4 − strokeWidth/4]). */
  amplitude?: number
  /** Wave count around the ring, clamped 3..24; derived from `wavelength` when absent. */
  waves?: number
  /** Crest-to-crest distance in points (default 15); derives the wave count when `waves` is absent. */
  wavelength?: number
  /** Stroke thickness in points (default 4, clamped to [1, size/4]). */
  strokeWidth?: number
  /** Default true: the looping wavy ring. `false` renders `value` as a determinate wavy arc. */
  indeterminate?: boolean
  /** Determinate progress 0..1; used when `indeterminate` is false. */
  value?: number
  testID?: string
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** The linear progress bar: the 4dp flat form, or the Expressive wavy form via `shape="wavy"`. */
export function LinearProgress(props: LinearProgressProps) {
  const wavy = props.shape === 'wavy'
  const height = props.height
  const stop = props.stopIndicator ?? true
  return (
    <>
      {props.value === undefined
        ? (
            wavy
              ? (
                  <IndeterminateWavyLinear
                    height={height}
                    color={props.color}
                    trackColor={props.trackColor}
                    testID={props.testID}
                    accessibilityLabel={props.accessibilityLabel}
                    class={props.class}
                    style={props.style}
                  />
                )
              : (
                  <IndeterminateLinear
                    height={height}
                    color={props.color}
                    trackColor={props.trackColor}
                    testID={props.testID}
                    accessibilityLabel={props.accessibilityLabel}
                    class={props.class}
                    style={props.style}
                  />
                )
          )
        : wavy
          ? (
              <DeterminateWavyLinear
                value={props.value}
                height={height}
                color={props.color}
                trackColor={props.trackColor}
                stop={stop}
                testID={props.testID}
                accessibilityLabel={props.accessibilityLabel}
                class={props.class}
                style={props.style}
              />
            )
          : (
              <DeterminateLinear
                value={props.value}
                height={height}
                color={props.color}
                trackColor={props.trackColor}
                stop={stop}
                testID={props.testID}
                accessibilityLabel={props.accessibilityLabel}
                class={props.class}
                style={props.style}
              />
            )}
    </>
  )
}

/** The circular progress ring: the 40dp flat form, or the Expressive wavy ring via `shape="wavy"`. */
export function CircularProgress(props: CircularProgressProps) {
  const wavy = props.shape === 'wavy'
  const size = props.size
  const strokeWidth = props.strokeWidth
  return (
    <>
      {props.value === undefined
        ? (
            wavy
              ? (
                  <IndeterminateWavyRing
                    size={size}
                    strokeWidth={strokeWidth}
                    color={props.color}
                    trackColor={props.trackColor}
                    testID={props.testID}
                    accessibilityLabel={props.accessibilityLabel}
                    class={props.class}
                    style={props.style}
                  />
                )
              : (
                  <IndeterminateRing
                    size={size}
                    strokeWidth={strokeWidth}
                    color={props.color}
                    trackColor={props.trackColor}
                    testID={props.testID}
                    accessibilityLabel={props.accessibilityLabel}
                    class={props.class}
                    style={props.style}
                  />
                )
          )
        : wavy
          ? (
              <DeterminateWavyRing
                value={props.value}
                size={size}
                strokeWidth={strokeWidth}
                color={props.color}
                trackColor={props.trackColor}
                testID={props.testID}
                accessibilityLabel={props.accessibilityLabel}
                class={props.class}
                style={props.style}
              />
            )
          : (
              <DeterminateRing
                value={props.value}
                size={size}
                strokeWidth={strokeWidth}
                color={props.color}
                trackColor={props.trackColor}
                testID={props.testID}
                accessibilityLabel={props.accessibilityLabel}
                class={props.class}
                style={props.style}
              />
            )}
    </>
  )
}

/** The Expressive wavy linear bar: indeterminate by default, determinate when `value` is given. */
export function WavyLinearProgress(props: WavyLinearProgressProps) {
  const height = props.height
  const stop = props.stopIndicator ?? true
  return (
    <>
      {props.value !== undefined
        ? (
            <DeterminateWavyLinear
              value={props.value}
              height={height}
              amplitude={props.amplitude}
              wavelength={props.wavelength}
              color={props.color}
              trackColor={props.trackColor}
              stop={stop}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              class={props.class}
              style={props.style}
            />
          )
        : (
            <IndeterminateWavyLinear
              height={height}
              amplitude={props.amplitude}
              wavelength={props.wavelength}
              color={props.color}
              trackColor={props.trackColor}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              class={props.class}
              style={props.style}
            />
          )}
    </>
  )
}

/** The Expressive wavy ring: looping by default, determinate when `indeterminate` is false. */
export function CircularWavyProgress(props: CircularWavyProgressProps) {
  return (
    <>
      {props.indeterminate === false
        ? (
            <DeterminateWavyRing
              value={props.value ?? 0}
              size={props.size}
              strokeWidth={props.strokeWidth}
              amplitude={props.amplitude}
              waves={props.waves}
              wavelength={props.wavelength}
              color={props.color}
              trackColor={props.trackColor}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              class={props.class}
              style={props.style}
            />
          )
        : (
            <IndeterminateWavyRing
              size={props.size}
              strokeWidth={props.strokeWidth}
              amplitude={props.amplitude}
              waves={props.waves}
              wavelength={props.wavelength}
              color={props.color}
              trackColor={props.trackColor}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              class={props.class}
              style={props.style}
            />
          )}
    </>
  )
}

interface ImplProps {
  color?: string
  trackColor?: string | null
  testID?: string
  accessibilityLabel?: string
  class?: string
  style?: any
}

function drawColors(
  props: ImplProps,
  tokens: ComponentTokenTree<ProgressTokenContract>,
): { ink: AnimatedColor, track: AnimatedColor, trackVisible: boolean, stop: AnimatedColor } {
  return {
    ink: props.color ?? tokens.activeIndicator.color(),
    track: props.trackColor ?? tokens.track.color(),
    trackVisible: props.trackColor !== null,
    stop: tokens.stopIndicator.color(),
  }
}

/** A shape row → the canvas cap: `none` draws butt, every other corner the round cap. */
function capForShape(shape: string): 'round' | 'butt' {
  return shape === 'none'
    ? 'butt'
    : 'round'
}

/** The stop dot: `full` draws a circle, a `none` override the square marker (no current token uses it). */
function fillStopMarker(
  cx: any,
  x: number,
  y: number,
  radius: number,
  shape: string,
): void {
  cx.beginPath()
  if (shape === 'full') {
    cx.arc(x, y, radius, 0, TWO_PI)
  }
  else {
    cx.rect(x - radius, y - radius, radius * 2, radius * 2)
  }
  cx.fill()
}

function DeterminateLinear(
  props: ImplProps & { value: number, height?: number, stop: boolean },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const height = () => props.height ?? tokens.linear.height()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`w-full ${props.class ?? ''}`}
      style={{
        height: height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens)
        const h = height()
        const mid = h / 2
        const activeStroke = props.height ?? tokens.linear.activeIndicator.thickness()
        const trackStroke = props.height ?? tokens.linear.track.thickness()
        const seg = linearSegments(
          width,
          props.value,
          activeStroke,
          props.stop,
          {
            gap: tokens.linear.trackActiveIndicatorSpace(),
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        )
        cx.lineCap = capForShape(tokens.track.shape())
        if (colors.trackVisible && seg.frac < 1 && seg.trackStart < seg.barEnd - 0.5) {
          cx.lineWidth = trackStroke
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(seg.trackStart, mid)
          cx.lineTo(seg.barEnd, mid)
          cx.stroke()
        }
        if (props.stop && seg.frac < 1) {
          cx.fillStyle = colors.stop
          fillStopMarker(cx, seg.stopCenterX, mid, seg.stopRadius, tokens.stopIndicator.shape())
        }
        if (seg.frac > 0) {
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.lineWidth = activeStroke
          cx.strokeStyle = colors.ink
          cx.beginPath()
          cx.moveTo(seg.activeStart, mid)
          cx.lineTo(seg.activeEnd, mid)
          cx.stroke()
        }
      }}
    />
  )
}

/** The official indeterminate linear: two EmphasizedAccelerate lines over the 1750ms cycle, the track split around them. */
function IndeterminateLinear(props: ImplProps & { height?: number }) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const motion = LINEAR_INDETERMINATE
  const l1 = motion.lines[0]
  const l2 = motion.lines[1]
  const head1 = linePositionNode({ delay: l1.headDelay, duration: l1.headDuration }, motion.cycle, md)
  const tail1 = linePositionNode({ delay: l1.tailDelay, duration: l1.tailDuration }, motion.cycle, md)
  const head2 = linePositionNode({ delay: l2.headDelay, duration: l2.headDuration }, motion.cycle, md)
  const tail2 = linePositionNode({ delay: l2.tailDelay, duration: l2.tailDuration }, motion.cycle, md)
  const height = () => props.height ?? tokens.linear.height()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
      class={`w-full ${props.class ?? ''}`}
      style={{
        height: height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens)
        const h = height()
        const mid = h / 2
        const activeStroke = tokens.linear.activeIndicator.thickness()
        const trackStroke = tokens.linear.track.thickness()
        const gap = tokens.linear.trackActiveIndicatorSpace()
        const gapFraction = linearSegments(
          width,
          0,
          activeStroke,
          false,
          {
            gap,
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        ).gapFraction
        const span = width - activeStroke // barEnd − barStart (round caps inset)
        const at = (f: AnimatedNode) => f.mul(span).add(activeStroke / 2)
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = collapseAfter(head1, gapFraction, activeStroke).div(activeStroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(at(segmentStartAfter(head1, gapFraction)), mid)
          cx.lineTo(width - activeStroke / 2, mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineWidth = activeStroke
        cx.strokeStyle = colors.ink
        cx.beginPath()
        cx.moveTo(at(tail1), mid)
        cx.lineTo(at(head1), mid)
        cx.stroke()
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = segmentWidth(tail1, head2, gapFraction, activeStroke).div(activeStroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(at(segmentStartAfter(head2, gapFraction)), mid)
          cx.lineTo(at(segmentEndBefore(tail1, gapFraction)), mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineWidth = activeStroke
        cx.strokeStyle = colors.ink
        cx.beginPath()
        cx.moveTo(at(tail2), mid)
        cx.lineTo(at(head2), mid)
        cx.stroke()
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = segmentWidth(tail2, null, gapFraction, activeStroke).div(activeStroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(activeStroke / 2, mid)
          cx.lineTo(at(segmentEndBefore(tail2, gapFraction)), mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
      }}
    />
  )
}

function DeterminateRing(
  props: ImplProps & { value: number, size?: number, strokeWidth?: number },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const size = () => props.size ?? tokens.circular.size()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{
        width: size(),
        height: size(),
        ...props.style,
      }}
      draw={(cx) => {
        const colors = drawColors(props, tokens)
        const s = size()
        const activeStroke = props.strokeWidth ?? tokens.circular.activeIndicator.thickness()
        const trackStroke = tokens.circular.track.thickness()
        const arc = circularArcGeometry(
          s,
          props.value,
          activeStroke,
          tokens.circular.trackActiveIndicatorSpace(),
        )
        const c = arc.center
        const rad = Math.PI / 180
        if (arc.trackSweepDeg > 0.5) {
          cx.lineWidth = trackStroke
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.arc(c, c, arc.radius, arc.trackStartDeg * rad, (arc.trackStartDeg + arc.trackSweepDeg) * rad)
          cx.stroke()
        }
        if (arc.sweepDeg > 0) {
          cx.lineWidth = activeStroke
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.strokeStyle = colors.ink
          cx.beginPath()
          cx.arc(c, c, arc.radius, arc.startDeg * rad, (arc.startDeg + arc.sweepDeg) * rad)
          cx.stroke()
        }
      }}
    />
  )
}

/** The official indeterminate ring: the 6s cycle's rotation and sweep, no track unless `trackColor` is passed. */
function IndeterminateRing(props: ImplProps & { size?: number, strokeWidth?: number }) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const { rotationDeg, progress } = indeterminateCycle(md)
  const size = () => props.size ?? tokens.circular.size()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{
        width: size(),
        height: size(),
        ...props.style,
      }}
      draw={(cx) => {
        const colors = drawColors(props, tokens)
        const s = size()
        const activeStroke = props.strokeWidth ?? tokens.circular.activeIndicator.thickness()
        const trackStroke = tokens.circular.track.thickness()
        const c = s / 2
        const r = Math.max(0, c - activeStroke / 2)
        // 12 o'clock; androidx rotates the whole canvas, composed into the start angle here.
        const startRad = rotationDeg.add(270).mul(Math.PI / 180)
        const sweepRad = progress.mul(TWO_PI)
        if (props.trackColor !== undefined) {
          // The normally transparent track: the determinate form's gap sweep, min(sweep, gap) as a node.
          const gapRad
            = ((tokens.circular.trackActiveIndicatorSpace() + activeStroke) / (Math.PI * s)) * TWO_PI
          const gapApplied = progress.interpolate({
            inputRange: [0, gapRad / TWO_PI, 1],
            outputRange: [0, gapRad, gapRad],
          })
          const trackStart = startRad.add(sweepRad).add(gapApplied)
          cx.lineWidth = trackStroke
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.arc(c, c, r, trackStart, trackStart.add(TWO_PI).sub(sweepRad).sub(gapApplied.mul(2)))
          cx.stroke()
        }
        cx.lineWidth = activeStroke
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.strokeStyle = colors.ink
        cx.beginPath()
        cx.arc(c, c, r, startRad, startRad.add(sweepRad))
        cx.stroke()
      }}
    />
  )
}

function DeterminateWavyLinear(
  props: ImplProps & {
    value: number
    height?: number
    stop: boolean
    amplitude?: number
    wavelength?: number
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const phase = wavePhase()
  const env = amplitudeEnvelope(() => props.value, md)
  const height = () => props.height ?? tokens.linear.withWave.height()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`w-full ${props.class ?? ''}`}
      style={{
        height: height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens)
        const base = wavyLinearGeometry(
          height(),
          props.amplitude ?? tokens.linear.activeIndicator.wave.amplitude(),
          props.wavelength ?? tokens.linear.activeIndicator.wave.wavelength(),
          true,
        )
        const g = {
          ...base,
          stroke: Math.max(
            2,
            Math.min(tokens.linear.activeIndicator.thickness(), base.height - 2 * base.amplitude),
          ),
        }
        const trackStroke = Math.max(
          2,
          Math.min(tokens.linear.track.thickness(), base.height - 2 * base.amplitude),
        )
        const mid = g.height / 2
        const seg = linearSegments(
          width,
          props.value,
          g.stroke,
          props.stop,
          {
            gap: tokens.linear.trackActiveIndicatorSpace(),
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        )
        const k = TWO_PI / g.wavelength
        cx.lineJoin = 'round'
        if (colors.trackVisible && seg.frac < 1 && seg.trackStart < seg.barEnd - 0.5) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(seg.trackStart, mid)
          cx.lineTo(seg.barEnd, mid)
          cx.stroke()
        }
        if (props.stop && seg.frac < 1) {
          cx.fillStyle = colors.stop
          fillStopMarker(cx, seg.stopCenterX, mid, seg.stopRadius, tokens.stopIndicator.shape())
        }
        if (seg.frac > 0) {
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.lineWidth = g.stroke
          cx.strokeStyle = colors.ink
          cx.beginPath()
          const steps = Math.max(8, Math.ceil((seg.activeEnd - seg.activeStart) / 2))
          const amp = env.mul(g.amplitude)
          for (let i = 0; i <= steps; i++) {
            const x = seg.activeStart + ((seg.activeEnd - seg.activeStart) * i) / steps
            const y = sinNode(phase.mul(-TWO_PI).add(k * x)).mul(amp).add(mid)
            if (i === 0) {
              cx.moveTo(x, y)
            }
            else {
              cx.lineTo(x, y)
            }
          }
          cx.stroke()
        }
      }}
    />
  )
}

/** The indeterminate wavy linear: the flat form's two-line choreography, each line a wave anchored to absolute x. */
function IndeterminateWavyLinear(
  props: ImplProps & { height?: number, amplitude?: number, wavelength?: number },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const motion = LINEAR_INDETERMINATE
  const l1 = motion.lines[0]
  const l2 = motion.lines[1]
  const head1 = linePositionNode({ delay: l1.headDelay, duration: l1.headDuration }, motion.cycle, md)
  const tail1 = linePositionNode({ delay: l1.tailDelay, duration: l1.tailDuration }, motion.cycle, md)
  const head2 = linePositionNode({ delay: l2.headDelay, duration: l2.headDuration }, motion.cycle, md)
  const tail2 = linePositionNode({ delay: l2.tailDelay, duration: l2.tailDuration }, motion.cycle, md)
  const phase = wavePhase()
  const height = () => props.height ?? tokens.linear.withWave.height()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
      class={`w-full ${props.class ?? ''}`}
      style={{
        height: height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens)
        const base = wavyLinearGeometry(
          height(),
          props.amplitude ?? tokens.linear.activeIndicator.wave.amplitude(),
          props.wavelength ?? tokens.linear.indeterminate.activeIndicator.wave.wavelength(),
          false,
        )
        const g = {
          ...base,
          stroke: Math.max(
            2,
            Math.min(tokens.linear.activeIndicator.thickness(), base.height - 2 * base.amplitude),
          ),
        }
        const trackStroke = Math.max(
          2,
          Math.min(tokens.linear.track.thickness(), base.height - 2 * base.amplitude),
        )
        const mid = g.height / 2
        const gapFraction = linearSegments(
          width,
          0,
          g.stroke,
          false,
          {
            gap: tokens.linear.trackActiveIndicatorSpace(),
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        ).gapFraction
        const span = width - g.stroke // barEnd − barStart
        const barStart = g.stroke / 2
        const k = TWO_PI / g.wavelength
        cx.lineJoin = 'round'
        const trackSeg = (from: AnimatedNode, to: AnimatedNode | number, gateNode: AnimatedNode) => {
          if (!colors.trackVisible)
            return
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = gateNode.div(g.stroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(atX(from, barStart, span), mid)
          if (typeof to === 'number') {
            cx.lineTo(barStart + span * to, mid)
          }
          else {
            cx.lineTo(atX(to, barStart, span), mid)
          }
          cx.stroke()
          cx.globalAlpha = 1
        }
        trackSeg(segmentStartAfter(head1, gapFraction), 1, collapseAfter(head1, gapFraction, g.stroke))
        const waveLine = (tail: AnimatedNode, head: AnimatedNode) => {
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.lineWidth = g.stroke
          cx.strokeStyle = colors.ink
          cx.beginPath()
          const steps = 24
          for (let i = 0; i <= steps; i++) {
            const f = i / steps
            const x = tail
              .mul(span * (1 - f))
              .add(head.mul(span * f))
              .add(barStart)
            const y = sinNode(x.mul(k).sub(phase.mul(TWO_PI))).mul(g.amplitude).add(mid)
            if (i === 0) {
              cx.moveTo(x, y)
            }
            else {
              cx.lineTo(x, y)
            }
          }
          cx.stroke()
        }
        waveLine(tail1, head1)
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = segmentWidth(tail1, head2, gapFraction, g.stroke).div(g.stroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(atX(segmentStartAfter(head2, gapFraction), barStart, span), mid)
          cx.lineTo(atX(segmentEndBefore(tail1, gapFraction), barStart, span), mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
        waveLine(tail2, head2)
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = segmentWidth(tail2, null, gapFraction, g.stroke).div(g.stroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(barStart, mid)
          cx.lineTo(atX(segmentEndBefore(tail2, gapFraction), barStart, span), mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
      }}
    />
  )
}

/** A track-segment fraction → x (shared by the indeterminate forms). */
function atX(f: AnimatedNode, barStart: number, span: number): AnimatedNode {
  return f.mul(span).add(barStart)
}

/** Samples per wave around the ring: 8 keeps the polyline smooth at any wave count. */
const RING_SAMPLES_PER_WAVE = 8

/** The wavy arc's sample grid: 8 single-sample sub-paths per wave, the moving boundary fading over ~2.5 samples. */
export function wavyArcTopology(waves: number): {
  samples: number
  samplesPerWave: number
  fadeTurns: number
} {
  const samples = Math.max(1, Math.round(waves)) * RING_SAMPLES_PER_WAVE
  return { samples, samplesPerWave: RING_SAMPLES_PER_WAVE, fadeTurns: 2.5 / samples }
}

/**
 * The per-sample visibility gate: 0 beyond the arc end, 1 one fade in, linear between.
 *
 * TODO(nsh): the gate rides `globalAlpha` because the web canvas IGNORES a `lineWidth = 0` assignment
 * and leaves a hairline — remove when the setter honours 0.
 */
export function wavyArcGate(progress: number, dTurns: number, fadeTurns: number): number {
  return Math.min(1, Math.max(0, (progress - dTurns) / fadeTurns))
}

/**
 * The indeterminate wavy ring: androidx's rotating wavy arc on the flat ring's 6s cycle, zero JS per frame.
 *
 * NOTE: the arc ends fade through the ~2.5-sample alpha gate instead of crisp round caps, and
 * single-sample sub-paths meet in overlapping round caps (no joins, sub-pixel bumps).
 */
function IndeterminateWavyRing(
  props: ImplProps & {
    size?: number
    strokeWidth?: number
    amplitude?: number
    waves?: number
    wavelength?: number
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const cycle = indeterminateCycle(md)
  const phase = wavePhase()
  const geo = () =>
    wavyRingGeometry(
      props.size ?? tokens.circular.withWave.size(),
      props.strokeWidth ?? tokens.circular.activeIndicator.thickness(),
      props.amplitude ?? tokens.circular.activeIndicator.wave.amplitude(),
      props.waves,
      props.wavelength ?? tokens.circular.activeIndicator.wave.wavelength(),
    )
  const trackStroke = () => tokens.circular.track.thickness()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens)
        const { strokeWidth, amplitude, waves, radius: r } = geo()
        const c = width / 2
        const { samples, fadeTurns } = wavyArcTopology(waves)
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineJoin = 'round'
        // 12 o'clock (0.75 turns) + the composed rotation, negated once so every sample resolves (θ_i − rot) mod 1.
        const negRotTurns = cycle.rotationDeg.div(360).add(0.75).mul(-1)
        if (props.trackColor !== undefined) {
          // The normally transparent FLAT track, with the determinate form's gap sweep.
          const size = geo().size
          const rotRad = negRotTurns.mul(-TWO_PI)
          const sweepRad = cycle.progress.mul(TWO_PI)
          const gapRad
            = ((tokens.circular.trackActiveIndicatorSpace() + strokeWidth) / (Math.PI * size)) * TWO_PI
          const gapApplied = cycle.progress.interpolate({
            inputRange: [0, gapRad / TWO_PI, 1],
            outputRange: [0, gapRad, gapRad],
          })
          const trackStart = rotRad.add(sweepRad).add(gapApplied)
          cx.lineWidth = trackStroke()
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.arc(c, c, r, trackStart, trackStart.add(TWO_PI).sub(sweepRad).sub(gapApplied.mul(2)))
          cx.stroke()
        }
        // One node chain per sample: d_i in turns, the wave radius off the arc length, the vertex, the alpha gate.
        const xs: AnimatedNode[] = []
        const ys: AnimatedNode[] = []
        const alphas: AnimatedNode[] = []
        for (let i = 0; i < samples; i++) {
          const theta = (TWO_PI * i) / samples
          const d = negRotTurns.add(i / samples).mod(1)
          const radial = sinTurns(d.mul(waves).sub(phase))
            .mul(amplitude)
            .add(r)
          xs.push(radial.mul(Math.cos(theta)).add(c))
          ys.push(radial.mul(Math.sin(theta)).add(c))
          alphas.push(
            cycle.progress
              .sub(d)
              .div(fadeTurns)
              .interpolate({
                inputRange: [0, 1],
                outputRange: [0, 1],
              }),
          )
        }
        // Single-sample sub-paths: adjacent round caps overlap into a continuous stroke where their alphas agree.
        cx.lineWidth = strokeWidth
        cx.strokeStyle = colors.ink
        for (let i = 0; i < samples; i++) {
          const j = (i + 1) % samples
          cx.globalAlpha = alphas[i]
          cx.beginPath()
          cx.moveTo(xs[i], ys[i])
          cx.lineTo(xs[j], ys[j])
          cx.stroke()
        }
        cx.globalAlpha = 1
      }}
    />
  )
}

/** The determinate wavy arc: `value` of the ring, the amplitude envelope and the gap-split track. */
function DeterminateWavyRing(
  props: ImplProps & {
    value: number
    size?: number
    strokeWidth?: number
    amplitude?: number
    waves?: number
    wavelength?: number
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const phase = wavePhase()
  const env = amplitudeEnvelope(() => props.value, md)
  const geo = () =>
    wavyRingGeometry(
      props.size ?? tokens.circular.withWave.size(),
      props.strokeWidth ?? tokens.circular.activeIndicator.thickness(),
      props.amplitude ?? tokens.circular.activeIndicator.wave.amplitude(),
      props.waves,
      props.wavelength ?? tokens.circular.activeIndicator.wave.wavelength(),
    )
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx) => {
        const colors = drawColors(props, tokens)
        const { strokeWidth, amplitude, waves, radius: r } = geo()
        const size = geo().size
        const frac = clamp01(props.value)
        const c = size / 2
        cx.lineWidth = strokeWidth
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineJoin = 'round'
        const arc = circularArcGeometry(
          size,
          props.value,
          strokeWidth,
          tokens.circular.trackActiveIndicatorSpace(),
        )
        const rad = Math.PI / 180
        if (arc.trackSweepDeg > 0.5) {
          cx.lineWidth = tokens.circular.track.thickness()
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.arc(c, c, r, arc.trackStartDeg * rad, (arc.trackStartDeg + arc.trackSweepDeg) * rad)
          cx.stroke()
        }
        if (frac > 0) {
          const sweep = frac * TWO_PI
          const steps = Math.max(8, waves * RING_SAMPLES_PER_WAVE)
          const amp = env.mul(amplitude)
          const k = waves / r
          cx.strokeStyle = colors.ink
          cx.beginPath()
          for (let i = 0; i <= steps; i++) {
            const f = i / steps
            const theta = -Math.PI / 2 + sweep * f
            const arcLen = sweep * r * f
            const radial = sinNode(phase.mul(-TWO_PI).add(k * arcLen)).mul(amp).add(r)
            const x = radial.mul(Math.cos(theta)).add(c)
            const y = radial.mul(Math.sin(theta)).add(c)
            if (i === 0) {
              cx.moveTo(x, y)
            }
            else {
              cx.lineTo(x, y)
            }
          }
          cx.stroke()
        }
      }}
    />
  )
}
