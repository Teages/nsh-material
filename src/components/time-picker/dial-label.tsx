/**
 * One pressable number on the dial: a 48×48 target centered on its ring position, the number
 * under the handle in the selected color.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { DialLabel } from './dial-labels'
import type { TimePickerGesture } from './picker-gesture'
import type { TimePickerModel } from './picker-model'

import { Text, View } from 'nsh'
import { dialLabelSelected } from './dial-labels'
import { DIAL_METRICS } from './dial-math'
import { dialLabelBox } from './layout'

export function TimePickerDialLabel(props: {
  model: TimePickerModel
  gesture: TimePickerGesture
  label: DialLabel
}) {
  const m = props.model
  const label = props.label
  const selected = () => dialLabelSelected(label, m.hour(), m.minute(), m.variant())
  const box = DIAL_METRICS.labelBox
  const total = label.phase === 'hour'
    ? (m.is24()
        ? 24
        : 12)
    : 60
  return (
    <View
      role="button"
      disabled={m.props.disabled}
      accessibilityLabel={`${label.phase === 'hour'
        ? 'Hour'
        : 'Minute'} ${label.value} of ${total}`}
      accessibilityState={{
        selected: selected(),
        disabled: m.props.disabled,
      }}
      onPress={() => props.gesture.pressLabel(label)}
      testID={m.idOf(
        `dial-${label.phase}-${label.value}${label.ring === 'inner'
          ? '-inner'
          : ''}`,
      )}
      style={dialLabelBox(label, m.dialSize(), box)}
    >
      <Text
        style={[
          m.tokens.clockDial.labelText.type(),
          {
            color: m.dim(selected()
              ? m.c().dialSelected
              : m.c().dialUnselected),
          },
        ]}
      >
        {label.text}
      </Text>
    </View>
  )
}
