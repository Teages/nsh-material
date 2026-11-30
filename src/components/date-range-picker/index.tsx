/**
 * MD3 date range picker: the 7×6 day grid with endpoint circles, the in-range band and a today outline,
 * plus its range header, month/year dropdowns and the modal dialog that hosts it.
 *
 * The family is split by layer: `types` (the public props), `data` (the day cell's color resolver),
 * `geometry` (pure calendar math and the day-press range state machine), `model` (the shown month, the
 * active day and the grid's focus state), `menu-model` (the two dropdowns), `keys` (the calendar key
 * table) and one file per rendered layer (`headline`, `nav`/`nav-triggers`/`menus`, `grid`/
 * `grid-weekdays`/`grid-days`/`day-cell`, and the dialog's `dialog`/`dialog-surface`/`dialog-input`/
 * `dialog-actions`). This file binds the context, composes those layers and preserves the public
 * surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DateRangePickerTokenContract } from './tokens'
import type { DateRangePickerProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { announceRangeChanges } from './a11y'
import { GRID_COLUMNS } from './geometry'
import { RangeGrid } from './grid'
import { DateRangeHeadline } from './headline'
import { bindRangeKeys } from './keys'
import { createRangeMenuModel } from './menu-model'
import { RangeMenuPane } from './menu-pane'
import { createDateRangePickerModel } from './model'
import { RangeNav } from './nav'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

export { dateRangePickerColors } from './data'
export { DateRangePickerDialog } from './dialog'
export type { DateRangePickerDialogProps } from './dialog-types'
export * from './tokens'

export { DateRangeHeadline }
export type { DateRangePickerProps }

/** The docked month grid for a start→end range; the selection is controlled. */
export function DateRangePicker(props: DateRangePickerProps) {
  // nsh looks a context up once: bind the tokens in the body (the model takes them as an argument).
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  announceRangeChanges(props)
  const model = createDateRangePickerModel(props, tokens)
  const menu = createRangeMenuModel(model)

  bindRangeKeys(model, menu)

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { width: GRID_COLUMNS * model.cellWidth(), flexDirection: 'column' },
        props.style,
      ]}
    >
      {props.header === false
        ? null
        : (
            <DateRangeHeadline
              start={model.startDate()}
              end={model.endDate()}
              label={props.headline ?? 'Select date range'}
              testID={props.testID
                ? `${props.testID}-headline`
                : undefined}
            />
          )}
      <RangeNav model={model} menu={menu} />
      {menu.monthOpen() || menu.yearOpen()
        ? <RangeMenuPane model={model} menu={menu} />
        : <RangeGrid model={model} />}
    </View>
  )
}
