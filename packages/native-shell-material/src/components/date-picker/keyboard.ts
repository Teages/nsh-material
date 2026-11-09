/**
 * The M3 calendar keyboard table, shared by the date picker's month grid and
 * the date range picker's month grid — one movement model, one key set. The
 * pure step functions know nothing about signals, so both families drive the
 * same math from their own state.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   accessibility.md §Keyboard navigation (Page up/down = the same date on
 *   the next/previous month, Home/End = the first day of the month, Shift +
 *   Page up/down = the same date the next/previous year, Shift + M/Y = the
 *   month/year list dropdown) and §Affordance for keyboard shortcuts.
 * - .agents/skills/material-3/references/androidx-material3/DatePicker.kt
 *   (the calendar grid's key handling and the month/year move helpers).
 * - .agents/skills/material-3/references/androidx-material3/DateRangePicker.kt
 *   (the range grid shares the same table).
 *
 * Why not `foundation/roving-focus.ts`: its contract is a flat ±1 list whose
 * Home/End are the first/last ITEM. A calendar's Home/End are the month's
 * first/last DAY, Page Up/Down change the month and Shift+Page the year, so
 * the grid keeps its own movement; only `rovingFirstIndex`/`rovingLastIndex`
 * (the first/last enabled day) and the one-Tab-stop `focusable` pattern are
 * reused from that module.
 */

import { keymap } from 'nsh'
import { clampMonthIndex, daysInMonth, isoOf, isSelectableISO, noonDate, parseISODate } from '../../foundation/calendar'
import { rovingFirstIndex, rovingLastIndex } from '../../foundation/roving-focus'

/** The constraints both grids navigate within (local ISO strings). */
export interface CalendarBounds {
  min?: string
  max?: string
  disabledDates?: string[]
}

/** The movement keys of the table (everything but the dropdown/activate keys). */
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

/** The day-relative steps of the four arrows (a week is seven days). */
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

/** The ISO date of `y`/`m`'s day at a zero-based index (the grid's helper). */
export function calendarDayAt(y: number, m: number, index: number): string {
  return isoOf(noonDate(y, m, index + 1))
}

function enabledAt(bounds: CalendarBounds, iso: string): boolean {
  return isSelectableISO(iso, bounds.min, bounds.max, bounds.disabledDates)
}

/** The first enabled day of a month, or `undefined` when none is. */
export function calendarFirstEnabled(bounds: CalendarBounds, y: number, m: number): string | undefined {
  const total = daysInMonth(y, m)
  const index = rovingFirstIndex(total, {
    disabled: i => !enabledAt(bounds, calendarDayAt(y, m, i)),
  })
  return index < 0
    ? undefined
    : calendarDayAt(y, m, index)
}

/** The last enabled day of a month, or `undefined` when none is. */
export function calendarLastEnabled(bounds: CalendarBounds, y: number, m: number): string | undefined {
  const total = daysInMonth(y, m)
  const index = rovingLastIndex(total, {
    disabled: i => !enabledAt(bounds, calendarDayAt(y, m, i)),
  })
  return index < 0
    ? undefined
    : calendarDayAt(y, m, index)
}

/**
 * The enabled day nearest `day` in `y`/`m` — the same date when it is
 * selectable, then outward from it (androidx's "nearest selectable date"
 * move for Page Up/Down and the year jumps).
 */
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

/**
 * The first enabled date `delta` days away from `fromISO` (the arrows): a
 * day at a time so disabled runs are skipped, stopping when the walk leaves
 * `[min, max]` (no further date in that direction is reachable). `undefined`
 * when there is no such day.
 */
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

/**
 * The movement table applied to one key:
 * - Left/Right/Up/Down: one day / one week, skipping disabled days;
 * - Page Up/Down: the same date one month back/forward (clamped into the
 *   bounds, then moved to the nearest enabled day);
 * - Home/End: the shown month's first/last enabled day;
 * - Shift + Page Up/Down: the same date one year back/forward.
 *
 * `current.shownIndex` is the month currently shown; the result's
 * `shownIndex` is what the caller should show afterwards (equal when the key
 * stays in the month).
 */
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
  // Home / End: the shown month's first / last enabled day.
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
 * Binds the M3 calendar table (movement keys, Shift+M/Y, Enter) app-wide for
 * as long as the caller keeps the binding. The caller scopes it to "a day
 * holds the keyboard focus and no dropdown covers the grid" — `keymap` itself
 * is app-wide — and unregisters it with its scope's `cleanup`, exactly like
 * the family-owned bindings this replaces.
 *
 * Space is not in the hub's table; a grid that wants the standard
 * button-activation key binds it to its own `onActivate` (see the range
 * picker's grid).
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

/**
 * The spoken grid hint (date-pickers/accessibility.md §Affordance: the
 * shortcut "should be included in the hint description to be read out by the
 * screen reader"). One string for both grids — the table is the same.
 */
export const CALENDAR_GRID_HINT
  = 'Arrow keys move between days. Page Up and Page Down move by month. '
    + 'Home and End jump to the first and last day of the month. '
    + 'Shift + Page Up and Shift + Page Down move by year. '
    + 'Shift + M opens the month list. Shift + Y opens the year list. '
    + 'Enter selects the focused day.'
