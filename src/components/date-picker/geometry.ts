/**
 * Date Picker's pure calendar math: the fixed 42-slot month grid, the year menu's range and the month
 * availability test. Values in, values out.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import { clampMonthIndex, daysInMonth, isoOf, noonDate, normalizeISO, parseISODate } from '../../foundation/calendar'

/** A 40/48pt grid slot; `null` = blank (modal), `outside` = a dimmed outside-month label (docked). */
export type DaySlot = { iso: string, day: number, outside: boolean } | null

/** 42 slots: docked mode dims the outside-month days, modal mode pads with blanks (no rows there). */
export function datePickerSlots(input: {
  y: number
  m: number
  /** First day of week: 0 = Sunday, 1 = Monday. */
  startWeekday: number
  /** Docked surfaces dim the outside-month days; the modal grid pads with blanks. */
  docked: boolean
}): DaySlot[] {
  const { y, m, startWeekday, docked } = input
  const firstWeekday = noonDate(y, m, 1).getDay()
  const offset = (firstWeekday - startWeekday + 7) % 7
  const total = daysInMonth(y, m)
  const prevM = m === 0
    ? 11
    : m - 1
  const prevY = m === 0
    ? y - 1
    : y
  const prevDays = daysInMonth(prevY, prevM)
  const nextM = m === 11
    ? 0
    : m + 1
  const nextY = m === 11
    ? y + 1
    : y
  const out: DaySlot[] = []
  for (let i = 0; i < 42; i++) {
    const day = i - offset + 1
    if (day >= 1 && day <= total) {
      out.push({
        iso: isoOf(noonDate(y, m, day)),
        day,
        outside: false,
      })
    }
    else if (docked) {
      const dayInMonth = day < 1
        ? prevDays + day
        : day - total
      const iso
        = day < 1
          ? isoOf(noonDate(prevY, prevM, dayInMonth))
          : isoOf(noonDate(nextY, nextM, dayInMonth))
      out.push({ iso, day: dayInMonth, outside: true })
    }
    else {
      out.push(null)
    }
  }
  return out
}

// DatePickerDefaults.YearRange = 1900..2100 (DatePicker.kt:787); a caller's min/max narrows it.
const YEAR_START = 1900
const YEAR_END = 2100

/** The year menu's bounds: 1900..2100, narrowed by the caller's min/max. */
export function datePickerYearRange(input: {
  min?: string
  max?: string
}): { start: number, end: number } {
  const lo = normalizeISO(input.min)
  const hi = normalizeISO(input.max)
  return {
    start: lo === undefined
      ? YEAR_START
      : Math.max(YEAR_START, parseISODate(lo)!.getFullYear()),
    end: hi === undefined
      ? YEAR_END
      : Math.min(YEAR_END, parseISODate(hi)!.getFullYear()),
  }
}

/** Every year the year menu lists, from {@link datePickerYearRange}. */
export function datePickerYears(input: {
  min?: string
  max?: string
}): number[] {
  const { start, end } = datePickerYearRange(input)
  const out: number[] = []
  for (let y = start; y <= end; y++) out.push(y)
  return out
}

/** Whether a year's month is inside [min, max] (the menu disables the rest). */
export function datePickerMonthAvailable(input: {
  year: number
  month: number
  min?: string
  max?: string
}): boolean {
  const index = input.year * 12 + input.month
  return clampMonthIndex(index, normalizeISO(input.min), normalizeISO(input.max)) === index
}
