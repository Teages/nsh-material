/**
 * Date Picker's weekday header: one full-name column header per letter, each with its tooltip.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { PickerGridModel } from './grid-model'

import { Text, View } from 'nsh'
import { WEEKDAY_LETTERS, WEEKDAY_NAMES } from '../../foundation/calendar'
import { Tooltip } from '../tooltip'

export function GridWeekdays(props: { model: PickerGridModel }) {
  const m = props.model
  return (
    <View role="row" style={{ flexDirection: 'row' }}>
      {WEEKDAY_LETTERS.map((_, i) => (
        <Tooltip
          label={WEEKDAY_NAMES[(i + m.start()) % 7]}
          caret="below"
          wrapper="neutral"
        >
          <View
            role="columnheader"
            accessibilityLabel={WEEKDAY_NAMES[(i + m.start()) % 7]}
            style={{
              width: m.size(),
              height: m.size(),
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              // The header's name is the full weekday, so the bare letter is not a second stop.
              accessibilityElementsHidden
              style={[
                m.weekdays.labelText.type(),
                {
                  color: m.weekdays.labelText.color(),
                },
              ]}
            >
              {WEEKDAY_LETTERS[(i + m.start()) % 7]}
            </Text>
          </View>
        </Tooltip>
      ))}
    </View>
  )
}
