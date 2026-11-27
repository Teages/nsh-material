/**
 * Date pickers — the playground: the docked calendar, the two modal dialogs and
 * the range picker behind a `component` knob. `component`, `value` and `end`
 * remount: the playground seeds the controlled date(s) from them, and each
 * component owns its own draft. The rest of the props are read live.
 */

import { signal } from 'nsh'
import {
  Button,
  DatePicker,
  DatePickerDialog,
  DatePickerInputDialog,
  DateRangePicker,
} from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { entry } from './entry'

const COMPONENTS = ['docked', 'dialog', 'input', 'range'] as const
const DISABLED_PRESETS = ['none', 'two-days'] as const
const WEEKDAYS = ['sunday', 'monday'] as const

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(COMPONENTS, 'docked', { remount: true }),
    value: text('2026-01-15', { remount: true }),
    end: text('2026-01-20', { remount: true }),
    min: text('2024-01-01'),
    max: text('2030-12-31'),
    disabledDates: choice(DISABLED_PRESETS, 'none'),
    startWeekday: choice(WEEKDAYS, 'sunday'),
    headline: text('Select date'),
    field: toggle(false),
    calendar: toggle(true),
    header: toggle(true),
    confirm: toggle(true),
  },
  render: (props, ctx) => {
    const open = signal(false)
    const date = signal<string | undefined>(props.value)
    const range = signal<{ start?: string, end?: string }>({ start: props.value, end: props.end })
    const commit = (iso: string | undefined) => {
      date.set(iso)
      ctx.emit('onChange', iso ?? 'none')
    }
    const dialogConfirm = () => props.confirm
      ? {
          label: 'OK',
          onPress: () => {
            open.set(false)
            ctx.emit('onConfirm')
          },
        }
      : undefined
    const dismiss = () => {
      open.set(false)
      ctx.emit('onDismiss')
    }
    return (
      <>
        <If when={props.component === 'docked'}>
          <DatePicker
            value={date()}
            onChange={commit}
            min={props.min === ''
              ? undefined
              : props.min}
            max={props.max === ''
              ? undefined
              : props.max}
            disabledDates={props.disabledDates === 'none'
              ? undefined
              : ['2026-01-12', '2026-01-13']}
            startWeekday={props.startWeekday === 'monday'
              ? 1
              : 0}
            field={props.field
              ? {
                  label: 'Date',
                  onFocusChange: focused => ctx.emit('onFocusChange', focused),
                }
              : undefined}
            calendar={props.calendar}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'dialog' || props.component === 'input'}>
          <Button
            variant="tonal"
            label={props.component === 'input'
              ? 'Type a date'
              : 'Pick a date'}
            onPress={() => open.set(true)}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'dialog'}>
          <DatePickerDialog
            open={open()}
            onDismiss={dismiss}
            value={date()}
            onChange={commit}
            min={props.min === ''
              ? undefined
              : props.min}
            max={props.max === ''
              ? undefined
              : props.max}
            disabledDates={props.disabledDates === 'none'
              ? undefined
              : ['2026-01-12', '2026-01-13']}
            startWeekday={props.startWeekday === 'monday'
              ? 1
              : 0}
            headline={props.headline}
            confirm={dialogConfirm()}
            testID={`${ctx.testID}-dialog`}
          />
        </If>
        <If when={props.component === 'input'}>
          <DatePickerInputDialog
            open={open()}
            onDismiss={dismiss}
            value={date()}
            onChange={commit}
            min={props.min === ''
              ? undefined
              : props.min}
            max={props.max === ''
              ? undefined
              : props.max}
            disabledDates={props.disabledDates === 'none'
              ? undefined
              : ['2026-01-12', '2026-01-13']}
            headline={props.headline}
            confirm={dialogConfirm()}
            testID={`${ctx.testID}-dialog`}
          />
        </If>
        <If when={props.component === 'range'}>
          <DateRangePicker
            start={range().start}
            end={range().end}
            onChange={(next) => {
              range.set(next)
              ctx.emit('onChange', next)
            }}
            min={props.min === ''
              ? undefined
              : props.min}
            max={props.max === ''
              ? undefined
              : props.max}
            disabledDates={props.disabledDates === 'none'
              ? undefined
              : ['2026-01-12', '2026-01-13']}
            startWeekday={props.startWeekday === 'monday'
              ? 1
              : 0}
            headline={props.headline}
            header={props.header}
            testID={ctx.testID}
          />
        </If>
      </>
    )
  },
})
