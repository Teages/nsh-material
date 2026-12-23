/**
 * The Slider's pure value math: the axis mapping, the step grid, the snapping and the end bounds.
 * Numbers in, numbers out — no props, tokens or signals. (Placement lives in ./layout.)
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { SliderEnd } from './types'

/** The stops layer's cap: guidelines "Avoid having too many stop indicators". */
const MAX_STOPS = 100

/** The value range's ends, once `props` defaults are applied. */
export interface SliderRange {
  min: number
  max: number
}

/**
 * The PageUp/PageDown delta (androidx Slider.kt `slideOnKeyEvents`):
 * `clamp(intervals / 10, 1, 10)` grid steps, with Kotlin Int division — 16
 * intervals page by one step, not 1.6; continuous sliders page 10% of the range.
 * The hub's "Space & Arrows" coarse step maps here: nsh's keymap has no key-up
 * channel, so a held Space+Arrow chord cannot be expressed.
 */
export function sliderPageDelta(min: number, max: number, step?: number): number {
  const range = Math.max(0, max - min)
  if (range <= 0)
    return 0
  // The step grid's interval count (a non-divisible range keeps its truncated last interval).
  const stepped = step !== undefined && step > 0
  const intervals = stepped
    ? Math.max(1, Math.floor(range / step))
    : 100
  const page = Math.min(10, Math.max(1, Math.floor(intervals / 10)))
  return page * (stepped
    ? step
    : range / 100)
}

/** The grid increment: `step`, or one value unit (hub: "one value"). */
export function sliderStepSize(step?: number): number {
  return step && step > 0
    ? step
    : 1
}

/**
 * Clamps `raw` into the range and snaps it onto the step grid measured from `min`, so a
 * non-divisible range never reports its `max`.
 */
export function sliderClampStep(raw: number, range: SliderRange, step?: number): number {
  const { min, max } = range
  const grid = sliderStepSize(step)
  const clamped = Math.min(max, Math.max(min, raw))
  const lastIndex = Math.floor((max - min) / grid)
  const index = Math.min(lastIndex, Math.max(0, Math.round((clamped - min) / grid)))
  const stepped = index * grid + min
  return Math.round(stepped * 1e6) / 1e6
}

/** Clamps a value into the range without snapping it to the step grid. */
export function sliderClampValue(value: number, range: SliderRange): number {
  return Math.min(range.max, Math.max(range.min, value))
}

/** 0..1 where `value` sits in the range. */
export function sliderFractionOf(value: number, range: SliderRange): number {
  const { min, max } = range
  if (max <= min)
    return 0
  return Math.min(1, Math.max(0, (value - min) / (max - min)))
}

/** Maps a position along the active axis to a value (mirrored on a bottom-to-top track). */
export function sliderValueAt(
  positionInView: number,
  axisLength: number,
  axis: { vertical: boolean, minAtTop: boolean } & SliderRange,
): number {
  const f = Math.min(1, Math.max(0, positionInView / axisLength))
  const along = axis.vertical && !axis.minAtTop
    ? 1 - f
    : f
  return axis.min + along * (axis.max - axis.min)
}

/**
 * The bounds a keyboard/AT step respects: each thumb ends at the other. The drag path
 * deliberately does not use these — slots may cross.
 */
export function sliderEndBounds(
  end: SliderEnd,
  state: { range: boolean, value: number, value2: number | undefined } & SliderRange,
): [number, number] {
  if (!state.range)
    return [state.min, state.max]
  return end === 0
    ? [state.min, state.value2 ?? state.value]
    : [state.value, state.max]
}

/** The step-grid fractions: one dot per grid value, minus the ends the end stops own. */
export function sliderStopGrid(
  state: { range: boolean, centered?: boolean, step?: number } & SliderRange,
): number[] {
  const { min, max } = state
  const step = sliderStepSize(state.step)
  const lastIndex = Math.floor((max - min) / step)
  if (lastIndex <= 0)
    return []
  const all: number[] = []
  for (let i = 0; i <= lastIndex; i++) {
    const g = (i * step) / (max - min)
    if (g >= 1)
      break
    if ((state.range || state.centered) && g <= 0)
      continue
    if (all.length >= MAX_STOPS)
      break
    all.push(g)
  }
  return all
}
