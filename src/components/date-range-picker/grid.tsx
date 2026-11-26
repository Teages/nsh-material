/**
 * The range grid: the weekday header row over the month's six week rows, one grid role and hint for
 * the whole body.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { DateRangePickerModel } from './model'

import { View } from 'nsh'
import { CALENDAR_GRID_HINT } from '../date-picker'
import { RangeDays } from './grid-days'
import { RangeWeekdays } from './grid-weekdays'

export function RangeGrid(props: { model: DateRangePickerModel }) {
  const m = props.model
  return (
    <View
      role="grid"
      accessibilityHint={CALENDAR_GRID_HINT}
      testID={m.props.testID
        ? `${m.props.testID}-grid`
        : undefined}
    >
      <RangeWeekdays model={m} />
      <RangeDays model={m} />
    </View>
  )
}
