/**
 * Time pickers — the playground: the dial, the input, the switchable picker, the
 * scrolling fields and the modal behind a `component` knob. `component`,
 * `value` and `mode` remount: the playground seeds the caller's value and the
 * switchable's mode from them. The rest of the props are read live.
 */

import { signal } from 'nsh'
import {
  Button,
  SwitchableTimePicker,
  TimeInput,
  TimePicker,
  TimePickerDialog,
  TimeScroll,
} from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { entry } from './entry'

const COMPONENTS = [
  'dial',
  'input',
  'switchable',
  'scroll',
  'dialog',
] as const
const VARIANTS = ['24', '12'] as const
const LAYOUTS = ['auto', 'vertical', 'horizontal'] as const
const MODES = ['dial', 'input'] as const

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(COMPONENTS, 'dial', { remount: true }),
    value: text('09:30', { remount: true }),
    variant: choice(VARIANTS, '24'),
    vibrant: toggle(false),
    contained: toggle(true),
    layout: choice(LAYOUTS, 'auto'),
    mode: choice(MODES, 'dial', { remount: true }),
    minuteStep: number(1, { min: 1, max: 30, step: 1 }),
    steppers: toggle(true),
    error: toggle(false),
    autoSwitchToMinute: toggle(true),
    disabled: toggle(false),
    label: text(''),
    supportingText: text(''),
    headline: text('Select time'),
    confirm: toggle(true),
    cancel: toggle(true),
  },
  render: (props, ctx) => {
    const open = signal(false)
    const time = signal<string | undefined>(props.value === ''
      ? undefined
      : props.value)
    const mode = signal<'dial' | 'input'>(props.mode)
    const clock = (): 12 | 24 => props.variant === '12'
      ? 12
      : 24
    const label = () => props.label === ''
      ? undefined
      : props.label
    const supportingText = () => props.supportingText === ''
      ? undefined
      : props.supportingText
    const commit = (next: string | undefined) => {
      time.set(next)
      ctx.emit('onChange', next ?? 'none')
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
    return (
      <>
        <If when={props.component === 'dial'}>
          <TimePicker
            value={time()}
            onChange={commit}
            variant={clock()}
            vibrant={props.vibrant}
            contained={props.contained}
            layout={props.layout}
            autoSwitchToMinute={props.autoSwitchToMinute}
            disabled={props.disabled}
            label={label()}
            supportingText={supportingText()}
            onPhaseChange={next => ctx.emit('onPhaseChange', next)}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'input'}>
          <TimeInput
            value={time()}
            onChange={commit}
            variant={clock()}
            vibrant={props.vibrant}
            minuteStep={props.minuteStep}
            steppers={props.steppers}
            error={props.error}
            disabled={props.disabled}
            label={label()}
            supportingText={supportingText()}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'switchable'}>
          <SwitchableTimePicker
            value={time()}
            onChange={commit}
            mode={mode()}
            onModeChange={(next) => {
              mode.set(next)
              ctx.emit('onModeChange', next)
            }}
            variant={clock()}
            vibrant={props.vibrant}
            contained={props.contained}
            disabled={props.disabled}
            label={label()}
            supportingText={supportingText()}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'scroll'}>
          <TimeScroll
            value={time()}
            onChange={commit}
            variant={clock()}
            contained={props.contained}
            disabled={props.disabled}
            label={label()}
            supportingText={supportingText()}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'dialog'}>
          <Button
            variant="tonal"
            label="Pick a time"
            onPress={() => open.set(true)}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'dialog'}>
          <TimePickerDialog
            open={open()}
            onDismiss={() => {
              open.set(false)
              ctx.emit('onDismiss')
            }}
            value={time()}
            onChange={commit}
            variant={clock()}
            mode={props.mode}
            minuteStep={props.minuteStep}
            headline={props.headline}
            confirm={dialogConfirm()}
            cancel={props.cancel
              ? undefined
              : false}
            testID={`${ctx.testID}-dialog`}
          />
        </If>
      </>
    )
  },
})
