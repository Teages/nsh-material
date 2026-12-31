/**
 * One pressable number on the dial: a 48×48 target centered on its ring position, the number
 * under the handle in the selected color, its circular pressed ink and its hover/focus layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { DialLabel } from './dial-labels'
import type { TimePickerGesture, TimePickerLabelFocus } from './picker-gesture'
import type { TimePickerModel } from './picker-model'

import { Text, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { stateLayerOpacityFrom } from '../../foundation/token/read'
import { dialLabelSelected } from './dial-labels'
import { DIAL_METRICS } from './dial-math'
import { dialLabelBox, dialLabelFocusRing } from './layout'

export function TimePickerDialLabel(props: {
  model: TimePickerModel
  gesture: TimePickerGesture
  focus: TimePickerLabelFocus
  label: DialLabel
  index: number
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const m = props.model
  const label = props.label
  const item = props.focus.labelProps(props.index)
  const selected = () => dialLabelSelected(label, m.hour(), m.minute(), m.variant())
  const box = DIAL_METRICS.labelBox
  const disabled = () => m.props.disabled === true
  const color = () => m.c()[selected()
    ? 'dialSelected'
    : 'dialUnselected']
  const total = label.phase === 'hour'
    ? (m.is24()
        ? 24
        : 12)
    : 60
  /** AndroidX ClockText's ripple is the 48dp target's 24dp circle. */
  const inkLayer = () => ({
    color: m.dim(color()),
    opacity: stateLayerOpacityFrom(md, 'pressed'),
  })
  const stateFill = (state: 'hover' | 'focus') => ({
    backgroundColor: withAlpha(m.dim(color()), stateLayerOpacityFrom(md, state)),
  })
  return (
    <View
      ref={item.ref}
      role="button"
      disabled={m.props.disabled}
      focusable={!disabled() && props.focus.labelStop(props.index)}
      accessibilityLabel={`${label.phase === 'hour'
        ? 'Hour'
        : 'Minute'} ${label.value} of ${total}`}
      accessibilityState={{
        selected: selected(),
        disabled: m.props.disabled,
      }}
      onFocus={item.onFocus}
      onBlur={item.onBlur}
      onPress={disabled()
        ? undefined
        : ripple.wrapOnPress(() => props.gesture.pressLabel(label))}
      onPressDown={disabled()
        ? undefined
        : (e) => {
            ripple.touchProps.onPressDown(e)
          }}
      onPressUp={disabled()
        ? undefined
        : ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      testID={m.idOf(
        `dial-${label.phase}-${label.value}${label.ring === 'inner'
          ? '-inner'
          : ''}`,
      )}
      style={[
        dialLabelBox(label, m.dialSize(), box),
        {
          borderRadius: box / 2,
          overflow: 'hidden',
        },
      ]}
      hoverStyle={disabled()
        ? undefined
        : stateFill('hover')}
      // The focus layer and the 3dp secondary ring both follow `focus-visible:`:
      // the focus a press leaves behind draws neither.
      focusVisibleStyle={disabled()
        ? undefined
        : {
            ...stateFill('focus'),
            ...dialLabelFocusRing(md),
          }}
    >
      {ripple.ink(inkLayer())}
      <Text
        style={[
          m.tokens.clockDial.labelText.type(),
          {
            color: m.dim(color()),
          },
        ]}
      >
        {label.text}
      </Text>
    </View>
  )
}
