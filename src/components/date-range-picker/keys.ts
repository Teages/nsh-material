/**
 * DateRangePicker's keyboard input: the calendar movement table bound while a day holds the keyboard
 * focus and no dropdown covers the grid, plus Space activation.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md (§Keyboard
 *   navigation, §Affordance)
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { CalendarMoveKey } from '../date-picker'
import type { DateRangeMenuModel } from './menu-model'
import type { DateRangePickerModel } from './model'

import { cleanup, effect, keymap } from 'nsh'
import { todayISO } from '../../foundation/calendar'
import { bindCalendarKeys, calendarStep } from '../date-picker'

export function bindRangeKeys(grid: DateRangePickerModel, menu: DateRangeMenuModel) {
  const applyCalendarKey = (key: CalendarMoveKey) => {
    const step = calendarStep(
      key,
      {
        activeISO: grid.activeISO() ?? grid.startDate() ?? grid.endDate() ?? todayISO(),
        shownIndex: grid.shownIndex(),
        today: todayISO(),
      },
      grid.boundsOf(),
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

  const activateActive = () => {
    const iso = grid.activeISO()
    if (iso === undefined || !grid.enabledISO(iso))
      return
    grid.pressDay(iso)
  }

  // Escape closes an open pane (the pane replaces the grid, so no overlay owns the key).
  effect(() => {
    if (!menu.monthOpen() && !menu.yearOpen())
      return
    const unbind = keymap.bind('escape', () => menu.closePanes(), { when: 'always' })
    cleanup(unbind)
  })

  // Bound only while a day holds the keyboard focus and no dropdown covers the grid (keymap is app-wide).
  effect(() => {
    if (!grid.gridFocused() || menu.monthOpen() || menu.yearOpen())
      return
    const unbind = bindCalendarKeys({
      onMove: applyCalendarKey,
      onFocusMonth: menu.focusMonthButton,
      onFocusYear: menu.focusYearButton,
      onActivate: activateActive,
    })
    cleanup(unbind)
    // NOTE: Space is not in the hub's table, but it is the standard activation key.
    const unbindSpace = keymap.bind('space', () => activateActive())
    cleanup(unbindSpace)
  })
}
