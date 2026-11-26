/**
 * The M3 calendar keyboard table, shared by the date picker's and the date range picker's month grids.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md (§Keyboard
 *   navigation, §Affordance)
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DateRangePicker}.kt
 *
 * NOTE: `foundation/roving-focus.ts` has no calendar movement — its Home/End are the list's first/last
 * item, a calendar's the month's first/last day — so only `rovingFirstIndex`/`rovingLastIndex` and
 * the one-Tab-stop pattern are reused here.
 */

import { keymap } from 'nsh'
import { clampMonthIndex, daysInMonth, isoOf, isSelectableISO, noonDate, parseISODate } from '../../foundation/calendar'
import { rovingFirstIndex, rovingLastIndex } from '../../foundation/roving-focus'

/** The navigation bounds (local ISO dates). */
export interface CalendarBounds {
  min?: string
  max?: string
  disabledDates?: string[]
}

export const CALENDAR_MOVE_KEYS = [
  'left',
  'right',
  'up',
  'down',
  'pageup',
  'pagedown',
  'home',
  'end',
  'shift+pageup',
  'shift+pagedown',
] as const

export type CalendarMoveKey = typeof CALENDAR_MOVE_KEYS[number]

/** The four arrows' day-relative steps (a week is seven days). */
const DAY_STEPS: Readonly<Record<'left' | 'right' | 'up' | 'down', number>> = {
  left: -1,
  right: 1,
  up: -7,
  down: 7,
}

/** A month index as the grid stores it (`year * 12 + month`). */
export function monthIndexOfDate(iso: string): number | undefined {
  const d = parseISODate(iso)
  return d === null
    ? undefined
    : d.getFullYear() * 12 + d.getMonth()
}

export function calendarDayAt(y: number, m: number, index: number): string {
  return isoOf(noonDate(y, m, index + 1))
}

function enabledAt(bounds: CalendarBounds, iso: string): boolean {
  return isSelectableISO(iso, bounds.min, bounds.max, bounds.disabledDates)
}

export function calendarFirstEnabled(bounds: CalendarBounds, y: number, m: number): string | undefined {
  const total = daysInMonth(y, m)
  const index = rovingFirstIndex(total, {
    disabled: i => !enabledAt(bounds, calendarDayAt(y, m, i)),
  })
  return index < 0
    ? undefined
    : calendarDayAt(y, m, index)
}

export function calendarLastEnabled(bounds: CalendarBounds, y: number, m: number): string | undefined {
  const total = daysInMonth(y, m)
  const index = rovingLastIndex(total, {
    disabled: i => !enabledAt(bounds, calendarDayAt(y, m, i)),
  })
  return index < 0
    ? undefined
    : calendarDayAt(y, m, index)
}

/** The enabled day nearest `day` in `y`/`m` (androidx's nearest-selectable-date move). */
export function calendarNearestEnabled(
  bounds: CalendarBounds,
  y: number,
  m: number,
  day: number,
): string | undefined {
  const total = daysInMonth(y, m)
  const wanted = Math.min(Math.max(1, day), total)
  for (let offset = 0; offset < total; offset++) {
    const candidates = offset === 0
      ? [wanted]
      : [wanted - offset, wanted + offset]
    for (const candidate of candidates) {
      if (candidate < 1 || candidate > total)
        continue
      const iso = calendarDayAt(y, m, candidate - 1)
      if (enabledAt(bounds, iso))
        return iso
    }
  }
  return undefined
}

/** The first enabled date `delta` days from `fromISO`, walking day by day and stopping outside [min, max]. */
export function calendarMoveByDays(
  bounds: CalendarBounds,
  fromISO: string,
  delta: number,
): string | undefined {
  const base = parseISODate(fromISO)
  if (base === null)
    return undefined
  for (let step = 1; step <= 400; step++) {
    const iso = isoOf(noonDate(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() + delta * step,
    ))
    if (enabledAt(bounds, iso))
      return iso
    const lo = bounds.min
    const hi = bounds.max
    if ((lo !== undefined && iso < lo) || (hi !== undefined && iso > hi))
      return undefined
  }
  return undefined
}

/** One keyboard step's outcome: where to show and which day to focus. */
export interface CalendarStep {
  /** The month index (`year * 12 + month`) the grid should show. */
  shownIndex: number
  /** The day to focus there (`undefined` when the month has no enabled day). */
  iso?: string
}

/** The movement table applied to one key; `shownIndex` is the month to show afterwards. */
export function calendarStep(
  key: CalendarMoveKey,
  current: { activeISO?: string, shownIndex: number, today: string },
  bounds: CalendarBounds,
): CalendarStep | undefined {
  const base = current.activeISO ?? current.today
  if (key in DAY_STEPS) {
    const iso = calendarMoveByDays(bounds, base, DAY_STEPS[key as keyof typeof DAY_STEPS])
    if (iso === undefined)
      return undefined
    const shownIndex = monthIndexOfDate(iso)
    return shownIndex === undefined
      ? undefined
      : { shownIndex, iso }
  }
  const d = parseISODate(base)
  if (d === null)
    return undefined
  const day = d.getDate()
  if (key === 'pageup' || key === 'pagedown') {
    const shownIndex = clampMonthIndex(
      current.shownIndex + (key === 'pageup'
        ? -1
        : 1),
      bounds.min,
      bounds.max,
    )
    const y = Math.floor(shownIndex / 12)
    const m = ((shownIndex % 12) + 12) % 12
    return {
      shownIndex,
      iso: calendarNearestEnabled(bounds, y, m, day),
    }
  }
  if (key === 'shift+pageup' || key === 'shift+pagedown') {
    const shownIndex = clampMonthIndex(
      (d.getFullYear() + (key === 'shift+pageup'
        ? -1
        : 1)) * 12 + d.getMonth(),
      bounds.min,
      bounds.max,
    )
    const y = Math.floor(shownIndex / 12)
    const m = ((shownIndex % 12) + 12) % 12
    return {
      shownIndex,
      iso: calendarNearestEnabled(bounds, y, m, day),
    }
  }
  const y = Math.floor(current.shownIndex / 12)
  const m = ((current.shownIndex % 12) + 12) % 12
  const iso = key === 'home'
    ? calendarFirstEnabled(bounds, y, m)
    : calendarLastEnabled(bounds, y, m)
  return iso === undefined
    ? undefined
    : { shownIndex: current.shownIndex, iso }
}

/** The callbacks a grid supplies to the bound table. */
export interface CalendarKeyHandlers {
  /** A movement key from `CALENDAR_MOVE_KEYS`. */
  onMove: (key: CalendarMoveKey) => void
  /** Shift+M: move the focus to the month dropdown trigger. */
  onFocusMonth: () => void
  /** Shift+Y: move the focus to the year dropdown trigger. */
  onFocusYear: () => void
  /** Enter: activate the active day with the caller's semantics. */
  onActivate: () => void
}

/**
 * Binds the calendar table (movement keys, Shift+M/Y, Enter) app-wide until the caller unregisters it —
 * the caller scopes it to "a day holds the keyboard focus and no dropdown covers the grid".
 *
 * NOTE: Space is not in the hub's table; a grid that wants it binds it to its own `onActivate`.
 */
export function bindCalendarKeys(handlers: CalendarKeyHandlers): () => void {
  return keymap.bind({
    'left': () => handlers.onMove('left'),
    'right': () => handlers.onMove('right'),
    'up': () => handlers.onMove('up'),
    'down': () => handlers.onMove('down'),
    'pageup': () => handlers.onMove('pageup'),
    'pagedown': () => handlers.onMove('pagedown'),
    'home': () => handlers.onMove('home'),
    'end': () => handlers.onMove('end'),
    'shift+pageup': () => handlers.onMove('shift+pageup'),
    'shift+pagedown': () => handlers.onMove('shift+pagedown'),
    'shift+m': () => handlers.onFocusMonth(),
    'shift+y': () => handlers.onFocusYear(),
    'enter': () => handlers.onActivate(),
  }, { repeat: true })
}

/** The spoken grid hint, so the shortcuts reach screen-reader users (accessibility.md §Affordance). */
export const CALENDAR_GRID_HINT
  = 'Arrow keys move between days. Page Up and Page Down move by month. '
    + 'Home and End jump to the first and last day of the month. '
    + 'Shift + Page Up and Shift + Page Down move by year. '
    + 'Shift + M opens the month list. Shift + Y opens the year list. '
    + 'Enter selects the focused day.'
