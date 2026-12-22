/**
 * Progress's wavy handoff math: the indeterminate↔determinate state machine, the
 * linear/circular frame interpolators and the pure numeric/geometry helpers.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   WavyProgressIndicator.kt (progress non-finite ⇒ indeterminate; indeterminate-to-determinate handoff)
 * - .agents/skills/material-implementation/source/androidx-material3/internal/
 *   {Linear,Circular}WavyProgressModifiers.kt
 */

import { clamp01 } from './geometry'

/** A wavy indicator's resolved progress: a clamped 0..1 fraction, or `null` for indeterminate. */
export type WavyProgress = number | null

export type WavyHandoffPhase
  = | 'indeterminate'
    | 'handoff-to-determinate'
    | 'determinate'
    | 'handoff-to-indeterminate'

/** The pure visual state: what is drawn, and the target/from values of a handoff. */
export interface WavyHandoffState {
  phase: WavyHandoffPhase
  target: WavyProgress
  /** The determinate value a `handoff-to-indeterminate` departs from. */
  from: number
}

/** androidx WavyProgressIndicator.kt: `Float.NaN` (or any non-finite value) is indeterminate. */
export function resolveWavyProgress(progress: number | undefined): WavyProgress {
  if (progress === undefined || !Number.isFinite(progress))
    return null
  return Math.min(1, Math.max(0, progress))
}

/** The settled state for `target` (the initial mount state, or the end of a handoff). */
export function initialWavyHandoff(target: WavyProgress): WavyHandoffState {
  return target === null
    ? { phase: 'indeterminate', target: null, from: 0 }
    : { phase: 'determinate', target, from: target }
}

/**
 * The next state when the resolved progress changes. Same-state calls return the
 * same object reference; a finite change during a handoff only retargets it.
 */
export function nextWavyHandoff(
  state: WavyHandoffState,
  target: WavyProgress,
): WavyHandoffState {
  if (target === null) {
    if (state.phase === 'indeterminate' || state.phase === 'handoff-to-indeterminate')
      return state
    return { phase: 'handoff-to-indeterminate', target: null, from: state.target ?? state.from }
  }
  if (state.phase === 'determinate') {
    return state.target === target
      ? state
      : { phase: 'determinate', target, from: target }
  }
  if (state.phase === 'handoff-to-determinate') {
    return state.target === target
      ? state
      : { phase: 'handoff-to-determinate', target, from: state.from }
  }
  return { phase: 'handoff-to-determinate', target, from: state.from }
}

/** The determinate weight a phase animates toward: 0 = indeterminate, 1 = determinate. */
export function wavyHandoffGoal(state: WavyHandoffState): number {
  return state.phase === 'determinate' || state.phase === 'handoff-to-determinate'
    ? 1
    : 0
}

/**
 * What the looping indeterminate driver must do when the handoff phase changes:
 * - `'freeze'`: stop the cycle in place on entering `handoff-to-determinate` so
 *   the blend reads a fixed snapshot instead of a 1→0 cycle wrap.
 * - `'restart'`: restart from frame 0 immediately when leaving settled
 *   `determinate` (where `handoff === 1`, so the indeterminate weight `1 - 1 = 0`
 *   makes the reset invisible).
 * - `'finish-then-restart'`: when reversing mid-flight from
 *   `handoff-to-determinate` to `handoff-to-indeterminate`, the frozen snapshot
 *   still carries visible weight `1 - handoff`; finish `handoff` smoothly to `1`
 *   first so the frozen contribution reaches `0`, restart invisibly at `1`, then
 *   blend `1 → 0` into the live cycle.
 */
export function wavyHandoffCycleAction(
  from: WavyHandoffPhase,
  to: WavyHandoffPhase,
): 'freeze' | 'restart' | 'finish-then-restart' | 'none' {
  if (to === 'handoff-to-determinate' && from !== 'handoff-to-determinate')
    return 'freeze'
  if (to === 'handoff-to-indeterminate') {
    if (from === 'determinate')
      return 'restart'
    if (from === 'handoff-to-determinate')
      return 'finish-then-restart'
  }
  return 'none'
}

/** Determinate progress is spoken as 0..100%; indeterminate has no numeric value. */
export function wavyAccessibilityValue(
  target: WavyProgress,
): { min: number, max: number, now: number } | undefined {
  if (target === null)
    return undefined
  return {
    min: 0,
    max: 100,
    now: Math.round(clamp01(target) * 100),
  }
}

/** Indeterminate indicators announce themselves busy; determinate ones carry no busy state. */
export function wavyAccessibilityState(target: WavyProgress): { busy: boolean } | undefined {
  return target === null
    ? { busy: true }
    : undefined
}

/** Linear interpolation of two numbers; `t` is clamped to [0, 1]. */
export function wavyLerp(from: number, to: number, t: number): number {
  const f = clamp01(t)
  return from + (to - from) * f
}

export interface LinearHandoffInput {
  /** The determinate target (0..1). */
  target: number
  /** The live indeterminate line spans, as fractions of the bar. */
  tail1: number
  head1: number
  tail2: number
  head2: number
  /** Determinate weight: 0 = pure indeterminate, 1 = pure determinate. */
  fraction: number
  /** The determinate amplitude envelope at `target` (indeterminate plays at 1). */
  amplitudeScale: number
  /** The resolved wavelengths of the two modes. */
  indeterminateWavelength: number
  determinateWavelength: number
}

export interface LinearHandoffFrame {
  /** The two blended line spans, as fractions of the bar. */
  tail1: number
  head1: number
  tail2: number
  head2: number
  /** The second line's visibility (1 indeterminate → 0 determinate). */
  secondLine: number
  /** The wave amplitude multiplier. */
  amplitude: number
  /** The blended wavelength. */
  wavelength: number
  fraction: number
  done: boolean
}

/**
 * Blends the two indeterminate line spans into the determinate bar [0, target].
 * The same function runs both directions: `fraction` 0→1 is a handoff to
 * determinate, 1→0 a handoff back to indeterminate from `target`.
 */
export function linearHandoffFrame(input: LinearHandoffInput): LinearHandoffFrame {
  const f = clamp01(input.fraction)
  const target = clamp01(input.target)
  const indeterminate = 1 - f
  const atTarget = target * f
  return {
    tail1: wavyLerp(input.tail1, 0, f),
    head1: input.head1 * indeterminate + atTarget,
    tail2: input.tail2 * indeterminate + atTarget,
    head2: input.head2 * indeterminate + atTarget,
    secondLine: indeterminate,
    amplitude: wavyLerp(1, clamp01(input.amplitudeScale), f),
    wavelength: wavyLerp(input.indeterminateWavelength, input.determinateWavelength, f),
    fraction: f,
    done: f >= 1,
  }
}

export interface CircularHandoffInput {
  /** The live indeterminate arc start in canvas degrees (270 = 12 o'clock). */
  startAngleDeg: number
  /** The live indeterminate arc sweep in degrees. */
  startSweepDeg: number
  /** The determinate target (0..1). */
  target: number
  /** Determinate weight: 0 = pure indeterminate, 1 = pure determinate. */
  fraction: number
  /** The determinate amplitude envelope at `target` (indeterminate plays at 1). */
  amplitudeScale: number
}

export interface CircularHandoffFrame {
  /** The blended arc start in canvas degrees (270 = 12 o'clock). */
  startAngleDeg: number
  /** The blended arc sweep in degrees. */
  sweepDeg: number
  /** The arc rotation relative to 12 o'clock, degrees [0, 360). */
  rotationDeg: number
  /** The wave amplitude multiplier. */
  amplitude: number
  fraction: number
  done: boolean
}

function wrapRotation(degrees: number): number {
  return ((degrees % 360) + 360) % 360
}

/**
 * The continuous forward rotation from a start angle (treated as normalized
 * [0, 360), with 0 at 12 o'clock taken as a full turn) to 360°/12 o'clock.
 * Unwrapped, so crossing 360° never jumps back through 0° mid-sweep.
 */
export function circularForwardRotation(startRotationDeg: number, fraction: number): number {
  const rotation = wrapRotation(startRotationDeg)
  const startRotation = rotation === 0
    ? 360
    : rotation
  return wavyLerp(startRotation, 360, fraction)
}

/**
 * Blends the live indeterminate arc (start angle + sweep) into the determinate
 * arc starting at 12 o'clock with `target * 360°` sweep. The arc rotates
 * forward toward 360° so it lands smoothly at 12 o'clock; running 1→0 reverses
 * into indeterminate from `target`.
 */
export function circularHandoffFrame(input: CircularHandoffInput): CircularHandoffFrame {
  const f = clamp01(input.fraction)
  const rotation = wrapRotation(input.startAngleDeg - 270)
  const rotationDeg = wrapRotation(circularForwardRotation(rotation, f))
  const sweepDeg = wavyLerp(
    Math.min(360, Math.max(0, input.startSweepDeg)),
    clamp01(input.target) * 360,
    f,
  )
  return {
    startAngleDeg: 270 + rotationDeg,
    sweepDeg,
    rotationDeg,
    amplitude: wavyLerp(1, clamp01(input.amplitudeScale), f),
    fraction: f,
    done: f >= 1,
  }
}

/**
 * androidx CircularWavyProgressModifiers: the handoff duration is `lerp(medium2,
 * long4, remainingRotationFraction)`, where the remaining rotation is the
 * forward distance from the current rotation to 12 o'clock.
 */
export function circularHandoffDurationMs(
  startAngleDeg: number,
  minMs: number,
  maxMs: number,
): number {
  const rotation = wrapRotation(startAngleDeg - 270)
  const startRotation = rotation === 0
    ? 360
    : rotation
  const remaining = (360 - startRotation) / 360
  return wavyLerp(minMs, maxMs, remaining)
}
