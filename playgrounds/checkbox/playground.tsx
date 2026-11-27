/**
 * Checkbox — the playground: the tri-state `Checkbox` behind its knobs. The
 * entry's examples each sweep one of them. `checked` is the state the subject
 * starts in (the caller owns it), and `label` picks the row layout in the
 * component's body, so both remount; the rest are read live.
 */

import { signal } from 'nsh'
import { Checkbox } from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { entry } from './entry'

type CheckedState = boolean | 'mixed'

function checkedState(value: string): CheckedState {
  return value === 'checked'
    ? true
    : value === 'mixed'
      ? 'mixed'
      : false
}

export const playground = definePlayground(entry, {
  knobs: {
    checked: choice(['unchecked', 'mixed', 'checked'], 'unchecked', { remount: true }),
    label: text('', { remount: true }),
    disabled: toggle(false),
    error: toggle(false),
    roundedStrokes: toggle(false),
  },
  render: (props, ctx) => {
    const checked = signal<CheckedState>(checkedState(props.checked))
    return (
      <Checkbox
        checked={checked()}
        label={props.label === ''
          ? undefined
          : props.label}
        disabled={props.disabled}
        error={props.error}
        roundedStrokes={props.roundedStrokes}
        onChange={(next) => {
          checked.set(next)
          ctx.emit('onChange', next)
        }}
        testID={ctx.testID}
      />
    )
  },
})
