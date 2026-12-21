/**
 * The range grid's six week rows: the shown month's day cells, with blank slots padding the outside
 * days so the grid height stays stable.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { ViewRef } from 'nsh'
import type { DaySlot } from './geometry'
import type { DateRangePickerModel } from './model'

import { setAccessibilityFocus, View } from 'nsh'
import { normalizeISO } from '../../foundation/calendar'
import { focusSilently } from '../../foundation/focus'
import { RangeBandLayer } from './band'
import { DayCell } from './day-cell'
import { daySlots, daySlotWeeks, rangeBandForRow } from './geometry'

export function RangeDays(props: { model: DateRangePickerModel }) {
  const m = props.model
  const slots = (): DaySlot[] => daySlots({
    y: m.shown().y,
    m: m.shown().m,
    startWeekday: m.startWeekday(),
  })

  // The opening focus: the active day (androidx's rangePickerTopFocusTarget), taken from its ref callback
  // because the cells do not exist when the body runs; once per mount.
  let mountedFocusDone = false
  const focusOnMountNow = (iso: string, node: ViewRef) => {
    if (!m.props.focusOnMount || mountedFocusDone || iso !== m.activeISO())
      return
    mountedFocusDone = true
    m.gridFocused.set(true)
    setAccessibilityFocus(node)
    focusSilently(node)
  }

  return (
    <>
      {daySlotWeeks(slots())
        .map((week, rowIndex) => {
          return (
            <View role="row" style={{ flexDirection: 'row' }}>
              {/* The band draws before the cells, so the endpoint circles and their state layers sit on it. */}
              <RangeBandLayer
                band={rangeBandForRow({
                  week,
                  start: m.startDate(),
                  end: m.endDate(),
                })}
                cellWidth={m.cellWidth()}
                cellHeight={m.cellHeight()}
                testID={m.props.testID
                  ? `${m.props.testID}-band-${rowIndex}`
                  : undefined}
              />
              {week.map(slot =>
                slot === null
                  ? (
                      <View
                        role="none"
                        style={{
                          width: m.cellWidth(),
                          height: m.cellHeight(),
                        }}
                      />
                    )
                  : (
                      <DayCell
                        iso={slot.iso}
                        day={slot.day}
                        boxWidth={m.cellWidth()}
                        boxHeight={m.cellHeight()}
                        today={m.today}
                        start={m.startDate()}
                        end={m.endDate()}
                        min={normalizeISO(m.props.min)}
                        max={normalizeISO(m.props.max)}
                        disabledDates={m.props.disabledDates}
                        tabStop={m.activeISO() === slot.iso}
                        ref={(node) => {
                          m.recordCell(slot.iso, node)
                          if (m.pendingFocus() === slot.iso) {
                            m.pendingFocus.set(undefined)
                            node.focus()
                          }
                          focusOnMountNow(slot.iso, node)
                        }}
                        onFocus={() => {
                          m.activeISO.set(slot.iso)
                          m.gridFocused.set(true)
                        }}
                        onBlur={() => m.gridFocused.set(false)}
                        onSelect={m.pressDay}
                        testID={m.props.testID
                          ? `${m.props.testID}-day-${slot.iso}`
                          : undefined}
                      />
                    ),
              )}
            </View>
          )
        })}
    </>
  )
}
