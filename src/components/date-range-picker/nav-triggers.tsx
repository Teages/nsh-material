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
import { Tooltip } from '../tooltip'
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
      <Tooltip label="Month list (Shift + M)" wrapper="neutral" reveal={menu.monthFocused()}>
        <View
          ref={(node) => {
            menu.monthHost.node = node
          }}
          role="button"
          focusable={!menu.yearOpen()}
          disabled={menu.yearOpen()}
          accessibilityLabel={MONTH_NAMES[m.shown().m]}
          accessibilityState={{
            expanded: menu.monthOpen(),
            disabled: menu.yearOpen(),
          }}
          hitSlop={hitSlopForTarget(MENU_BUTTON_HEIGHT, MENU_BUTTON_HEIGHT)}
          onFocus={() => menu.monthFocused.set(true)}
          onBlur={() => menu.monthFocused.set(false)}
          onPress={() => {
          // specs.md: the open pane's sibling menu button is disabled while a list shows.
            if (menu.yearOpen())
              return
            menu.monthOpen.update(v => !v)
          }}
          testID={m.props.testID
            ? `${m.props.testID}-month`
            : undefined}
          style={{
            height: MENU_BUTTON_HEIGHT,
            borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
            justifyContent: 'center',
            paddingLeft: 12,
            paddingRight: 8,
            opacity: menu.yearOpen()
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
              },
            ]}
          >
            {MONTH_NAMES[m.shown().m]}
          </Text>
        </View>
      </Tooltip>
      <Tooltip label="Year list (Shift + Y)" wrapper="neutral" reveal={menu.yearFocused()}>
        <View
          ref={(node) => {
            menu.yearHost.node = node
          }}
          role="button"
          focusable={!menu.monthOpen()}
          disabled={menu.monthOpen()}
          accessibilityLabel={String(m.shown().y)}
          accessibilityState={{
            expanded: menu.yearOpen(),
            disabled: menu.monthOpen(),
          }}
          hitSlop={hitSlopForTarget(MENU_BUTTON_HEIGHT, MENU_BUTTON_HEIGHT)}
          onFocus={() => menu.yearFocused.set(true)}
          onBlur={() => menu.yearFocused.set(false)}
          onPress={() => {
            if (menu.monthOpen())
              return
            menu.yearOpen.update(v => !v)
          }}
          testID={m.props.testID
            ? `${m.props.testID}-year`
            : undefined}
          style={{
            height: MENU_BUTTON_HEIGHT,
            borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
            justifyContent: 'center',
            paddingLeft: 8,
            paddingRight: 8,
            opacity: menu.monthOpen()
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
              },
            ]}
          >
            {m.shown().y}
          </Text>
        </View>
      </Tooltip>
    </>
  )
}
