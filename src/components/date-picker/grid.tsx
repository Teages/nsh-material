/**
 * Date Picker's month grid: the nav row, the month/year menu overlays and the fixed 6-week grid body
 * both pickers share.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { DatePickerTokenContract } from './tokens'
import type { PickerGridProps } from './types'

import { Scroll, Text, View } from 'nsh'
import { MONTH_NAMES } from '../../foundation/calendar'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { MENU_LIST_ITEM_HEIGHT } from './data'
import { GridDays } from './grid-days'
import { bindPickerGridKeys } from './grid-keys'
import { createGridMenuModel } from './grid-menu-model'
import { createPickerGridModel } from './grid-model'
import { GridNav } from './grid-nav'
import { GridWeekdays } from './grid-weekdays'
import { CALENDAR_GRID_HINT } from './keyboard'
import { PaneDismiss } from './pane-dismiss'
import { DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS } from './tokens'

export function PickerGrid(props: PickerGridProps) {
  // nsh looks a context up once: bind the tokens in the body (the model takes them as an argument).
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const md = useMaterialTheme()
  const m = createPickerGridModel(props, tokens)
  const menu = createGridMenuModel(m)

  bindPickerGridKeys(m, menu)

  const menuRow = (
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
      onPress={disabled ? undefined : onPress}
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
        opacity: disabled ? 0.38 : 1,
      }}
    >
      <Text
        accessibilityElementsHidden
        style={[
          tokens.docked.menuButton.labelText.type(),
          {
            color: tokens.docked.menuButton.labelText.color(),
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
    <View style={{ flexDirection: 'column' }}>
      <GridNav model={m} menu={menu} />
      {menu.monthOpen()
        ? (
            <Scroll
              role="menu"
              accessibilityLabel="Month list"
              testID={props.testID
                ? `${props.testID}-month-menu`
                : undefined}
              style={{
                height: m.size() * 7,
                backgroundColor: m.menuSurface(),
              }}
            >
              <PaneDismiss onDismiss={menu.closePanes} />
              {MONTH_NAMES.map((name, index) => menuRow(
                name,
                m.shown().m === index,
                !menu.monthAvailable(index),
                () => menu.showMonth(index),
                props.testID
                  ? `${props.testID}-month-item-${index}`
                  : undefined,
              ))}
            </Scroll>
          )
        : menu.yearOpen()
          ? (
              <Scroll
                role="menu"
                accessibilityLabel="Year list"
                testID={props.testID
                  ? `${props.testID}-year-menu`
                  : undefined}
                style={{
                  height: m.size() * 7,
                  backgroundColor: m.menuSurface(),
                }}
              >
                <PaneDismiss onDismiss={menu.closePanes} />
                {menu.years().map(year => menuRow(
                  String(year),
                  m.shown().y === year,
                  false,
                  () => menu.showYear(year),
                  props.testID
                    ? `${props.testID}-year-item-${year}`
                    : undefined,
                ))}
              </Scroll>
            )
          : (
              <View
                role="grid"
                accessibilityHint={CALENDAR_GRID_HINT}
                testID={props.testID
                  ? `${props.testID}-grid`
                  : undefined}
              >
                <GridWeekdays model={m} />
                <GridDays model={m} />
              </View>
            )}
    </View>
  )
}
