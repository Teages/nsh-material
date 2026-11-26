/**
 * The range picker's month and year dropdown triggers: each a button named by its current value, over
 * the panels they open.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DateRangeMenuModel } from './menu-model'
import type { DateRangePickerModel } from './model'
import type { DateRangePickerTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { MONTH_NAMES } from '../../foundation/calendar'
import { hitSlopForTarget } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { MENU_BUTTON_HEIGHT, MENU_BUTTON_SHAPE } from '../date-picker'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

export function RangeMenuTriggers(props: {
  model: DateRangePickerModel
  menu: DateRangeMenuModel
}) {
  // nsh looks a context up once: bind the tokens in the body (the layer's own label rows).
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  const md = useMaterialTheme()
  const m = props.model
  const menu = props.menu

  return (
    <>
      {/* accessibility.md §Labeling elements: each dropdown is a button named by its value. */}
      <View
        ref={(node) => {
          menu.monthHost.node = node
        }}
        role="button"
        focusable
        accessibilityLabel={MONTH_NAMES[m.shown().m]}
        accessibilityState={{
          expanded: menu.monthOpen(),
        }}
        hitSlop={hitSlopForTarget(MENU_BUTTON_HEIGHT, MENU_BUTTON_HEIGHT)}
        tooltip={<Text>Month list (Shift + M)</Text>}
        onPress={() => menu.monthOpen.update(v => !v)}
        testID={m.props.testID
          ? `${m.props.testID}-month`
          : undefined}
        style={{
          height: MENU_BUTTON_HEIGHT,
          borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
          justifyContent: 'center',
          paddingLeft: 12,
          paddingRight: 8,
        }}
      >
        <Text
          accessibilityElementsHidden
          style={[
            tokens.rangeSelection.month.subhead.type(),
            {
              color: tokens.rangeSelection.month.subhead.color(),
            },
          ]}
        >
          {MONTH_NAMES[m.shown().m]}
        </Text>
      </View>
      <View
        ref={(node) => {
          menu.yearHost.node = node
        }}
        role="button"
        focusable
        accessibilityLabel={String(m.shown().y)}
        accessibilityState={{
          expanded: menu.yearOpen(),
        }}
        hitSlop={hitSlopForTarget(MENU_BUTTON_HEIGHT, MENU_BUTTON_HEIGHT)}
        tooltip={<Text>Year list (Shift + Y)</Text>}
        onPress={() => menu.yearOpen.update(v => !v)}
        testID={m.props.testID
          ? `${m.props.testID}-year`
          : undefined}
        style={{
          height: MENU_BUTTON_HEIGHT,
          borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
          justifyContent: 'center',
          paddingLeft: 8,
          paddingRight: 8,
        }}
      >
        <Text
          accessibilityElementsHidden
          style={[
            tokens.rangeSelection.month.subhead.type(),
            {
              color: tokens.rangeSelection.month.subhead.color(),
            },
          ]}
        >
          {m.shown().y}
        </Text>
      </View>
    </>
  )
}
