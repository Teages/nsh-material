/**
 * LoadingIndicator's indeterminate timeline: the morph animation over the seven-shape cycle, the
 * spring-ramp keyframes it rides and the rotation node composed from it.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type { AnimatedNode, KeyframeValue } from 'nsh'

import { cleanup, createAnimatedValue } from 'nsh'
import { morphKeyframes } from '../../foundation/shape'
import { LOADING_INDICATOR_SHAPES } from './shapes'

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

const SHAPE_COUNT = LOADING_INDICATOR_SHAPES.length

const MORPH_PERIOD = MORPH_INTERVAL_MILLIS * SHAPE_COUNT

const QUARTER_TURN = (QUARTER_TURN_DEGREES / 360) * Math.PI * 2

/** The seven cycle shapes' per-vertex x/y tables, sampled at the morph value by the draw. */
export const MORPH_KEYS = morphKeyframes(LOADING_INDICATOR_SHAPES)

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

/**
 * One mount's morph timeline: the animated morph value and the rotation node composed from it.
 * Call from a component body — the cycle registers its own cleanup.
 */
export function createMorphCycle(): { morph: AnimatedNode, rotation: AnimatedNode } {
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

  return { morph, rotation }
}
