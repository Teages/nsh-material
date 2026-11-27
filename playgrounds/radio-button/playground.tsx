/**
 * Radio button — the playground: the bare `Radio` and the `RadioGroup` behind
 * its knobs, one `component` knob selecting which. `label` picks the bare
 * Radio's row layout in the component's body, and `checked` / `value` are the
 * state each subject starts in (the caller owns it), so all three remount.
 */

import { signal, View } from 'nsh'
import { Radio, RadioGroup } from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { entry } from './entry'

const OPTIONS = [
  { id: 'alpha', label: 'Alpha' },
  { id: 'beta', label: 'Beta' },
  { id: 'gamma', label: 'Gamma' },
]

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['radio', 'group'], 'radio'),
    checked: toggle(false, { remount: true }),
    value: choice(['alpha', 'beta', 'gamma'], 'alpha', { remount: true }),
    label: text('', { remount: true }),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const checked = signal(props.checked)
    const value = signal<string>(props.value)
    return (
      <View class="flex-col items-center">
        <If when={props.component === 'radio'}>
          {() => (
            <Radio
              checked={checked()}
              label={props.label === ''
                ? undefined
                : props.label}
              disabled={props.disabled}
              onChange={() => {
                checked.set(true)
                ctx.emit('onChange')
              }}
              testID={ctx.testID}
            />
          )}
        </If>
        <If when={props.component === 'group'}>
          {() => (
            <RadioGroup
              options={OPTIONS.map(option => ({
                ...option,
                disabled: props.disabled,
              }))}
              value={value()}
              label={props.label === ''
                ? undefined
                : props.label}
              onChange={(id) => {
                value.set(id)
                ctx.emit('onChange', id)
              }}
              testID={ctx.testID}
            />
          )}
        </If>
      </View>
    )
  },
})
