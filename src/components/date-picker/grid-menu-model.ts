/**
 * Date Picker's month/year dropdown model: the two panes' open and focus flags, the trigger nodes the
 * nav row refs, and the month/year moves that rewrite the grid's shown month.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { ViewRef } from 'nsh'
import type { PickerGridModel } from './grid-model'

import { signal } from 'nsh'
import { clampMonthIndex, normalizeISO } from '../../foundation/calendar'
import { datePickerMonthAvailable, datePickerYears } from './geometry'

export function createGridMenuModel(grid: PickerGridModel) {
  const monthOpen = signal(false)
  const yearOpen = signal(false)
  const monthHost: { node?: ViewRef } = { node: undefined }
  const yearHost: { node?: ViewRef } = { node: undefined }
  // NOTE: a programmatic `focus()` does not deliver `onBlur` on every platform, so the grid leaves
  // explicitly before the focus moves (its keymap must be gone before the next Enter).
  const focusMonthButton = () => {
    grid.gridFocused.set(false)
    monthHost.node?.focus()
  }
  const focusYearButton = () => {
    grid.gridFocused.set(false)
    yearHost.node?.focus()
  }
  const showMonth = (m: number) => {
    grid.showIndex(grid.shown().y * 12 + m, 1)
    monthOpen.set(false)
  }
  const showYear = (y: number) => {
    grid.showIndex(
      clampMonthIndex(
        y * 12 + grid.shown().m,
        normalizeISO(grid.props.min),
        normalizeISO(grid.props.max),
      ),
      1,
    )
    yearOpen.set(false)
  }
  const monthAvailable = (m: number) =>
    datePickerMonthAvailable({
      year: grid.shown().y,
      month: m,
      min: grid.props.min,
      max: grid.props.max,
    })
  const years = () => datePickerYears({ min: grid.props.min, max: grid.props.max })

  const closePanes = () => {
    monthOpen.set(false)
    yearOpen.set(false)
  }
  // NOTE: the shortcut hints use the plain tooltip, not the view `tooltip` prop — the native hint takes
  // Escape while the trigger is focused, before the pane's own binding can close it.
  const monthFocused = signal(false)
  const yearFocused = signal(false)

  return {
    monthOpen,
    yearOpen,
    monthHost,
    yearHost,
    focusMonthButton,
    focusYearButton,
    showMonth,
    showYear,
    monthAvailable,
    years,
    closePanes,
    monthFocused,
    yearFocused,
  }
}

export type PickerGridMenuModel = ReturnType<typeof createGridMenuModel>
