/**
 * Date Picker's keyboard input: the calendar movement table bound while a day holds the focus and no
 * dropdown covers the grid, plus the active day's activation.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md (§Keyboard
 *   navigation, §Affordance)
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { PickerGridMenuModel } from './grid-menu-model'
import type { PickerGridModel } from './grid-model'
import type { CalendarMoveKey } from './keyboard'

import { cleanup, effect } from 'nsh'
import { todayISO } from '../../foundation/calendar'
import { bindCalendarKeys, calendarStep } from './keyboard'

export function bindPickerGridKeys(grid: PickerGridModel, menu: PickerGridMenuModel) {
  const applyCalendarKey = (key: CalendarMoveKey) => {
    const step = calendarStep(
      key,
      {
        activeISO: grid.activeISO() ?? grid.selected() ?? todayISO(),
        shownIndex: grid.shownIndex(),
        today: todayISO(),
      },
      grid.navBounds(),
    )
    if (step === undefined)
      return
    if (step.shownIndex !== grid.shownIndex()) {
      grid.shown.set({
        y: Math.floor(step.shownIndex / 12),
        m: ((step.shownIndex % 12) + 12) % 12,
      })
    }
    if (step.iso !== undefined) {
      grid.activeISO.set(step.iso)
      grid.focusISO(step.iso)
    }
  }
  const activateDay = () => {
    const iso = grid.activeISO()
    if (iso === undefined || !grid.isEnabled(iso))
      return
    grid.props.onChange?.(iso)
    grid.props.onActivate?.(iso)
  }

  // Bound only while a day holds the keyboard focus (keymap is app-wide) and no dropdown covers the grid.
  effect(() => {
    if (!grid.gridFocused() || menu.monthOpen() || menu.yearOpen())
      return
    const unbind = bindCalendarKeys({
      onMove: applyCalendarKey,
      onFocusMonth: menu.focusMonthButton,
      onFocusYear: menu.focusYearButton,
      onActivate: activateDay,
    })
    cleanup(unbind)
  })
}
