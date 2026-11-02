/**
 * Shared time-math layer for the nsh MD3 time pickers: strict local
 * wall-clock arithmetic over 24-hour "HH:MM" strings. This module is
 * INTERNAL — the barrel (./index) does not export it directly; ./time-picker
 * re-exports the public surface (`parseTime`, `formatTime`, `normalizeTime`,
 * `isValidTime`, `format12h`), exactly how ./calendar feeds ./date-picker.
 *
 * ## TIME SEMANTICS — read before use (critical)
 *
 * The API speaks **local wall-clock times as 24-hour "HH:MM" strings**:
 * `"09:05"`, `"23:59"`. No date, no seconds, no timezone, no DST awareness
 * — a time here is exactly the two numbers on a clock face, never an
 * instant. `undefined` means "no selection".
 *
 * Parsing is calendar.ts-strict: a lenient shape (`"9:05"`, `"9:5"`) is
 * accepted and normalized on the way out, but ranges are enforced — hour
 * 0..23, minute 0..59 — and garbage (`"25:00"`, `"12:60"`, `"noon"`,
 * `"9:5x"`) returns `null` instead of auto-rolling. There is deliberately
 * no `new Date(...)` anywhere: wall-clock strings need no `Date` at all,
 * so no engine quirk (UTC parsing, field rolling, DST shifts) can touch
 * them. Formatting zero-pads.
 *
 * 12-hour mapping (en-US convention, documented approximation): hour 0 is
 * **12 AM** and hour 12 is **12 PM** — midnight/noon keep their clock-face
 * 12 — and 13..23 subtract 12 into PM. `from12h` inverts it and returns
 * `null` for anything but a whole 1..12, so out-of-face numbers can never
 * re-enter the 24-hour space. AM/PM labels are en-US only.
 *
 * `minuteStep` (a `TimeInput`/`TimePickerDialog` prop) is a UI affordance
 * only: it drives the +/- steppers and nothing else. Typed times and
 * quick-picks do NOT have to align with the step — matching the official
 * Compose text-input mode, where the step belongs to the dial. It is also
 * a UI knob, not a trusted number: `clampStepMinutes` applies the same
 * invalid-input policy as the wavy-progress geometry (NaN/±Infinity → 1,
 * otherwise round and clamp into 1..60), so a hostile step can never
 * overflow `stepTime`'s wrap-around math into a "NaN:NaN" draft.
 */

export type AmPm = 'AM' | 'PM'

/** Minutes in a day — the wrap-around modulus for step arithmetic. */
export const MINUTES_PER_DAY = 1440

/** Lenient shape: 1–2 digit hour and minute (ranges checked separately). */
const TIME_RE = /^(\d{1,2}):(\d{1,2})$/

export interface ParsedTime {
  hour: number
  minute: number
}

/**
 * Parse `"HH:MM"` (1–2 digit fields tolerated) into 24h numbers; `null` on
 * malformed strings AND on clock impossibilities (`"24:00"`, `"12:60"`) —
 * no silent rolling, mirroring `parseISODate`'s rigor.
 */
export function parseTime(t: string): ParsedTime | null {
  const match = TIME_RE.exec(t)
  if (match === null)
    return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour < 0 || hour > 23)
    return null
  if (minute < 0 || minute > 59)
    return null
  return { hour, minute }
}

/**
 * Format 24h numbers as zero-padded `"HH:MM"`. Both fields wrap (hour mod
 * 24, minute mod 60, negatives included) so step arithmetic can call this
 * directly without pre-normalizing.
 */
export function formatTime(hour: number, minute: number): string {
  const h = ((hour % 24) + 24) % 24
  const m = ((minute % 60) + 60) % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Normalize any time-ish input to a padded `"HH:MM"`, or `undefined` if
 * invalid (the value-level twin of `normalizeISO`).
 */
export function normalizeTime(t: string | undefined): string | undefined {
  if (t === undefined)
    return undefined
  const p = parseTime(t)
  return p === null
    ? undefined
    : formatTime(p.hour, p.minute)
}

/** Is `t` a valid `"HH:MM"` (or `undefined`, which is simply "none")? */
export function isValidTime(t: string | undefined): boolean {
  return t === undefined || normalizeTime(t) !== undefined
}

/**
 * 24h → 12h clock face (en-US): 0 = 12 AM, 12 = 12 PM, 13–23 = 1–11 PM.
 * Out-of-range hours wrap mod 24, so step math can feed it directly.
 */
export function to12h(hour: number): { hour12: number, ampm: AmPm } {
  const h = ((hour % 24) + 24) % 24
  const ampm: AmPm = h < 12
    ? 'AM'
    : 'PM'
  const hour12 = h % 12 === 0
    ? 12
    : h % 12
  return { hour12, ampm }
}

/**
 * 12h clock face → 24h hour; `null` unless `hour12` is a whole 1..12 —
 * the inverse must be as strict as the parser, or `"13 PM"` could exist.
 */
export function from12h(hour12: number, ampm: AmPm): number | null {
  if (!Number.isInteger(hour12) || hour12 < 1 || hour12 > 12)
    return null
  if (ampm === 'AM') {
    return hour12 === 12
      ? 0
      : hour12
  }
  return hour12 === 12
    ? 12
    : hour12 + 12
}

/**
 * Render a `"HH:MM"` string in the 12h en-US form (`"9:05 AM"`); `null`
 * on garbage. Hour unpadded, minute padded, one space before the label.
 */
export function format12h(t: string): string | null {
  const p = parseTime(t)
  if (p === null)
    return null
  const { hour12, ampm } = to12h(p.hour)
  return `${hour12}:${String(p.minute).padStart(2, '0')} ${ampm}`
}

/**
 * Step a valid time by whole minutes, wrapping across midnight in both
 * directions (`"23:59"` + 2 → `"00:01"`, `"00:05"` − 10 → `"23:55"`);
 * `undefined` when `t` isn't parseable.
 */
export function stepTime(t: string, deltaMinutes: number): string | undefined {
  const p = parseTime(t)
  if (p === null)
    return undefined
  const total
    = (((p.hour * 60 + p.minute + deltaMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY)
      % MINUTES_PER_DAY
  return formatTime(Math.floor(total / 60), total % 60)
}

/**
 * Clamp a `minuteStep` prop into a sane stepper step — the documented
 * input policy (the `clampWavy` style in ./progress): NaN/±Infinity → 1,
 * because `Math.round(Infinity)` stays infinite and
 * `stepTime(t, ±Infinity)` formats "NaN:NaN"; finite values round to whole
 * minutes and clamp into [1, 60] (below a minute and above an hour clamp
 * to the bounds). `undefined` takes the default step, 1.
 */
export function clampStepMinutes(minuteStep: number | undefined): number {
  if (minuteStep === undefined || !Number.isFinite(minuteStep))
    return 1
  return Math.min(60, Math.max(1, Math.round(minuteStep)))
}

/**
 * The current local wall-clock time as `"HH:MM"` (the time twin of
 * `todayISO`).
 */
export function nowTime(): string {
  const d = new Date()
  return formatTime(d.getHours(), d.getMinutes())
}
