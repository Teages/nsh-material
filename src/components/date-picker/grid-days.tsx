/**
 * Date Picker's day grid: the fixed six weeks of the shown month, with the docked grid's dimmed
 * outside-month labels and the modal grid's blank padding slots.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { DaySlot } from './geometry'
import type { PickerGridModel } from './grid-model'

import { Text, View } from 'nsh'
import { DayCell } from './day-cell'
import { datePickerSlots } from './geometry'

export function GridDays(props: { model: PickerGridModel }) {
  const m = props.model
  /** 42 slots: docked mode dims the outside-month days, modal mode pads with blanks (no rows there). */
  const slots = (): DaySlot[] => datePickerSlots({
    y: m.shown().y,
    m: m.shown().m,
    startWeekday: m.start(),
    docked: m.mode === 'docked',
  })

  return (
    <>
      {slots()
        .reduce<DaySlot[][]>((rows, slot, i) => {
          if (i % 7 === 0)
            rows.push([])
          rows[rows.length - 1]!.push(slot)
          return rows
        }, [])
        .map(week => (
          <View
            role="row"
            style={{
              flexDirection: 'row',
              height: m.size(),
            }}
          >
            {week.map((slot) => {
              if (slot === null) {
                return (
                  <View
                    role="none"
                    style={{
                      width: m.size(),
                      height: m.size(),
                    }}
                  />
                )
              }
              if (slot.outside) {
                return (
                  <View
                    role="none"
                    testID={m.props.testID
                      ? `${m.props.testID}-day-${slot.iso}`
                      : undefined}
                    style={{
                      width: m.size(),
                      height: m.size(),
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      style={[
                        m.date.labelText.type(),
                        {
                          color: m.outsideMonthColor(),
                        },
                      ]}
                    >
                      {slot.day}
                    </Text>
                  </View>
                )
              }
              return (
                <DayCell
                  iso={slot.iso}
                  day={slot.day}
                  selected={m.selected() === slot.iso}
                  today={slot.iso === m.today}
                  enabled={m.isEnabled(slot.iso)}
                  date={m.date}
                  onChange={m.props.onChange}
                  tabStop={m.activeISO() === slot.iso}
                  ref={(node) => {
                    m.recordCell(slot.iso, node)
                    if (m.pendingFocus() === slot.iso) {
                      m.pendingFocus.set(undefined)
                      node.focus()
                    }
                  }}
                  onFocus={() => {
                    m.activeISO.set(slot.iso)
                    m.gridFocused.set(true)
                  }}
                  onBlur={() => m.gridFocused.set(false)}
                  testID={m.props.testID
                    ? `${m.props.testID}-day-${slot.iso}`
                    : undefined}
                />
              )
            })}
          </View>
        ))}
    </>
  )
}
