/**
 * DatePicker's day cell: one enabled calendar day with its own state layers, ripple, today ring and
 * selected fill, named for screen readers by its full date.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md
 *   (§Screen reader verbalizations)
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { DatePickerDateTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { formatLongISO, parseISODate, WEEKDAY_NAMES } from '../../foundation/calendar'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, springTransition, withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { datePickerDayColors, IS_ANDROID } from './data'

/** The day cell's spoken name: the complete date (accessibility.md §Screen reader verbalizations). */
function dayAccessibilityLabel(iso: string): string {
  const d = parseISODate(iso)
  return d === null
    ? iso
    : `${WEEKDAY_NAMES[d.getDay()]}, ${formatLongISO(iso)}`
}

/** One enabled day cell: its own state layers, ripple, today ring and selected fill. */
export function DayCell(props: {
  iso: string
  day: number
  selected: boolean
  today: boolean
  enabled: boolean
  /** The surface's own date group (`comp.datePicker.<docked|modal>.date.*`), never the other's. */
  date: ComponentTokenTree<DatePickerDateTokenContract>
  onChange?: (iso: string) => void
  /** One Tab stop per grid: only the grid's active day is keyboard-focusable. */
  tabStop?: boolean
  ref?: (node: ViewRef) => void
  onFocus?: () => void
  onBlur?: () => void
  testID?: string
}) {
  const ripple = createRipple()
  const date = props.date
  const md = useMaterialTheme()
  const size = () => date.container.width()
  const colors = () =>
    datePickerDayColors(
      { selected: props.selected, today: props.today, disabled: !props.enabled },
      date,
    )

  /** The press feedback's one layer: the cell's pressed row. */
  const inkLayer = () => ({
    color: colors().stateLayer.pressed,
    opacity: date.pressed.stateLayer.opacity(),
  })

  /** A transparent cell gets the layer color at the alpha; the selected fill a pre-blended background. */
  const layered = (alpha: number, color: string): string => {
    const c = colors()
    return c.container === null
      ? withAlpha(color, alpha)
      : blend(c.container, color, alpha)
  }

  return (
    <View
      // TODO(nsh): a ref that is not a function is written back into read-only `props` — remove when fixed.
      ref={node => props.ref?.(node)}
      role="button"
      disabled={!props.enabled}
      focusable={props.tabStop}
      onFocus={props.onFocus}
      onBlur={props.onBlur}
      onPress={props.enabled
        ? () => props.onChange?.(props.iso)
        : undefined}
      accessibilityLabel={dayAccessibilityLabel(props.iso)}
      accessibilityState={{ selected: props.selected, disabled: !props.enabled }}
      hitSlop={hitSlopForTarget(size(), size())}
      testID={props.testID}
      onTouchStart={(e) => {
        if (props.enabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (props.enabled)
          ripple.touchProps.onPressDown(e)
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={ripple.android(inkLayer())}
      style={[
        {
          width: size(),
          height: size(),
          borderRadius: cornerRadiusFrom(md, date.container.shape(), size()),
          borderWidth: colors().outline
            ? date.today.container.outline.width()
            : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          alignItems: 'center',
          justifyContent: 'center',
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
          overflow: 'hidden',
        },
      ]}
      hoverStyle={{
        backgroundColor: layered(date.hover.stateLayer.opacity(), colors().stateLayer.hover),
      }}
      focusStyle={{
        backgroundColor: layered(date.focus.stateLayer.opacity(), colors().stateLayer.focus),
      }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(inkLayer())}
      <Text
        // The cell already carries the full date name, so the bare number must not be a second stop.
        accessibilityElementsHidden
        style={[
          date.labelText.type(),
          { color: colors().content },
        ]}
      >
        {props.day}
      </Text>
    </View>
  )
}
