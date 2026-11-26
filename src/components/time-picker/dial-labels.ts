/**
 * The dial's label sets: which numbers a phase prints, where each one sits and whether it carries
 * the value's highlight. Pure value math over `./dial-math`'s placements.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { DialRing, TimePickerPhase, TimePickerVariant } from './types'
import { dialFaceHour, dialPoint, dialRingForHour } from './dial-math'

/** One pressable number on the dial; `value` is the number PRINTED on it. */
export interface DialLabel {
  phase: TimePickerPhase
  ring: DialRing
  value: number
  /** Zero-padded for minutes ("05"), bare for hours. */
  text: string
  /** Offset of the label's centre from the dial centre (points, y down). */
  x: number
  y: number
}

const HOUR_FACE = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const MINUTE_FACE = [
  0,
  5,
  10,
  15,
  20,
  25,
  30,
  35,
  40,
  45,
  50,
  55,
]

/**
 * The numbers a phase shows: 12 outer hour labels, the 12 inner labels of the 24h clock,
 * or the 12 five-minute marks. Positions come from dialPoint, so a printed number and its
 * handle always sit on the same spot.
 */
export function dialLabels(phase: TimePickerPhase, variant: TimePickerVariant = 24): DialLabel[] {
  const out: DialLabel[] = []
  if (phase === 'minute') {
    for (const m of MINUTE_FACE) {
      const p = dialPoint('minute', m, variant)
      out.push({
        phase,
        ring: 'outer',
        value: m,
        text: String(m).padStart(2, '0'),
        x: p.x,
        y: p.y,
      })
    }
    return out
  }
  for (const h of HOUR_FACE) {
    // The outer slot's own hour value: 12 o'clock is hour 0 on the 24h
    // clock and hour 12 on the 12h one; dialPoint only reads the slot.
    const p = dialPoint('hour', h % 12, variant)
    out.push({
      phase,
      ring: 'outer',
      value: h,
      text: String(h),
      x: p.x,
      y: p.y,
    })
  }
  if (variant === 24) {
    for (let h = 12; h <= 23; h++) {
      const p = dialPoint('hour', h, variant)
      out.push({
        phase,
        ring: 'inner',
        value: h,
        text: String(h),
        x: p.x,
        y: p.y,
      })
    }
  }
  return out
}

/**
 * Whether a label carries the current value's highlight: the hour label on the value's
 * ring, or the minute label nearest the value (androidx rounds to the nearest 5).
 */
export function dialLabelSelected(
  label: DialLabel,
  hour: number,
  minute: number,
  variant: TimePickerVariant,
): boolean {
  if (label.phase === 'hour') {
    return (
      label.ring === dialRingForHour(hour, variant)
      && label.value === (variant === 12
        ? dialFaceHour(hour)
        : dialHourLabel(hour, variant))
    )
  }
  const m = ((minute % 60) + 60) % 60
  return label.value === (Math.round(m / 5) * 5) % 60
}

/** The number printed on the hour label that carries `hour`. */
export function dialHourLabel(hour: number, variant: TimePickerVariant): number {
  const h = ((hour % 24) + 24) % 24
  if (variant === 12)
    return dialFaceHour(h)
  return h < 12
    ? dialFaceHour(h)
    : h
}
