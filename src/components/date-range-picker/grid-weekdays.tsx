/**
 * The range grid's weekday header row: the day-of-week letters, each named by its full weekday for
 * screen readers.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { DateRangePickerModel } from './model'
import type { DateRangePickerTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { WEEKDAY_LETTERS, WEEKDAY_NAMES } from '../../foundation/calendar'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

const WEEKDAY_CELL = 40

export function RangeWeekdays(props: { model: DateRangePickerModel }) {
  // nsh looks a context up once: bind the tokens in the body (the layer's own label row).
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  const startWd = () => props.model.startWeekday()

  return (
    // The letters rotate with startWeekday; the a11y labels carry the full weekday names.
    <View role="row" style={{ flexDirection: 'row' }}>
      {WEEKDAY_LETTERS.map((_, i) => (
        <View
          role="columnheader"
          accessibilityLabel={WEEKDAY_NAMES[(i + startWd()) % 7]}
          style={{
            width: WEEKDAY_CELL,
            height: WEEKDAY_CELL,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={[
            tokens.weekdays.labelText.type(),
            {
              color: tokens.weekdays.labelText.color(),
            },
          ]}
          >
            {WEEKDAY_LETTERS[(i + startWd()) % 7]}
          </Text>
        </View>
      ))}
    </View>
  )
}
