/**
 * The Date Range Picker's public props.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

export interface DateRangePickerProps {
  /** Range start as a local ISO `"YYYY-MM-DD"` string; `undefined` = unset. */
  start?: string
  /** Range end (inclusive) as a local ISO string; `undefined` = unset. */
  end?: string
  /** Called with the next range state on every accepted day press. */
  onChange?: (range: { start?: string, end?: string }) => void
  /** Earliest selectable date (inclusive); clamps navigation too. */
  min?: string
  /** Latest selectable date (inclusive); clamps navigation too. */
  max?: string
  /** Dates that cannot be endpoints (a range may still span them). */
  disabledDates?: string[]
  /** First day of week: 0 = Sunday (default), 1 = Monday. */
  startWeekday?: 0 | 1
  /** The label above the start–end headline (default "Select date range"); ignored when `header` is false. */
  headline?: string
  /** Draws the range header above the grid (default true); `false` keeps the bare grid. */
  header?: boolean
  /** Moves the screen-reader and keyboard focus onto the grid's active day when it mounts. */
  focusOnMount?: boolean
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}
