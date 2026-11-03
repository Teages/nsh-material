/**
 * Shared date-math layer for the nsh MD3 date pickers: strict local-calendar
 * arithmetic over ISO `"YYYY-MM-DD"` strings, pinned to noon so a DST shift
 * can never roll a date across midnight. This module is INTERNAL — the
 * barrel (./index) does not export it; ./date-picker re-exports the public
 * surface (`parseISODate`, `isoOf`, `isLeapYear`, `daysInMonth`, `todayISO`,
 * `formatLongISO`) and both pickers import the rest from here, so the two
 * grids can never drift apart (they used to mirror these helpers).
 *
 * The API speaks **local calendar dates as ISO strings**: `"YYYY-MM-DD"`,
 * no time component, no timezone. `undefined` means "no selection".
 *
 * NEVER turn one of these strings into a `Date` with
 * `new Date("YYYY-MM-DD")` — that form parses as **UTC midnight**, which
 * is the previous/next local day in half the world's timezones. Parse with
 * `parseISODate` (splits the string) and format with `isoOf` (pads). Range
 * checks (`min`, `max`, membership in `disabledDates`) are lexicographic on
 * the normalized zero-padded strings — exactly chronological order for ISO
 * dates — and inputs are normalized through parse→format first, so even a
 * sloppy `"2024-3-5"` behaves. Garbage strings fail validation and are
 * treated as "no selection" / fall back to today for the shown month.
 *
 * "Garbage" is strict: `parseISODate` rejects not just malformed strings
 * but real-calendar impossibilities (`"2023-02-29"`, `"2024-13-01"`,
 * `"2024-00-00"`) — JS would silently auto-roll those (`new Date(2023, 1,
 * 29)` is March 1st), so the parser range-checks month and day first and
 * then verifies the constructed date round-trips to the very numbers it
 * parsed. Years 0–99 are honored literally too: `new Date(y, …)` maps them
 * to 1900+y, so construction goes through `setFullYear` (`noonDate`), and
 * `isoOf` zero-pads the year (`0999-03-05`) to keep the lexicographic
 * comparisons meaningful.
 *
 * Conventions (documented approximations): en-US month/weekday names and
 * the `"March 14, 2024"` long format; `startWeekday: 0` = Sunday-first
 * (default), `1` = Monday-first.
 */

/** Lenient ISO shape: 4-digit year, 1–2 digit month/day (normalized later). */
const ISO_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/

/**
 * A local `Date` for calendar `y`/`m`(0-based)/`d` pinned to noon. Built as
 * day 1 → `setFullYear(y)` → `setDate(d)` so years 0–99 are taken literally
 * (`new Date(y, …)` would map them to 1900+y) and a Feb 29 can never roll
 * into March: by the time `d` is set, the year already admits it. Callers
 * must pass a `d` valid for `y`/`m` (the parser pre-validates).
 */
export function noonDate(y: number, m: number, d: number): Date {
  const date = new Date(2000, m, 1, 12) // anchor year outside 0..99
  date.setFullYear(y)
  date.setDate(d)
  return date
}

/**
 * Parse `"YYYY-MM-DD"` into a local Date at fixed noon; `null` if malformed
 * OR not a real calendar date (`"2023-02-29"`, `"2024-13-01"`, `"2024-00-00"`).
 * Splitting the string is deliberate — `new Date(iso)` would parse as UTC —
 * and the numeric range check is too: JS auto-rolls out-of-range fields
 * (`new Date(2023, 1, 29)` is March 1st), so only an explicit check (plus a
 * construct-and-roundtrip verification) honors the "null on garbage"
 * contract.
 */
export function parseISODate(iso: string): Date | null {
  const match = ISO_RE.exec(iso)
  if (match === null)
    return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  if (m < 1 || m > 12)
    return null
  if (d < 1 || d > daysInMonth(y, m - 1))
    return null
  const date = noonDate(y, m - 1, d)
  // Belt and braces: the constructed date must round-trip to the parsed
  // numbers (guards against any engine quirk silently shifting fields).
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return null
  }
  return date
}

/**
 * Format a local Date as zero-padded `"YYYY-MM-DD"` (reads local fields).
 * The year pads to 4 digits so year 999 formats `"0999-03-05"`, keeping the
 * lexicographic min/max comparisons chronological.
 */
export function isoOf(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Gregorian leap-year rule from the local calendar (1900 no, 2000 yes). */
export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
}

/** Days in a month; `month` is 0-based (0 = January). */
export function daysInMonth(year: number, month: number): number {
  const LONG = [
    31,
    0,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]
  if (month === 1) {
    return isLeapYear(year)
      ? 29
      : 28
  }
  return LONG[month]
}

/** Today as a local ISO date string. */
export function todayISO(): string {
  return isoOf(new Date())
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const

/**
 * One letter per weekday, Sunday-first (rotated by `startWeekday` for the
 * grid's header row). Two of the seven are "T"/"S" pairs — the full
 * `WEEKDAY_NAMES` carries the distinction for a11y labels.
 */
export const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const

/** Long en-US format for a normalized ISO string, e.g. `"March 14, 2024"`. */
export function formatLongISO(iso: string): string {
  const d = parseISODate(iso)
  if (d === null)
    return iso
  return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

/** Normalize any ISO-ish input to a padded string, or `undefined` if invalid. */
export function normalizeISO(iso: string | undefined): string | undefined {
  if (iso === undefined)
    return undefined
  const d = parseISODate(iso)
  return d === null
    ? undefined
    : isoOf(d)
}

/**
 * `year * 12 + month` — one number per month, so navigation is plain integer
 * addition and the December→January year rollover is automatic.
 */
export function monthIndexOf(iso: string): number {
  const d = parseISODate(iso)
  if (d === null)
    return 0
  return d.getFullYear() * 12 + d.getMonth()
}

/**
 * Clamp a month index into [`lo`, `hi`] (either bound optional, as
 * normalized ISO strings); navigation and shown-month syncs share this.
 */
export function clampMonthIndex(idx: number, lo: string | undefined, hi: string | undefined): number {
  if (lo !== undefined)
    idx = Math.max(idx, monthIndexOf(lo))
  if (hi !== undefined)
    idx = Math.min(idx, monthIndexOf(hi))
  return idx
}

/**
 * Is `iso` selectable under `min`/`max`/`disabledDates` (all optional, all
 * normalized before comparing)? Lexicographic order is chronological for
 * zero-padded ISO dates. Shared by the grids' day gating and the dialog's
 * confirm-time draft validation.
 */
export function isSelectableISO(
  iso: string,
  min: string | undefined,
  max: string | undefined,
  disabledDates: string[] | undefined,
): boolean {
  const lo = normalizeISO(min)
  if (lo !== undefined && iso < lo)
    return false
  const hi = normalizeISO(max)
  if (hi !== undefined && iso > hi)
    return false
  return !(disabledDates ?? []).some(d => normalizeISO(d) === iso)
}
