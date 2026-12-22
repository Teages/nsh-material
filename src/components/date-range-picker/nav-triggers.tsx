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

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DatePickerTokenContract } from '../date-picker/tokens'
import type { DateRangeMenuModel } from './menu-model'
import type { DateRangePickerModel } from './model'
import type { DateRangePickerTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { MONTH_NAMES } from '../../foundation/calendar'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { hitSlopForTarget, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import {
  DATE_PICKER_TOKEN_NAME,
  DATE_PICKER_TOKENS,
  MENU_BUTTON_HEIGHT,
  MENU_BUTTON_SHAPE,
  MENU_ICON_SPACING,
} from '../date-picker'
import { Tooltip } from '../tooltip'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

/** NOTE: no date-range-picker `focus.indicator` row exists; the ring reads the sys rows. */
function menuButtonFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The month/year trigger's keyboard focus: neither set publishes `menu-button.focus` rows, so the
 * spec's `menu-button.focus.state-layer` reads the sys on-surface-variant color at the sys focus
 * opacity, and the ring the sys rows.
 */
function menuButtonFocusStyle(md: BaseTheme): ViewStyle {
  return {
    backgroundColor: withAlpha(
      md.sys.color.onSurfaceVariant(),
      md.sys.state.focus.stateLayerOpacity(),
    ),
    ...menuButtonFocusRing(md),
  }
}

export function RangeMenuTriggers(props: {
  model: DateRangePickerModel
  menu: DateRangeMenuModel
}) {
  // nsh looks a context up once: bind the tokens in the body (the layer's own label rows).
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  // The menu-button icon rows are the hub's docked date-picker set (the range picker republishes
  // only its own rows; the dialog already reads the picker's card chrome the same way).
  const picker = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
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
          focusVisibleStyle={menuButtonFocusStyle(md)}
          style={{
            height: MENU_BUTTON_HEIGHT,
            borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: MENU_ICON_SPACING,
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
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              pointerEvents: 'none',
              transform: [
                {
                  rotate: menu.monthOpen()
                    ? '180deg'
                    : '0deg',
                },
              ],
            }}
          >
            <InternalGlyph
              name="arrow-drop-down"
              size={picker.docked.menuButton.icon.size()}
              color={picker.docked.menuButton.icon.color() as string}
            />
          </View>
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
          focusVisibleStyle={menuButtonFocusStyle(md)}
          style={{
            height: MENU_BUTTON_HEIGHT,
            borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: MENU_ICON_SPACING,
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
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              pointerEvents: 'none',
              transform: [
                {
                  rotate: menu.yearOpen()
                    ? '180deg'
                    : '0deg',
                },
              ],
            }}
          >
            <InternalGlyph
              name="arrow-drop-down"
              size={picker.docked.menuButton.icon.size()}
              color={picker.docked.menuButton.icon.color() as string}
            />
          </View>
        </View>
      </Tooltip>
    </>
  )
}
