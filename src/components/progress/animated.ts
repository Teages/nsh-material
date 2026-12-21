/**
 * Progress's animated primitives: the indeterminate cycle, the sine-table angle nodes and the wavy amplitude envelope.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/CircularWavyProgressModifiers.kt
 */

import type { AnimatedNode, AnimatedValue, KeyframeValue } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { cleanup, createAnimatedValue, effect } from 'nsh'

import { easingFrom } from '../../foundation/token/read'
import { clamp01, TWO_PI } from './geometry'

/** The official 6s indeterminate ring cycle (androidx ProgressIndicator.kt). */
const CIRCULAR_INDETERMINATE = {
  cycle: 6000,
  globalRotationDegrees: 1080,
  additionalRotation: [90, 180, 270, 360],
  additionalRotationStepMs: 300,
  additionalRotationHoldMs: 1500,
  progressMin: 0.1,
  progressMax: 0.87,
} as const

/** androidx `indicatorAmplitude` bounds and its DurationLong2 (500ms) tween. */
const WAVY_ENVELOPE = {
  flatBelow: 0.1,
  flatAbove: 0.95,
  durationMs: 500,
} as const

/** The official indeterminate linear choreography (androidx ProgressIndicator.kt): two lines over a 1750ms cycle. */
export const LINEAR_INDETERMINATE = {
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

/** Samples per sine turn: linear interpolation stays under ~0.5% of the amplitude from 32 up. */
const PHASE_STEPS = 64
const PHASE_INPUT: number[] = Array.from({ length: PHASE_STEPS + 1 }, (_, i) => i / PHASE_STEPS)
const PHASE_SIN = PHASE_INPUT.map(s => Math.sin(TWO_PI * s))

/** sin(2π·turns) as a static node chain: `mod` + table interpolation, zero JS per frame. */
export function sinTurns(turns: AnimatedNode): AnimatedNode {
  return turns.mod(1).interpolate({ inputRange: PHASE_INPUT, outputRange: PHASE_SIN })
}

/** sin(radians) via sinTurns: any angle, zero JS per frame. */
export function sinNode(angleRad: AnimatedNode): AnimatedNode {
  return sinTurns(angleRad.div(TWO_PI))
}

/** The wave phase, 0→1 per second — androidx's `waveSpeed` default (one wavelength per second). */
export function wavePhase(): AnimatedNode {
  const phase = createAnimatedValue(0)
  void phase.keyframes([
    { offset: 0, value: 0 },
    { offset: 1, value: 1 },
  ], {
    duration: 1000,
    easing: 'linear',
    iterations: 'infinite',
  })
  cleanup(() => void phase.stop())
  return phase
}

/** The keyframes of one androidx indeterminate line position (head or tail) over one cycle. */
function linePositionFrames(
  line: { delay: number, duration: number },
  cycle: number,
  md: BaseTheme,
): KeyframeValue[] {
  const rampEnd = (line.delay + line.duration) / cycle
  const frames: KeyframeValue[] = []
  if (line.delay > 0) {
    frames.push({ offset: 0, value: 0 })
    frames.push({
      offset: line.delay / cycle,
      value: 0,
      easing: easingFrom(md, 'emphasized.accelerate'),
    })
  }
  else {
    frames.push({
      offset: 0,
      value: 0,
      easing: easingFrom(md, 'emphasized.accelerate'),
    })
  }
  frames.push({ offset: rampEnd, value: 1 })
  if (rampEnd < 1) {
    frames.push({ offset: 1, value: 1 })
  }
  return frames
}

/** Restarts an existing line value at the beginning of its infinite 1750ms cycle. */
export function playLinePosition(
  value: AnimatedValue,
  line: { delay: number, duration: number },
  cycle: number,
  md: BaseTheme,
): Promise<{ finished: boolean }> {
  value.set(0)
  return value.keyframes(linePositionFrames(line, cycle, md), {
    duration: cycle,
    iterations: 'infinite',
  })
}

/**
 * One androidx indeterminate line position (head or tail): hold 0 until `delay`, ramp 0→1 over `duration`
 * with EmphasizedAccelerate, then hold 1 — one infinite keyframes loop per cycle.
 */
export function linePositionNode(
  line: { delay: number, duration: number },
  cycle: number,
  md: BaseTheme,
): AnimatedNode {
  const v = createAnimatedValue(0)
  void playLinePosition(v, line, cycle, md)
  cleanup(() => void v.stop())
  return v
}

/** androidx's `head > 0 ? head + gap : 0` segment start as a piecewise node. */
export function segmentStartAfter(head: AnimatedNode, gapFraction: number): AnimatedNode {
  const g = gapFraction
  return head.interpolate({
    inputRange: [
      0,
      g,
      1 - g,
      Math.min(1, 1 - g + 0.002),
      1,
    ],
    outputRange: [0, 2 * g, 1, 1, 1],
  })
}

/** androidx's `tail < 1 ? tail − gap : 1` segment end as a piecewise node. */
export function segmentEndBefore(tail: AnimatedNode, gapFraction: number): AnimatedNode {
  const g = gapFraction
  return tail.interpolate({
    inputRange: [0, g, 0.5, 1],
    outputRange: [0, 0, 0.5 - g, 1 - g],
  })
}

/** androidx's `firstLineHead < 1 − gap` gate for track segment 1: full stroke width, then gone. */
export function collapseAfter(head: AnimatedNode, gapFraction: number, stroke: number): AnimatedNode {
  const g = gapFraction
  return head.interpolate({
    inputRange: [
      0,
      1 - g,
      Math.min(1, 1 - g + 0.002),
      1,
    ],
    outputRange: [stroke, stroke, 0, 0],
  })
}

/**
 * The indeterminate track segments can't branch per frame, so a segment's presence rides a gate node that
 * reaches 0 exactly where androidx skips the draw (before its tail clears the gap, and once the following
 * head inverts the span).
 *
 * TODO(nsh): the gate rides `globalAlpha` because the web canvas IGNORES a `lineWidth = 0` assignment and
 * leaves phantom strokes at the cycle seams (artifacts/linear-hairline/) — remove when it honours 0.
 */
export function segmentWidth(tail: AnimatedNode, head: AnimatedNode | null, gapFraction: number, stroke: number): AnimatedNode {
  const g = gapFraction
  const started = tail.interpolate({
    inputRange: [
      0,
      g,
      Math.min(1, g + 0.002),
      1,
    ],
    outputRange: [0, 0, stroke, stroke],
  })
  if (head === null)
    return started
  // (tail − head) − 2·gap: positive while the span is valid, ≤ −0.2% once inverted.
  const notInverted = tail
    .sub(head)
    .sub(2 * g)
    .interpolate({
      inputRange: [-0.002, 0],
      outputRange: [0, stroke],
    })
  return started.mul(notInverted).div(stroke)
}

/** The shared 6s indeterminate cycle: composed rotation (degrees), arc progress and freeze/restart controls. */
export function indeterminateCycle(md: BaseTheme): {
  rotationDeg: AnimatedNode
  progress: AnimatedNode
  /** Stops all three drivers at their current values so a handoff reads a frozen snapshot. */
  stop: () => void
  /** Restarts the full 6s cycle from its first frame. */
  restart: () => void
} {
  const motion = CIRCULAR_INDETERMINATE
  const global = createAnimatedValue(0)
  const globalFrames = [
    { offset: 0, value: 0 },
    { offset: 1, value: motion.globalRotationDegrees },
  ]
  // Each 90° step ramps over stepMs with EmphasizedDecelerate, then holds until the next.
  const additional = createAnimatedValue(0)
  const additionalFrames: KeyframeValue[] = [
    { offset: 0, value: 0 },
  ]
  motion.additionalRotation.forEach((deg, i) => {
    additionalFrames.push({
      offset: (motion.additionalRotationStepMs + motion.additionalRotationHoldMs * i) / motion.cycle,
      value: deg,
      easing: easingFrom(md, 'emphasized.decelerate'),
    })
    if (i < motion.additionalRotation.length - 1) {
      additionalFrames.push({
        offset: (motion.additionalRotationHoldMs * (i + 1)) / motion.cycle,
        value: deg,
      })
    }
  })
  additionalFrames.push({ offset: 1, value: 360 })
  const progress = createAnimatedValue(motion.progressMin)
  const progressFrames: KeyframeValue[] = [
    { offset: 0, value: motion.progressMin },
    {
      offset: 0.5,
      value: motion.progressMax,
      easing: easingFrom(md, 'standard'),
    },
    { offset: 1, value: motion.progressMin },
  ]
  const start = () => {
    global.set(0)
    void global.keyframes(globalFrames, {
      duration: motion.cycle,
      easing: 'linear',
      iterations: 'infinite',
    })
    additional.set(0)
    void additional.keyframes(additionalFrames, {
      duration: motion.cycle,
      iterations: 'infinite',
    })
    progress.set(motion.progressMin)
    void progress.keyframes(progressFrames, {
      duration: motion.cycle,
      iterations: 'infinite',
    })
  }
  start()
  cleanup(() => {
    void global.stop()
    void additional.stop()
    void progress.stop()
  })
  return {
    rotationDeg: global.add(additional),
    progress,
    stop() {
      void global.stop()
      void additional.stop()
      void progress.stop()
    },
    restart: start,
  }
}

/** The determinate wavy amplitude envelope (androidx `indicatorAmplitude`): 1 inside 0.1..0.95, 0 outside. */
export function amplitudeEnvelope(readValue: () => number, md: BaseTheme): AnimatedNode {
  const flat = WAVY_ENVELOPE
  const targetOf = (value: number) =>
    value <= flat.flatBelow || value >= flat.flatAbove
      ? 0
      : 1
  const initialTarget = targetOf(clamp01(readValue()))
  const env = createAnimatedValue(initialTarget)
  let current = initialTarget
  effect(() => {
    const target = targetOf(clamp01(readValue()))
    if (target !== current) {
      const increase = target > current
      current = target
      void env.timing(target, {
        duration: flat.durationMs,
        easing: increase
          ? easingFrom(md, 'standard')
          : easingFrom(md, 'emphasized.accelerate'),
      })
    }
  })
  cleanup(() => void env.stop())
  return env
}
