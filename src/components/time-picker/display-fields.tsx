/**
 * The dial's display triple: hour field, colon separator and minute field — the row both the
 * portrait and the landscape display column start from.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimePickerFields } from './field-model'
import type { TimePickerModel } from './picker-model'

import { Text, View } from 'nsh'
import { TimePickerDisplayField } from './display-field'

export function TimePickerDisplayFields(props: {
  model: TimePickerModel
  fields: TimePickerFields
}) {
  const m = props.model
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <TimePickerDisplayField model={m} fields={props.fields} field="hour" />
      <View
        testID={m.idOf('separator')}
        style={{ width: m.m().sepW, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text
          style={[
            m.tokens.timeSelector.separator.type(),
            {
              textAlign: 'center',
              color: m.dim(m.c().inputSeparator),
            },
          ]}
        >
          :
        </Text>
      </View>
      <TimePickerDisplayField model={m} fields={props.fields} field="minute" />
    </View>
  )
}
