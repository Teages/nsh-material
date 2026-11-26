/**
 * The range picker's two in-place dropdown panels: the month list and the year list, each row a menu
 * item that only navigates the shown window.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DateRangeMenuModel } from './menu-model'
import type { DateRangePickerModel } from './model'

import { MONTH_NAMES } from '../../foundation/calendar'
import { Menu, MenuItem } from '../menu'

/** The dropdown panels' ceiling (the date picker's in-place menus use the same). */
const MENU_MAX_HEIGHT = 320

export function RangeMenus(props: {
  model: DateRangePickerModel
  menu: DateRangeMenuModel
}) {
  const m = props.model
  const menu = props.menu

  return (
    <>
      {/* In-place panels, as androidx's year picker: an anchored Overlay's rows are not pointer-pressable. */}
      <Menu
        open={menu.monthOpen()}
        onDismiss={() => menu.monthOpen.set(false)}
        scrollable
        maxHeight={MENU_MAX_HEIGHT}
        testID={m.props.testID
          ? `${m.props.testID}-month-menu`
          : undefined}
      >
        {MONTH_NAMES.map((name, index) => (
          <MenuItem
            label={name}
            selected={m.shown().m === index}
            disabled={!menu.monthAvailable(index)}
            onPress={() => menu.showMonth(index)}
            testID={m.props.testID
              ? `${m.props.testID}-month-item-${index}`
              : undefined}
          />
        ))}
      </Menu>
      <Menu
        open={menu.yearOpen()}
        onDismiss={() => menu.yearOpen.set(false)}
        scrollable
        maxHeight={MENU_MAX_HEIGHT}
        testID={m.props.testID
          ? `${m.props.testID}-year-menu`
          : undefined}
      >
        {menu.yearOpen()
          ? menu.years().map(year => (
              <MenuItem
                label={String(year)}
                selected={m.shown().y === year}
                onPress={() => menu.showYear(year)}
                testID={m.props.testID
                  ? `${m.props.testID}-year-item-${year}`
                  : undefined}
              />
            ))
          : null}
      </Menu>
    </>
  )
}
