/**
 * The dial's selector handle and the selected number redrawn above it — androidx drawSelector's
 * "redraw the selected number" step, without a blend mode.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimePickerModel } from './picker-model'
import type { TimePickerPhase } from './types'

import { Text, View } from 'nsh'
import { dialLabels, dialLabelSelected } from './dial-labels'
import { DIAL_METRICS, dialPoint } from './dial-math'
import { dialLabelBox, dialPointBox } from './layout'

/**
 * The handle sits above every number (pointerEvents none, so a
 * press still reaches the label or the face). The selected glyph is
 * drawn again on top of the circle — androidx drawSelector's
 * "redraw the selected number" step, without a blend mode.
 */
export function TimePickerDialHandle(props: { model: TimePickerModel, phase: TimePickerPhase }) {
  const m = props.model
  const phase = props.phase
  const handleSize = () => m.tokens.clockDial.selector.handle.container.size()
  const point = () => dialPoint(
    phase,
    phase === 'hour'
      ? m.hour()
      : m.minute(),
    m.variant(),
  )
  return (
    <>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          ...dialPointBox(point(), m.dialSize(), handleSize()),
          zIndex: 2,
          pointerEvents: 'none',
          borderRadius: handleSize() / 2,
          backgroundColor: m.dim(m.c().handle),
        }}
      />
      {dialLabels(phase, m.variant()).map(label => (
        <If when={dialLabelSelected(label, m.hour(), m.minute(), m.variant())}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              ...dialLabelBox(label, m.dialSize(), DIAL_METRICS.labelBox),
              zIndex: 3,
              pointerEvents: 'none',
            }}
          >
            <Text
              style={[
                m.tokens.clockDial.labelText.type(),
                {
                  color: m.dim(m.c().dialSelected),
                },
              ]}
            >
              {label.text}
            </Text>
          </View>
        </If>
      ))}
    </>
  )
}
