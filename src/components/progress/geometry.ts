import progressData from './tokens.json'

/**
 * Progress's design-data view and its pure geometry (the M3 Expressive
 * wavy/linear/circular formulae).
 *
 * Split out of `./index` so the maths the tests pin stays free of the
 * renderer and the animated-node layer.
 */

export interface LinearMotionLine {
  headDelay: number
  headDuration: number
  tailDelay: number
  tailDuration: number
}

interface ProgressTokenData {
  linear: {
    height: number
    withWaveHeight: number
    thickness: number
    trackThickness: number
    stopSize: number
    trackActiveSpace: number
    stopTrailingSpace: number
    waveAmplitude: number
    waveWavelength: number
    indeterminateWaveWavelength: number
  }
  circular: {
    size: number
    withWaveSize: number
    thickness: number
    trackThickness: number
    trackActiveSpace: number
    waveAmplitude: number
    waveWavelength: number
  }
  motion: {
    linearIndeterminate: { cycle: number, lines: LinearMotionLine[] }
    circularIndeterminate: {
      cycle: number
      globalRotationDegrees: number
      additionalRotation: number[]
      additionalRotationStepMs: number
      additionalRotationHoldMs: number
      progressMin: number
      progressMax: number
    }
    wavy: {
      determinateEnvelope: { flatBelow: number, flatAbove: number, durationMs: number }
    }
  }
}

/**
 * Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests).
 */
export const DATA = progressData as unknown as ProgressTokenData

export const TWO_PI = Math.PI * 2

export function clamp01(value: number): number {
  if (Number.isNaN(value))
    return 0
  return Math.min(1, Math.max(0, value))
}

/**
 * Clamps one wavy-geometry prop into its drawable range: `undefined` and
 * non-finite values (NaN / ±Infinity) take the documented default; finite
 * values are clamped to [min, max].
 */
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
  /** The active indicator span (round-cap inset). */
  activeStart: number
  activeEnd: number
  /**
   * The track's leading edge: androidx trackStartFraction = progress +
   * min(progress, gapSizeFraction), clamped before the stop dot / bar end.
   */
  trackStart: number
  /** The stop-indicator dot (center x, radius; trailing space applied). */
  stopCenterX: number
  stopRadius: number
}

/**
 * Determinate linear draw geometry — androidx drawLinearIndicator math
 * (round caps inset by half the stroke; the gap adjusts by the stroke;
 * the track start follows the head until it clears the gap). Pure: no
 * md.sys.color reads, callable anywhere.
 */
export function linearSegments(
  width: number,
  value: number,
  stroke: number,
  stop: boolean,
  /** The resolved rows that can be themed; omitted = the JSON defaults. */
  rows: { gap?: number, stopSize?: number, trailingSpace?: number } = {},
): LinearSegments {
  const gap = rows.gap ?? DATA.linear.trackActiveSpace
  const stopSize = rows.stopSize ?? DATA.linear.stopSize
  const trailingSpace = rows.trailingSpace ?? DATA.linear.stopTrailingSpace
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
  /**
   * The track arc behind it: both ends retreat by min(sweep, gap sweep),
   * androidx drawCircularIndicator: gapSweep = (gap + stroke)/(π·d)·360°.
   */
  trackStartDeg: number
  trackSweepDeg: number
}

/**
 * Determinate circular draw geometry — androidx-exact. Pure: no md.sys.color
 * reads, callable anywhere.
 */
export function circularArcGeometry(
  size: number,
  value: number,
  stroke: number,
  /** The resolved gap row; omitted = the JSON default. */
  gap: number = DATA.circular.trackActiveSpace,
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

/**
 * Wavy-linear geometry: height defaults to the 10dp with-wave row (finite
 * values < 4 clamp to 4 — the straight bar's own minimum), amplitude to
 * the 3dp row clamped to [0.5, height/2 − 1] (the wave always fits), and
 * the wavelength to the 40dp determinate / 20dp indeterminate rows clamped
 * to [8, 400]. Pure: no md.sys.color reads, callable anywhere.
 */
export function wavyLinearGeometry(
  height: number | undefined,
  amplitude: number | undefined,
  wavelength: number | undefined,
  determinate: boolean,
): WavyLinearGeometry {
  const h = clampWavy(height, DATA.linear.withWaveHeight, 4, Number.POSITIVE_INFINITY)
  const amp = clampWavy(amplitude, DATA.linear.waveAmplitude, 0.5, h / 2 - 1)
  const resolvedWavelength = clampWavy(
    wavelength,
    determinate ? DATA.linear.waveWavelength : DATA.linear.indeterminateWaveWavelength,
    8,
    400,
  )
  // The guard guarantees 0.5 ≤ amp ≤ h/2 − 1, so the stroke stays ≥ 2pt
  // and the bulging wave (plus half the stroke) never leaves the canvas.
  const stroke = Math.max(2, Math.min(DATA.linear.thickness, h - 2 * amp))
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
  /**
   * Base radius: R = size/2 − stroke/2 − amplitude (a crest exactly
   * reaches the edge; a valley never crosses the center).
   */
  radius: number
  /**
   * Whole waves around the ring (the loop stays seamless): the explicit
   * `waves` override clamped to 3..24, else round(2πr / wavelength) from
   * the 15dp row.
   */
  waves: number
}

/**
 * Wavy-ring geometry: size defaults to the 48dp with-wave row (clamped
 * [12, 400]), stroke to the 4dp row ([1, size/4]), amplitude to the 1.6dp
 * row ([0.5, size/4 − stroke/4]), and the wave count to the wavelength
 * derivation. Pure: no md.sys.color reads, callable anywhere.
 */
export function wavyRingGeometry(
  size: number | undefined,
  strokeWidth: number | undefined,
  amplitude: number | undefined,
  waves: number | undefined,
  wavelength: number | undefined,
): WavyRingGeometry {
  const s = clampWavy(size, DATA.circular.withWaveSize, 12, 400)
  const stroke = clampWavy(strokeWidth, DATA.circular.thickness, 1, s / 4)
  const amp = clampWavy(amplitude, DATA.circular.waveAmplitude, 0.5, s / 4 - stroke / 4)
  const radius = s / 2 - stroke / 2 - amp
  const waveCount
    = waves !== undefined && Number.isFinite(waves)
      ? Math.round(Math.min(24, Math.max(3, waves)))
      : Math.max(
          3,
          Math.round((TWO_PI * radius) / clampWavy(wavelength, DATA.circular.waveWavelength, 8, 400)),
        )
  return {
    size: s,
    strokeWidth: stroke,
    amplitude: amp,
    radius,
    waves: waveCount,
  }
}
