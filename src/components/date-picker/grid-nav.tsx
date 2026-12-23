/**
 * Date Picker's grid navigation row: the month and year dropdown triggers (each named by its value)
 * and the previous/next month arrows.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { PickerGridMenuModel } from './grid-menu-model'
import type { PickerGridModel } from './grid-model'
import type { DatePickerTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { MONTH_NAMES } from '../../foundation/calendar'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { hitSlopForTarget, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { IconButton } from '../button'
import { Tooltip } from '../tooltip'
import { MENU_BUTTON_HEIGHT, MENU_BUTTON_SHAPE, MENU_ICON_SPACING, NAV_TARGET_STYLE } from './data'
import { DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS } from './tokens'

/** NOTE: no date-picker `focus.indicator` row exists; the ring reads the sys rows. */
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
 * The month/year dropdown's keyboard focus: the hub publishes no `menu-button.focus` rows, so the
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

export function GridNav(props: { model: PickerGridModel, menu: PickerGridMenuModel }) {
  // nsh looks a context up once: bind the tokens in the body (the layer's own label rows).
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const md = useMaterialTheme()
  const m = props.model
  const menu = props.menu
  const prevIcon = <InternalGlyph name="chevron-left" />
  const nextIcon = <InternalGlyph name="chevron-right" />

  return (
    <View style={{
      height: m.navHeight(),
      flexDirection: 'row',
      alignItems: 'center',
    }}
    >
      {/* accessibility.md §Labeling elements: each dropdown is a button named by its value. */}
      <View class="relative" style={{ flex: 1, flexDirection: 'row', zIndex: 30 }}>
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
              if (menu.yearOpen())
                return
              menu.yearOpen.set(false)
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
              // specs.md docked menu: the other menu button is disabled.
              opacity: menu.yearOpen()
                ? 0.38
                : 1,
            }}
          >
            <Text
              accessibilityElementsHidden
              style={[
                tokens.docked.menuButton.labelText.type(),
                {
                  color: tokens.docked.menuButton.labelText.color(),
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
                size={tokens.docked.menuButton.icon.size()}
                color={tokens.docked.menuButton.icon.color() as string}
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
              menu.monthOpen.set(false)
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
                tokens.docked.menuButton.labelText.type(),
                {
                  color: tokens.docked.menuButton.labelText.color(),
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
                size={tokens.docked.menuButton.icon.size()}
                color={tokens.docked.menuButton.icon.color() as string}
              />
            </View>
          </View>
        </Tooltip>
      </View>
      <IconButton
        ref={node => (m.navPrevHost.node = node)}
        variant="standard"
        icon={prevIcon}
        accessibilityLabel="Previous month"
        tooltip="Previous month (Page Up)"
        focusable
        disabled={m.atStart() || menu.monthOpen() || menu.yearOpen()}
        onPress={() => m.stepMonth(-1)}
        testID={m.props.testID
          ? `${m.props.testID}-prev`
          : undefined}
        style={NAV_TARGET_STYLE}
      />
      <IconButton
        variant="standard"
        icon={nextIcon}
        accessibilityLabel="Next month"
        tooltip="Next month (Page Down)"
        focusable
        disabled={m.atEnd() || menu.monthOpen() || menu.yearOpen()}
        onPress={() => m.stepMonth(1)}
        testID={m.props.testID
          ? `${m.props.testID}-next`
          : undefined}
        style={NAV_TARGET_STYLE}
      />
    </View>
  )
}
