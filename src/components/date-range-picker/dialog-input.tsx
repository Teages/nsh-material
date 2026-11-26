/**
 * The modal range picker's manual-entry layer: the start and end MM/DD/YYYY fields, each showing the
 * draft, its own error or the range's cross-field error, and reporting focus for the Enter commit.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DateRangePicker,DateRangeInput,DateInput,DatePicker}.kt
 */

import type { JSX } from 'nsh'
import type { RangeDraftModel } from './draft-model'

import { View } from 'nsh'
import { GRID_HORIZONTAL_PADDING } from '../date-picker'
import { TextField } from '../text-field'

export function RangeDateFields(props: {
  model: RangeDraftModel
  testID?: string
}) {
  const m = props.model

  const field = (which: 'start' | 'end'): JSX.Element => {
    const state = which === 'start'
      ? m.startInput
      : m.endInput
    const label = which === 'start'
      ? 'Start date'
      : 'End date'
    return (
      <TextField
        variant="outlined"
        label={label}
        // accessibility.md §Labeling elements: the label names the purpose, the pattern the format
        // (androidx composes "{label}, {pattern}").
        accessibilityLabel={`${label}, MM/DD/YYYY`}
        placeholder="MM/DD/YYYY"
        value={state.text()}
        onChange={({ value: raw }) => state.setText(raw)}
        error={(which === 'start'
          ? m.startError()
          : m.endError()) != null}
        supportingText={(which === 'start'
          ? m.startError()
          : m.endError()) ?? 'MM/DD/YYYY'}
        onFocusChange={(focused) => {
          if (which === 'start')
            m.startFocused.set(focused)
          else m.endFocused.set(focused)
          if (!focused) {
            if (which === 'start')
              m.commitStart()
            else m.commitEnd()
          }
        }}
        testID={props.testID
          ? `${props.testID}-${which}-input`
          : undefined}
      />
    )
  }

  return (
    <View
      style={{
        flexDirection: 'row',
        columnGap: 8,
        paddingLeft: GRID_HORIZONTAL_PADDING,
        paddingRight: GRID_HORIZONTAL_PADDING,
        paddingBottom: 8,
      }}
    >
      <View style={{ flex: 1 }}>{field('start')}</View>
      <View style={{ flex: 1 }}>{field('end')}</View>
    </View>
  )
}
