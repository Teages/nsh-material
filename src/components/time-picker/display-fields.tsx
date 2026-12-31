/**
 * The dial's display triple: the hour toggle, the colon separator and the minute toggle — the row
 * both the portrait and the landscape display column start from. It also owns the toggles' nodes:
 * the active field's is the host's initial-focus channel (`activeFieldRef`), reported as it
 * mounts and again on every phase change.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { ViewRef } from 'nsh'
import type { TimePickerModel } from './picker-model'
import type { TimePickerPhase } from './types'

import { effect, Text, untracked, View } from 'nsh'
import { TimePickerDisplayField } from './display-field'

export function TimePickerDisplayFields(props: { model: TimePickerModel }) {
  const m = props.model
  // The toggles' nodes, for a host's initial-focus pass: the ref writes one, and the effect
  // re-reports the active field's whenever the phase moves to it.
  const nodes: Partial<Record<TimePickerPhase, ViewRef>> = {}
  effect(() => {
    const node = nodes[m.phase()]
    if (node)
      untracked(() => m.props.activeFieldRef?.(node))
  })
  const onNode = (field: TimePickerPhase, node: ViewRef) => {
    nodes[field] = node
    if (m.phase() === field)
      m.props.activeFieldRef?.(node)
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <TimePickerDisplayField model={m} field="hour" onNode={onNode} />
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
      <TimePickerDisplayField model={m} field="minute" onNode={onNode} />
    </View>
  )
}
