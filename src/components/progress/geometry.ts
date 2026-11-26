/**
 * Progress's pure geometry: the M3 Expressive wavy, linear and circular formulae and the ring's
 * wave-sample grid.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 */

export interface LinearMotionLine {
  headDelay: number
  headDuration: number
  tailDelay: number
  tailDuration: number
}

/** The `comp.progressIndicator.linear.*` rows these helpers fall back to. */
const LINEAR_THICKNESS = 4
const LINEAR_STOP_SIZE = 4
const LINEAR_TRACK_ACTIVE_SPACE = 4
const LINEAR_STOP_TRAILING_SPACE = 0
const LINEAR_WITH_WAVE_HEIGHT = 10
const LINEAR_WAVE_AMPLITUDE = 3
const LINEAR_WAVE_WAVELENGTH = 40
const LINEAR_INDETERMINATE_WAVE_WAVELENGTH = 20

/** The `comp.progressIndicator.circular.*` rows these helpers fall back to. */
const CIRCULAR_THICKNESS = 4
const CIRCULAR_TRACK_ACTIVE_SPACE = 4
const CIRCULAR_WITH_WAVE_SIZE = 48
const CIRCULAR_WAVE_AMPLITUDE = 1.6
const CIRCULAR_WAVE_WAVELENGTH = 15

export const TWO_PI = Math.PI * 2

export function clamp01(value: number): number {
  if (Number.isNaN(value))
    return 0
  return Math.min(1, Math.max(0, value))
}

/** `undefined` and non-finite values take the fallback; finite ones clamp to [min, max]. */
function clampWavy(value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !Number.isFinite(value))
    return fallback
  return Math.min(max, Math.max(min, value))
}

export interface LinearSegments {
  /** Round-cap insets of the bar (half the stroke). */
  barStart: number
  barEnd: number
  frac: number
  /** androidx gapSizeFraction: (gap + stroke) / width (round caps). */
  gapFraction: number
  /** The active indicator span, round-cap inset. */
  activeStart: number
  activeEnd: number
  /** androidx `trackStartFraction`, clamped before the stop dot / bar end. */
  trackStart: number
  /** The stop-indicator dot: center x and radius, trailing space applied. */
  stopCenterX: number
  stopRadius: number
}

/** Determinate linear geometry per androidx `drawLinearIndicator`; pure (no token reads). */
export function linearSegments(
  width: number,
  value: number,
  stroke: number,
  stop: boolean,
  /** The resolved rows that can be themed; omitted = the defaults above. */
  rows: { gap?: number, stopSize?: number, trailingSpace?: number } = {},
): LinearSegments {
  const gap = rows.gap ?? LINEAR_TRACK_ACTIVE_SPACE
  const stopSize = rows.stopSize ?? LINEAR_STOP_SIZE
  const trailingSpace = rows.trailingSpace ?? LINEAR_STOP_TRAILING_SPACE
  const cap = stroke / 2
  const barStart = cap
  const barEnd = Math.max(barStart, width - cap)
  const span = barEnd - barStart
  const frac = clamp01(value)
  const gapFraction = width > 0
    ? (gap + stroke) / width
    : 0
  const activeStart = barStart
  const activeEnd = barStart + span * frac
  const stopRadius = stopSize / 2
  const stopCenterX = width - stopRadius - trailingSpace
  const trackLimit = stop
    ? stopCenterX - stopRadius - gap
    : barEnd
  const trackStart = Math.min(
    barStart + span * (frac + Math.min(frac, gapFraction)),
    barEnd,
    trackLimit,
  )
  return {
    barStart,
    barEnd,
    frac,
    gapFraction,
    activeStart,
    activeEnd,
    trackStart,
    stopCenterX,
    stopRadius,
  }
}

export interface CircularArc {
  radius: number
  center: number
  /** The active arc, degrees clockwise from 12 o'clock (270°). */
  startDeg: number
  sweepDeg: number
  /** The track arc behind it: both ends retreat by min(sweep, gap sweep). */
  trackStartDeg: number
  trackSweepDeg: number
}

/** Determinate circular geometry per androidx `drawCircularIndicator`; pure (no token reads). */
export function circularArcGeometry(
  size: number,
  value: number,
  stroke: number,
  /** The resolved gap row; omitted = the default above. */
  gap: number = CIRCULAR_TRACK_ACTIVE_SPACE,
): CircularArc {
  const radius = Math.max(0, size / 2 - stroke / 2)
  const frac = clamp01(value)
  const startDeg = 270
  const sweepDeg = frac * 360
  const gapDeg = size > 0
    ? ((gap + stroke) / (Math.PI * size)) * 360
    : 0
  const gapAppliedDeg = Math.min(sweepDeg, gapDeg)
  return {
    radius,
    center: size / 2,
    startDeg,
    sweepDeg,
    trackStartDeg: startDeg + sweepDeg + gapAppliedDeg,
    trackSweepDeg: 360 - sweepDeg - gapAppliedDeg * 2,
  }
}

export interface WavyLinearGeometry {
  height: number
  amplitude: number
  wavelength: number
  /** The wave stroke: the 4dp thickness while the wave fits the height. */
  stroke: number
}

/** Defaults/clamps: height 10 [4, ∞), amplitude 3 [0.5, h/2 − 1], wavelength 40/20 [8, 400]. */
export function wavyLinearGeometry(
  height: number | undefined,
  amplitude: number | undefined,
  wavelength: number | undefined,
  determinate: boolean,
): WavyLinearGeometry {
  const h = clampWavy(height, LINEAR_WITH_WAVE_HEIGHT, 4, Number.POSITIVE_INFINITY)
  const amp = clampWavy(amplitude, LINEAR_WAVE_AMPLITUDE, 0.5, h / 2 - 1)
  const resolvedWavelength = clampWavy(
    wavelength,
    determinate ? LINEAR_WAVE_WAVELENGTH : LINEAR_INDETERMINATE_WAVE_WAVELENGTH,
    8,
    400,
  )
  // 0.5 ≤ amp ≤ h/2 − 1 keeps stroke ≥ 2, so the wave's crest + half stroke stays on the canvas.
  const stroke = Math.max(2, Math.min(LINEAR_THICKNESS, h - 2 * amp))
  return {
    height: h,
    amplitude: amp,
    wavelength: resolvedWavelength,
    stroke,
  }
}

export interface WavyRingGeometry {
  size: number
  strokeWidth: number
  amplitude: number
  /** Base radius: R = size/2 − stroke/2 − amplitude. */
  radius: number
  /** Whole waves around the ring: the `waves` override clamped to 3..24, else round(2πr / wavelength). */
  waves: number
}

/**
 * Defaults/clamps: size 48 [12, 400], stroke 4 [1, size/4], amplitude 1.6 [0.5, size/4 − stroke/4].
 *
 * NOTE: the hard circular size clamp is [12, 400] so escape-hatch uses keep working (Button's 18dp
 * in-button spinner); the hub's 24..240 range is placement guidance.
 */
export function wavyRingGeometry(
  size: number | undefined,
  strokeWidth: number | undefined,
  amplitude: number | undefined,
  waves: number | undefined,
  wavelength: number | undefined,
): WavyRingGeometry {
  const s = clampWavy(size, CIRCULAR_WITH_WAVE_SIZE, 12, 400)
  const stroke = clampWavy(strokeWidth, CIRCULAR_THICKNESS, 1, s / 4)
  const amp = clampWavy(amplitude, CIRCULAR_WAVE_AMPLITUDE, 0.5, s / 4 - stroke / 4)
  const radius = s / 2 - stroke / 2 - amp
  const waveCount
    = waves !== undefined && Number.isFinite(waves)
      ? Math.round(Math.min(24, Math.max(3, waves)))
      : Math.max(
          3,
          Math.round((TWO_PI * radius) / clampWavy(wavelength, CIRCULAR_WAVE_WAVELENGTH, 8, 400)),
        )
  return {
    size: s,
    strokeWidth: stroke,
    amplitude: amp,
    radius,
    waves: waveCount,
  }
}

/** Samples per wave around the ring: 8 keeps the polyline smooth at any wave count. */
export const RING_SAMPLES_PER_WAVE = 8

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
