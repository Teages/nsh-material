/**
 * The Date Range Picker's pure calendar math: the fixed six-week month grid and its week rows, the
 * in-range band each row draws, the year menu's range, and the day-press range state machine. Values
 * in, values out.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import { clampMonthIndex, daysInMonth, isoOf, noonDate, normalizeISO, parseISODate } from '../../foundation/calendar'

export const GRID_COLUMNS = 7
/** The modal range grid is a constant six weeks (androidx RangeCalendar). */
const GRID_WEEKS = 6

/** A 40dp day cell payload; `null` = blank slot outside the shown month. */
export type DaySlot = { iso: string, day: number } | null

/** `GRID_WEEKS` × 7 slots for the shown month; blanks pad the weeks so the height stays stable. */
export function daySlots(input: {
  y: number
  m: number
  /** First day of week: 0 = Sunday, 1 = Monday. */
  startWeekday: number
}): DaySlot[] {
  const { y, m, startWeekday } = input
  const firstWeekday = noonDate(y, m, 1).getDay()
  const offset = (firstWeekday - startWeekday + 7) % 7
  const total = daysInMonth(y, m)
  const out: DaySlot[] = []
  for (let i = 0; i < GRID_WEEKS * GRID_COLUMNS; i++) {
    const day = i - offset + 1
    out.push(day >= 1 && day <= total
      ? {
          iso: isoOf(noonDate(y, m, day)),
          day,
        }
      : null)
  }
  return out
}

/** The slots chunked into the grid's week rows. */
export function daySlotWeeks(slots: DaySlot[]): DaySlot[][] {
  const rows: DaySlot[][] = []
  slots.forEach((slot, i) => {
    if (i % GRID_COLUMNS === 0)
      rows.push([])
    rows[rows.length - 1]!.push(slot)
  })
  return rows
}

/**
 * One row's in-range band, in cell widths from the row's start — androidx's `drawRangeBackground`:
 * the row that holds the start runs from that day's CENTRE (so the endpoint circle hides the band's
 * square end), a row inside the range runs the whole row, and the row that holds the end stops at
 * that day's centre. `null` = the row is outside the range.
 */
export interface RangeBand {
  /** The band's left edge (0 = the row's start, 0.5 = the first cell's centre). */
  left: number
  /** The band's right edge (7 = the row's end, 6.5 = the last cell's centre). */
  right: number
}

/** The band one week row draws between `start` and `end`, or `null` for a row outside it. */
export function rangeBandForRow(input: {
  week: DaySlot[]
  start?: string
  end?: string
}): RangeBand | null {
  const { week, start, end } = input
  if (start === undefined || end === undefined)
    return null
  const startCol = week.findIndex(slot => slot?.iso === start)
  const endCol = week.findIndex(slot => slot?.iso === end)
  const inRange = week.some(slot => slot !== null && slot.iso > start && slot.iso < end)
  if (startCol < 0 && endCol < 0 && !inRange)
    return null
  return {
    left: startCol >= 0
      ? startCol + 0.5
      : 0,
    right: endCol >= 0
      ? endCol + 0.5
      : GRID_COLUMNS,
  }
}

// androidx DatePickerDefaults.YearRange = 1900..2100; min/max narrow it.
const YEAR_START = 1900
const YEAR_END = 2100

/** The year menu's bounds: 1900..2100, narrowed by the caller's min/max. */
export function dateRangeYearRange(input: {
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

/** Every year the year menu lists, from {@link dateRangeYearRange}. */
export function dateRangeYears(input: {
  min?: string
  max?: string
}): number[] {
  const { start, end } = dateRangeYearRange(input)
  const out: number[] = []
  for (let y = start; y <= end; y++) out.push(y)
  return out
}

/** Whether a year's month is inside [min, max] (the menu disables the rest). */
export function dateRangeMonthAvailable(input: {
  year: number
  month: number
  min?: string
  max?: string
}): boolean {
  const index = input.year * 12 + input.month
  return clampMonthIndex(index, normalizeISO(input.min), normalizeISO(input.max)) === index
}

/** One press: no start → start; start only → end (earlier restarts, same clears); complete → fresh start. */
export function nextRangeOnDayPress(
  start: string | undefined,
  end: string | undefined,
  iso: string,
): { start?: string, end?: string } {
  if (start === undefined)
    return { start: iso, end: undefined }
  if (end === undefined) {
    if (iso < start)
      return { start: iso, end: undefined } // earlier → restart
    if (iso > start)
      return { start, end: iso } // later → complete
    return { start: undefined, end: undefined } // same → clear
  }
  return { start: iso, end: undefined } // complete → fresh start
}
