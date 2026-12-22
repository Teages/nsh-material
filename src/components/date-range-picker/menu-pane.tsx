/**
 * The range picker's month/year pane: the list that replaces the day grid while a dropdown is open
 * (androidx's year selection), so every row is hit where it draws and the calendar below cannot take
 * the press. Each row only navigates the shown window; the selection is untouched.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md (Docked menu button, "Year selection")
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DateRangePicker}.kt
 */

import type { DatePickerTokenContract } from '../date-picker/tokens'
import type { DateRangeMenuModel } from './menu-model'
import type { DateRangePickerModel } from './model'
import type { DateRangePickerTokenContract } from './tokens'

import { Scroll, Text, View } from 'nsh'
import { MONTH_NAMES } from '../../foundation/calendar'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS, MENU_LIST_ITEM_HEIGHT } from '../date-picker'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

export function RangeMenuPane(props: {
  model: DateRangePickerModel
  menu: DateRangeMenuModel
}) {
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  // The card chrome (and so the pane's surface) is the date picker's modal set, as in dialog-surface.
  const picker = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const md = useMaterialTheme()
  const m = props.model
  const menu = props.menu
  const rows = () => menu.yearOpen()

  const row = (
    label: string,
    selected: boolean,
    disabled: boolean,
    onPress: () => void,
    testID: string | undefined,
  ) => (
    <View
      role="menuitem"
      focusable={!disabled}
      disabled={disabled}
      accessibilityState={{
        selected,
        ...(disabled
          ? { disabled: true }
          : {}),
      }}
      onPress={disabled
        ? undefined
        : onPress}
      testID={testID}
      style={{
        height: MENU_LIST_ITEM_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        paddingRight: 12,
        columnGap: 12,
        backgroundColor: selected
          ? md.sys.color.surfaceVariant()
          : undefined,
        opacity: disabled
          ? 0.38
          : 1,
      }}
    >
      <Text
        accessibilityElementsHidden
        style={[
          tokens.rangeSelection.month.subhead.type(),
          {
            color: tokens.rangeSelection.month.subhead.color(),
            flex: 1,
          },
        ]}
      >
        {label}
      </Text>
      {selected
        ? (
            <View style={{ pointerEvents: 'none' }}>
              <InternalGlyph name="check" size={18} color={md.sys.color.primary()} />
            </View>
          )
        : null}
    </View>
  )

  return (
    <Scroll
      role="menu"
      accessibilityLabel={rows()
        ? 'Year list'
        : 'Month list'}
      testID={m.props.testID
        ? `${m.props.testID}-${rows()
          ? 'year'
          : 'month'}-menu`
        : undefined}
      style={{
        // The grid's own height (the weekday row and the six weeks), so the card does not resize.
        height: m.cellHeight() * 7,
        backgroundColor: picker.modal.container.color(),
      }}
    >
      {menu.monthOpen()
        ? MONTH_NAMES.map((name, index) => row(
            name,
            m.shown().m === index,
            !menu.monthAvailable(index),
            () => menu.showMonth(index),
            m.props.testID
              ? `${m.props.testID}-month-item-${index}`
              : undefined,
          ))
        : null}
      {menu.yearOpen()
        ? menu.years().map(year => row(
            String(year),
            m.shown().y === year,
            false,
            () => menu.showYear(year),
            m.props.testID
              ? `${m.props.testID}-year-item-${year}`
              : undefined,
          ))
        : null}
    </Scroll>
  )
}
