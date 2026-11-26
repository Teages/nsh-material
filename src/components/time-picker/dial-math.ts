/**
 * The dial's pure value math: the numeric geometry, the bearing, the ring split, the point→value
 * mapping and the handle's offset. Numbers in, numbers out — no props, tokens or signals.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { AmPm } from '../../foundation/time'
import type { DialRing, TimePickerPhase, TimePickerVariant } from './types'
import { from12h } from '../../foundation/time'

/** The dial's numeric geometry; the three label-ring numbers are androidx's (the hub publishes none). */
export const DIAL_METRICS = {
  /** OuterCircleToSizeRatio: where the outer label ring sits (101/256). */
  outerRadius: 101,
  /** InnerCircleToSizeRatio: the 24h inner label ring (69/256). */
  innerRadius: 69,
  /** androidx MaxDistance: at or past it a touch belongs to the inner ring. */
  ringSplit: 74,
  /** The hub's dial target size (accessibility.md: 48x48dp); also androidx's MinimumInteractiveSize. */
  labelBox: 48,
  /** The minute rim: 60 marks, every 5th enlarged (renderer decision). */
  tickCount: 60,
  tickSize: 124,
  tickMinor: 1.5,
  tickMajor: 2.5,
  tickEvery: 5,
  /** Degrees per hour sector / per minute. */
  degreesPerHour: 30,
  degreesPerMinute: 6,
} as const

export const DEG = Math.PI / 180

/**
 * The clock bearing of a point from the dial centre: degrees, 0 at 12 o'clock, growing
 * CLOCKWISE, in [0, 360). `dy` grows DOWN, so (0, -r) is 0° and (r, 0) is 90°.
 */
export function dialBearing(dx: number, dy: number): number {
  const deg = Math.atan2(dx, -dy) / DEG
  return ((deg % 360) + 360) % 360
}

/** Which ring a point belongs to — androidx MaxDistance (74dp): at or past it the INNER ring. */
export function dialRingFromPoint(dx: number, dy: number): DialRing {
  return Math.hypot(dx, dy) >= DIAL_METRICS.ringSplit
    ? 'outer'
    : 'inner'
}

/**
 * The number a dial point selects, as androidx's onTap/rotateTo compute it. Hours come
 * back on the 12-hour FACE; minutes in the phase's granularity: `"tick"` (a tap) snaps to
 * the 5-minute marks, `"precise"` (a drag) to the nearest minute.
 */
export function dialValueFromPoint(
  dx: number,
  dy: number,
  phase: TimePickerPhase,
  granularity: 'tick' | 'precise' = 'tick',
): number {
  const bearing = dialBearing(dx, dy)
  if (phase === 'hour') {
    const face = Math.round(bearing / DIAL_METRICS.degreesPerHour) % 12
    return face === 0
      ? 12
      : face
  }
  const step = granularity === 'tick'
    ? 5
    : 1
  const per = DIAL_METRICS.degreesPerMinute * step
  return (Math.round(bearing / per) * step) % 60
}

/** The 12-hour FACE number of an hour value (12 for 0 and 12). */
export function dialFaceHour(hour: number): number {
  const h = ((hour % 24) + 24) % 24
  const face = h % 12
  return face === 0
    ? 12
    : face
}

/** The ring an hour value's handle rides: the inner ring is the 24h clock's 12–23 half. */
export function dialRingForHour(hour: number, variant: TimePickerVariant): DialRing {
  const h = ((hour % 24) + 24) % 24
  return variant === 24 && h >= 12
    ? 'inner'
    : 'outer'
}

/** The radius of the ring a value's handle rides. */
export function dialRadiusForValue(
  phase: TimePickerPhase,
  value: number,
  variant: TimePickerVariant,
): number {
  if (phase === 'minute')
    return DIAL_METRICS.outerRadius
  return dialRingForHour(value, variant) === 'inner'
    ? DIAL_METRICS.innerRadius
    : DIAL_METRICS.outerRadius
}

/** The offset of a value's selector handle from the dial centre (points, y down). */
export function dialPoint(
  phase: TimePickerPhase,
  value: number,
  variant: TimePickerVariant = 24,
): { x: number, y: number } {
  const deg
    = phase === 'hour'
      ? (dialFaceHour(value) % 12) * DIAL_METRICS.degreesPerHour
      : (((value % 60) + 60) % 60) * DIAL_METRICS.degreesPerMinute
  const r = dialRadiusForValue(phase, value, variant)
  const rad = deg * DEG
  return { x: r * Math.sin(rad), y: -r * Math.cos(rad) }
}

/**
 * The 24h hour value of a 12-hour face sector on a ring: the outer ring is hours 0–11 (its
 * 12 o'clock sector IS midnight), the inner ring 12–23. The 12h clock keeps the period's
 * own half-day.
 */
export function dialHourFromSector(
  sector: number,
  ring: DialRing,
  variant: TimePickerVariant,
  period: AmPm,
): number {
  const face = ((Math.round(sector) % 12) + 12) % 12 // 0 = the 12 o'clock sector
  if (variant === 12) {
    const h = face === 0
      ? 12
      : face
    return from12h(h, period) ?? 0
  }
  if (ring === 'inner') {
    return face === 0
      ? 12
      : face + 12
  }
  return face
}
