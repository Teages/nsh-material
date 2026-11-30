/**
 * DateRangePicker's month/year dropdown model: the two panes' open flags, the trigger nodes the nav
 * row refs, the focus moves the keyboard table drives, and the month/year jumps that rewrite the
 * shown month.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { ViewRef } from 'nsh'
import type { DateRangePickerModel } from './model'

import { signal } from 'nsh'
import { clampMonthIndex, normalizeISO, parseISODate, todayISO } from '../../foundation/calendar'
import { dateRangeMonthAvailable, dateRangeYears } from './geometry'

export function createRangeMenuModel(grid: DateRangePickerModel) {
  // The a11y table's two dropdown buttons; choosing a row only navigates the shown window.
  const monthOpen = signal(false)
  const yearOpen = signal(false)
  const monthHost: { node?: ViewRef } = { node: undefined }
  const yearHost: { node?: ViewRef } = { node: undefined }
  // The triggers' own focus, so their hints ride a `reveal`-driven Tooltip instead of the view
  // `tooltip` prop: the native hint takes Escape while the trigger is focused, before a pane can close.
  const monthFocused = signal(false)
  const yearFocused = signal(false)
  // NOTE: a programmatic `focus()` does not deliver `onBlur` on every platform, so the grid leaves
  // explicitly before the focus moves.
  const focusMonthButton = () => {
    grid.gridFocused.set(false)
    monthHost.node?.focus()
  }
  const focusYearButton = () => {
    grid.gridFocused.set(false)
    yearHost.node?.focus()
  }
  /** The active day's day-of-month (the dropdowns keep it across months). */
  const dayOfActive = () =>
    parseISODate(grid.activeISO() ?? grid.startDate() ?? grid.endDate() ?? todayISO())?.getDate() ?? 1
  const showMonth = (m: number) => {
    grid.showIndexAt(grid.shown().y * 12 + m, dayOfActive())
    monthOpen.set(false)
  }
  const showYear = (y: number) => {
    grid.showIndexAt(
      clampMonthIndex(y * 12 + grid.shown().m, normalizeISO(grid.props.min), normalizeISO(grid.props.max)),
      dayOfActive(),
    )
    yearOpen.set(false)
  }
  const monthAvailable = (m: number) =>
    dateRangeMonthAvailable({
      year: grid.shown().y,
      month: m,
      min: grid.props.min,
      max: grid.props.max,
    })
  /** Close whichever pane is open (Escape, or a row's own choice). */
  const closePanes = () => {
    monthOpen.set(false)
    yearOpen.set(false)
  }
  const years = (): number[] =>
    dateRangeYears({
      min: grid.props.min,
      max: grid.props.max,
    })

  return {
    monthOpen,
    yearOpen,
    monthHost,
    yearHost,
    monthFocused,
    yearFocused,
    focusMonthButton,
    focusYearButton,
    showMonth,
    showYear,
    closePanes,
    monthAvailable,
    years,
  }
}

export type DateRangeMenuModel = ReturnType<typeof createRangeMenuModel>
