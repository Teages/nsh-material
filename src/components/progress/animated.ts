/**
 * Progress's animated primitives (L3): the indeterminate cycle, the
 * sine-table angle nodes and the wavy amplitude envelope.
 *
 * Split out of `./index`; only the renderers consume these.
 */

import type { AnimatedNode, KeyframeValue } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { cleanup, createAnimatedValue, effect } from 'nsh'

import { easingFrom } from '../../foundation/token/read'
import { clamp01, TWO_PI } from './geometry'

/* ═══════════════════════ animated primitives (L3) ═════════════════════ */

/**
 * The official 6s indeterminate ring cycle (androidx ProgressIndicator.kt):
 * 1080° linear, four 90°/300ms decelerate steps with 1500ms holds, and the
 * arc sweeping 0.1→0.87→0.1.
 */
const CIRCULAR_INDETERMINATE = {
  cycle: 6000,
  globalRotationDegrees: 1080,
  additionalRotation: [90, 180, 270, 360],
  additionalRotationStepMs: 300,
  additionalRotationHoldMs: 1500,
  progressMin: 0.1,
  progressMax: 0.87,
} as const

/**
 * androidx indicatorAmplitude: flat outside 0.1..0.95, tweened on
 * DurationLong2 (500ms).
 */
const WAVY_ENVELOPE = {
  flatBelow: 0.1,
  flatAbove: 0.95,
  durationMs: 500,
} as const

/**
 * Samples per sine turn for the interpolated tables (≥32 keeps the
 * linear-interpolation error under ~0.5% of the amplitude).
 */
const PHASE_STEPS = 64
const PHASE_INPUT: number[] = Array.from({ length: PHASE_STEPS + 1 }, (_, i) => i / PHASE_STEPS)
const PHASE_SIN = PHASE_INPUT.map(s => Math.sin(TWO_PI * s))

/**
 * sin(2π·turns) as a static node chain: the fraction of a turn
 * normalizes with mod (never negative for the positive divisor) into
 * 0..1 and reads the interpolated sine table — zero JS per frame.
 */
export function sinTurns(turns: AnimatedNode): AnimatedNode {
  return turns.mod(1).interpolate({ inputRange: PHASE_INPUT, outputRange: PHASE_SIN })
}

/**
 * sin(angle) as a static node chain: the angle (radians) normalizes with
 * mod (never negative for the positive divisor) into 0..1 and reads the
 * interpolated sine table — zero JS per frame, any angle.
 */
export function sinNode(angleRad: AnimatedNode): AnimatedNode {
  return sinTurns(angleRad.div(TWO_PI))
}

/**
 * The wave phase: 0→1 linearly per second — androidx waveSpeed default
 * ("one wave length per second"), so the phase advances exactly 2π per
 * 1000ms. The infinite loop must not outlive the indicator.
 */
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

/**
 * One androidx indeterminate line position (a head or a tail): holds 0
 * until `delay`, ramps 0→1 over `dur` with EmphasizedAccelerate, then
 * holds 1 — one infinite 1750ms keyframes loop per position (nsh keyframes
 * are per-segment eased, offsets = fractions of the cycle).
 */
export function linePositionNode(
  line: { delay: number, duration: number },
  cycle: number,
  md: BaseTheme,
): AnimatedNode {
  const v = createAnimatedValue(0)
  // No duplicate offsets: the hold-at-0 keyframe is skipped when the delay
  // is 0, the hold-at-1 when the ramp ends exactly at the cycle end.
  const rampEnd = (line.delay + line.duration) / cycle
  const frames: KeyframeValue[] = []
  // No duplicate offsets: the hold-at-0 keyframe is skipped when the delay
  // is 0, the hold-at-1 when the ramp ends exactly at the cycle end.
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
  void v.keyframes(frames, { duration: cycle, iterations: 'infinite' })
  cleanup(() => void v.stop())
  return v
}

/**
 * androidx's `head > 0 ? head + gap : 0` segment start as a piecewise
 * node: 0 at head = 0 (no phantom gap at the cycle start), head+gap
 * through the ramp (knots on the y = x+gap line), pinned at 1 once the
 * head reaches 1−gap (the segment then collapses through its width —
 * see segmentWidth).
 */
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

/**
 * androidx's `tail < 1 ? tail − gap : 1` segment end as a piecewise node
 * (knots on the y = x−gap line; the exact-1 instant differs by the gap —
 * an invisible sub-glyph of the cycle seam).
 */
export function segmentEndBefore(tail: AnimatedNode, gapFraction: number): AnimatedNode {
  const g = gapFraction
  return tail.interpolate({
    inputRange: [0, g, 0.5, 1],
    outputRange: [0, 0, 0.5 - g, 1 - g],
  })
}

/**
 * Track segment 1 (right of line 1's head) exists from t=0 — full width
 * until the head reaches 1−gap, then gone (androidx
 * `firstLineHead < 1f − gapSizeFraction`).
 */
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
 * The indeterminate track segments can't branch per frame (static node
 * graph), so a segment's presence rides a GATE node that reaches 0
 * exactly where androidx skips the draw: before its tail clears the gap
 * (`tail > gap`), and once the following head inverts the span
 * (`head + gap > tail − gap`; segment 3 has no following head — only the
 * gap start matters). The gate carries through animated globalAlpha, NOT
 * stroke width: the web canvas IGNORES a `lineWidth = 0` assignment
 * (Canvas2D setter semantics — the stroke repaints at the previous
 * width), which leaks full-strength strokes at gate-closed positions
 * (engine probe + component-level A/B replay: artifacts/linear-hairline/);
 * alpha 0 renders nothing on every engine — no phantom dots at the cycle
 * seams.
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
  // d = (tail − head) − 2·gap: positive while the span is valid, ≤ −0.2%
  // once inverted (extrapolation clamps both sides).
  const notInverted = tail
    .sub(head)
    .sub(2 * g)
    .interpolate({
      inputRange: [-0.002, 0],
      outputRange: [0, stroke],
    })
  return started.mul(notInverted).div(stroke)
}

/**
 * The shared 6s indeterminate cycle — the flat ring's EXACT official
 * values (motion.circularIndeterminate): global rotation 0→1080° linear,
 * +360° in four 90°/300ms EmphasizedDecelerate steps with holds between,
 * arc progress 0.1→0.87→0.1 (Standard easing to the max). androidx runs
 * the SAME choreography for the wavy arc (internal/
 * CircularWavyProgressModifiers.kt imports the flat modifiers), so the
 * wavy ring shares this one build. Returns the composed rotation
 * (global + additional, degrees — the caller adds the 270°/12-o'clock
 * start) and the arc progress. One build per component instance.
 */
export function indeterminateCycle(md: BaseTheme): { rotationDeg: AnimatedNode, progress: AnimatedNode } {
  const motion = CIRCULAR_INDETERMINATE
  const global = createAnimatedValue(0)
  void global.keyframes(
    [
      { offset: 0, value: 0 },
      { offset: 1, value: motion.globalRotationDegrees },
    ],
    { duration: motion.cycle, easing: 'linear', iterations: 'infinite' },
  )
  cleanup(() => void global.stop())
  // The additional rotation: each 90° step ramps over stepMs with
  // EmphasizedDecelerate, then holds until the next (androidx keyframes:
  // 90°@300ms hold@1500 → 180°@1800 hold@3000 → 270°@3300 hold@4500 →
  // 360°@4800 hold@6000).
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
  void additional.keyframes(additionalFrames, {
    duration: motion.cycle,
    iterations: 'infinite',
  })
  cleanup(() => void additional.stop())
  const progress = createAnimatedValue(motion.progressMin)
  void progress.keyframes(
    [
      { offset: 0, value: motion.progressMin },
      {
        offset: 0.5,
        value: motion.progressMax,
        easing: easingFrom(md, 'standard'),
      },
      { offset: 1, value: motion.progressMin },
    ],
    { duration: motion.cycle, iterations: 'infinite' },
  )
  cleanup(() => void progress.stop())
  return {
    rotationDeg: global.add(additional),
    progress,
  }
}

/**
 * The determinate wavy amplitude envelope (androidx
 * WavyProgressIndicatorDefaults.indicatorAmplitude): 0 at progress ≤ 0.1
 * or ≥ 0.95, else 1 — the change tweens DurationLong2 (500ms) with
 * Standard easing increasing / EmphasizedAccelerate decreasing.
 */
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
