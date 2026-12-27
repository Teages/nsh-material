/**
 * MD3 date pickers: `DatePicker` (the docked calendar), `DatePickerDialog` (the modal calendar) and
 * `DatePickerInputDialog` (the modal text-entry surface); each reads only its own token group.
 *
 * The family is split by layer: `types` (the public props), `input-state`/`input-field` (the shared
 * MM/DD/YYYY buffer and its field), `geometry` (pure calendar math), the grid's `grid-model`,
 * `grid-menu-model` and `grid-keys`, one file per rendered grid layer (`grid`, `grid-nav`,
 * `grid-weekdays`, `grid-days`, `day-cell`, `pane-dismiss`), the dialog shell (`dialog-model`,
 * `dialog-header`, `dialog-actions`, `calendar-draft-model`) and the surfaces with their wrappers.
 * This file binds the docked picker and owns the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DatePicker,DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {DatePickerModal,DateInputModal}Tokens.kt
 */

import type { DatePickerTokenContract } from './tokens'
import type { DatePickerProps } from './types'

import { cleanup, effect, keymap, signal, View } from 'nsh'
import { normalizeISO } from '../../foundation/calendar'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { GRID_HORIZONTAL_PADDING } from './data'
import { PickerGrid } from './grid'
import { DateInputField } from './input-field'
import { createDateInputState } from './input-state'
import { DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS } from './tokens'

export { daysInMonth, formatLongISO, isLeapYear, isoOf, parseISODate, todayISO } from '../../foundation/calendar'

// The ENGINEERING layout constants are re-exported: the date range picker's grid/header/dropdowns
// share the same androidx-derived geometry.
export {
  datePickerDayColors,
  GRID_HORIZONTAL_PADDING,
  IS_ANDROID,
  MENU_BUTTON_HEIGHT,
  MENU_BUTTON_SHAPE,
  MENU_ICON_SPACING,
  MENU_LIST_ITEM_HEIGHT,
  MODAL_HEADLINE_PADDING,
  MODAL_NAV_ROW_HEIGHT,
  MODAL_TITLE_PADDING,
  NAV_TARGET,
} from './data'

export { DatePickerDialog } from './dialog'
export { DatePickerInputDialog } from './input-dialog'
export {
  createDateInputState,
  dateBufferDigits,
  displayDateDigits,
  isoFromDateDigits,
  sanitizeDateBuffer,
  seedDisplayFromISO,
} from './input-state'
export type { DateInputState } from './input-state'
export {
  bindCalendarKeys,
  CALENDAR_GRID_HINT,
  CALENDAR_MOVE_KEYS,
  calendarDayAt,
  calendarFirstEnabled,
  calendarLastEnabled,
  calendarMoveByDays,
  calendarNearestEnabled,
  calendarStep,
  monthIndexOfDate,
} from './keyboard'
export type { CalendarBounds, CalendarKeyHandlers, CalendarMoveKey, CalendarStep } from './keyboard'
export * from './tokens'
export type {
  DateInputConstraints,
  DatePickerDialogProps,
  DatePickerFieldOptions,
  DatePickerInputDialogProps,
  DatePickerProps,
} from './types'

/**
 * The docked calendar: a 360×456 surface-container-high card (corner-large, level-3) with the nav row,
 * the weekday row and 48dp day cells. Selecting a day reports through `onChange` immediately.
 */
export function DatePicker(props: DatePickerProps) {
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const container = tokens.docked.container
  const md = useMaterialTheme()
  // The opt-in docked field (accessibility.md §Use cases: a docked picker's text field can take input).
  const fieldInput = createDateInputState(normalizeISO(props.value), props)
  const fieldFocused = signal(false)
  const currentValue = () => normalizeISO(props.value)
  const commitField = () => {
    // A partial/invalid buffer stays visible for correction; `value` keeps the last committed date.
    if (!fieldInput.draftValid())
      return
    const iso = fieldInput.draftISO()
    // Format after the entry (accessibility.md §Accessible date input), even when the date is unchanged.
    fieldInput.resetFrom(iso)
    if (iso === currentValue())
      return
    props.onChange?.(iso)
  }
  // The calendar is the other live entry: an external `value` change re-seeds the field.
  effect(() => {
    fieldInput.resetFrom(normalizeISO(props.value))
  })
  // Enter commits the field without waiting for blur (the focused-field gate scopes the app-wide keymap).
  effect(() => {
    if (!fieldFocused())
      return
    const unbind = keymap.bind(
      'enter',
      () => commitField(),
      { when: 'always' },
    )
    cleanup(unbind)
  })
  // The outlined field's floating label is centred on the 1dp border and overhangs the field host
  // by 8dp; this inset leaves that overhang plus 8dp of card surface above the label.
  const FIELD_TOP_INSET = 16
  const showCalendar = () => props.calendar !== false
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: container.width(),
          // A card with a field hugs its field row (and calendar, when shown); the calendar-only
          // docked card keeps the token's fixed height.
          ...(props.field
            ? {}
            : {
                height: showCalendar()
                  ? container.height()
                  : 0,
              }),
          flexDirection: 'column',
          ...(props.field
            ? { paddingTop: FIELD_TOP_INSET }
            : { justifyContent: 'center' }),
          // ENGINEERING inset (data GRID_HORIZONTAL_PADDING): the hub publishes no row.
          paddingLeft: GRID_HORIZONTAL_PADDING,
          paddingRight: GRID_HORIZONTAL_PADDING,
          borderRadius: cornerRadiusFrom(md, container.shape(), container.height()),
          backgroundColor: container.color(),
          ...(container.elevation().boxShadow === null
            ? {}
            : { boxShadow: container.elevation().boxShadow ?? undefined }),
        },
        props.style,
      ]}
    >
      {props.field
        ? (
            <View
              style={{ paddingBottom: 8 }}
              // A press on the field row asks the calendar to drop down.
              onPress={props.field.onFocusChange
                ? () => props.field?.onFocusChange?.(true)
                : undefined}
              testID={props.field.onFocusChange && props.testID
                ? `${props.testID}-field-host`
                : undefined}
            >
              <DateInputField
                state={fieldInput}
                label={props.field.label}
                helperText={props.field.helperText ?? 'MM/DD/YYYY'}
                placeholder={props.field.placeholder ?? 'MM/DD/YYYY'}
                accessibilityLabel={`${props.field.label ?? 'Date'}, ${props.field.helperText ?? 'MM/DD/YYYY'}`}
                onFocusChange={(focused) => {
                  fieldFocused.set(focused)
                  props.field?.onFocusChange?.(focused)
                  if (!focused)
                    commitField()
                }}
                onPress={props.field.onFocusChange
                  ? () => props.field?.onFocusChange?.(true)
                  : undefined}
                testID={props.testID
                  ? `${props.testID}-field`
                  : undefined}
              />
            </View>
          )
        : null}
      {showCalendar()
        ? (
            <PickerGrid
              mode="docked"
              value={props.value}
              onChange={props.onChange}
              min={props.min}
              max={props.max}
              disabledDates={props.disabledDates}
              startWeekday={props.startWeekday}
              testID={props.testID}
            />
          )
        : null}
    </View>
  )
}
