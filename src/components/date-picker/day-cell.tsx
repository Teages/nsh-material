/**
 * DatePicker's day cell: one enabled calendar day with its own state layers, ripple, today ring and
 * selected fill, named for screen readers by its full date.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md
 *   (§Screen reader verbalizations)
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { ViewRef, ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DatePickerDateTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { formatLongISO, parseISODate, WEEKDAY_NAMES } from '../../foundation/calendar'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, springTransition, withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { datePickerDayColors } from './data'

/** The day cell's spoken name: the complete date (accessibility.md §Screen reader verbalizations). */
function dayAccessibilityLabel(iso: string): string {
  const d = parseISODate(iso)
  return d === null
    ? iso
    : `${WEEKDAY_NAMES[d.getDay()]}, ${formatLongISO(iso)}`
}

/** NOTE: no date-picker `focus.indicator` row exists; the ring reads the sys rows. */
function dateCellFocusRing(md: BaseTheme): ViewStyle {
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
        ? ripple.wrapOnPress(() => props.onChange?.(props.iso))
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
          // NOTE: no `overflow: hidden` here — a host that clips cuts its own web
          // `hitSlop`; the ink draws in its own clipped overlay below.
        },
      ]}
      hoverStyle={{
        backgroundColor: layered(date.hover.stateLayer.opacity(), colors().stateLayer.hover),
      }}
      // The layer and the 3dp secondary ring both follow `focus-visible:`: the focus a
      // press leaves behind draws neither.
      focusVisibleStyle={{
        backgroundColor: layered(date.focus.stateLayer.opacity(), colors().stateLayer.focus),
        ...dateCellFocusRing(md),
      }}
    >
      {ripple.ink(inkLayer(), {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: cornerRadiusFrom(md, date.container.shape(), size()),
        overflow: 'hidden',
        pointerEvents: 'none',
      })}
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
