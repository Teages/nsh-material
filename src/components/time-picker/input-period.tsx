/**
 * TimeInput's AM/PM segment: the two-half radio column beside the filled fields, with its own ink
 * ripple and per-selection state layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { AmPm } from '../../foundation/time'
import type { TimeInputModel } from './input-model'

import { Text, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import {
  DISABLED_CONTENT_OPACITY,
  DISABLED_OUTLINE_OPACITY,
  PERIOD_GAP,
} from './constants'

/** The input mode's period selector: a 1dp-outlined column of two `role="radio"` halves. */
export function TimeInputPeriod(props: { model: TimeInputModel }) {
  const md = useMaterialTheme()
  const m = props.model
  const pcs = () => m.pcs()
  const periodRadius = () => cornerRadiusFrom(md, m.pm().periodShape, m.pm().periodH)
  const innerRadius = () => Math.max(0, periodRadius() - m.tokens.periodSelector.outline.width())
  const periodHalfHeight = () => m.pm().periodH / 2

  // The period selector halves are the ripple hosts — one stable ink per half.
  const ripples: Record<AmPm, ReturnType<typeof createRipple>> = {
    AM: createRipple(),
    PM: createRipple(),
  }

  /** One AM/PM half: `role="radio"`, ink ripple, per-selection state layers. */
  const renderPeriodHalf = (half: AmPm) => {
    const selected = () => m.ampm() === half
    // The state layers carry the LABEL color of their own selection.
    const layer = () =>
      selected()
        ? pcs().inputPeriodSelectedLabel
        : pcs().inputPeriodUnselectedLabel
    /** The press feedback's one layer: this half's label at the pressed rate. */
    const inkLayer = () => ({
      color: layer(),
      opacity: stateLayerOpacityFrom(md, 'pressed'),
    })
    const container = () =>
      selected()
        ? pcs().inputPeriodSelectedContainer
        : pcs().inputPeriodUnselectedContainer
    const layerBackground = (alpha: number) =>
      container() === null
        ? withAlpha(layer(), alpha)
        : blend(container() as string, layer(), alpha)
    const labelColor = () =>
      m.props.disabled
        ? withAlpha(pcs().inputPeriodUnselectedLabel, DISABLED_CONTENT_OPACITY)
        : selected()
          ? pcs().inputPeriodSelectedLabel
          : pcs().inputPeriodUnselectedLabel
    /** The outer edge of this half rounds with the selector (minus its border). */
    const corners = (): ViewStyle => half === 'AM'
      ? {
          borderTopLeftRadius: innerRadius(),
          borderTopRightRadius: innerRadius(),
        }
      : {
          borderBottomLeftRadius: innerRadius(),
          borderBottomRightRadius: innerRadius(),
        }
    const ripple = ripples[half]
    return (
      <View
        role="radio"
        disabled={m.props.disabled}
        accessibilityState={{
          checked: selected(),
          disabled: m.props.disabled,
        }}
        accessibilityLabel={half}
        hitSlop={hitSlopForTarget(m.pm().periodW, periodHalfHeight())}
        onPress={
          m.props.disabled
            ? undefined
            : ripple.wrapOnPress(() => {
                m.ampm.set(half)
                m.commit()
              })
        }
        testID={m.props.testID
          ? `${m.props.testID}-ampm-${half}`
          : undefined}
        onTouchStart={(e) => {
          if (!m.props.disabled)
            ripple.touchProps.onTouchStart(e)
        }}
        onPressDown={(e) => {
          if (!m.props.disabled)
            ripple.touchProps.onPressDown(e)
        }}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: container() ?? undefined,
          ...corners(),
        }}
        hoverStyle={
          m.props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'hover')),
              }
        }
        focusStyle={
          m.props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'focus')),
              }
        }
      >
        {/* The pressed ink, clipped by this half's rounded frame. */}
        {ripple.ink(inkLayer(), {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          ...corners(),
        })}
        <Text style={[
          m.tokens.periodSelector.labelText.type(),
          {
            color: labelColor(),
          },
        ]}
        >
          {half}
        </Text>
      </View>
    )
  }

  return (
    <View
      testID={m.props.testID
        ? `${m.props.testID}-ampm`
        : undefined}
      role="radiogroup"
      accessibilityLabel="AM or PM"
      style={{
        width: m.pm().periodW,
        height: m.pm().periodH,
        borderRadius: periodRadius(),
        borderWidth: m.tokens.periodSelector.outline.width(),
        borderColor: m.props.disabled
          ? withAlpha(pcs().inputPeriodOutline, DISABLED_OUTLINE_OPACITY)
          : pcs().inputPeriodOutline,
        marginLeft: PERIOD_GAP,
        flexDirection: 'column',
      }}
    >
      {renderPeriodHalf('AM')}
      <View
        style={{
          height: m.tokens.periodSelector.outline.width(),
          backgroundColor: m.props.disabled
            ? withAlpha(pcs().inputPeriodOutline, DISABLED_OUTLINE_OPACITY)
            : pcs().inputPeriodOutline,
        }}
      />
      {renderPeriodHalf('PM')}
    </View>
  )
}
