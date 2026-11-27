/**
 * Switch — the playground: the `Switch` behind its knobs. `checked` is the
 * state the subject starts in (a controlled prop: the caller owns it), so a
 * change remounts; a press flips the subject's own state and reports it.
 */

import { signal } from 'nsh'
import { Switch } from 'nsh-material'
import { choice, definePlayground, toggle } from '../kit'
import { entry } from './entry'

const ICONS = ['none', 'selected', 'both'] as const

export const playground = definePlayground(entry, {
  knobs: {
    checked: toggle(false, { remount: true }),
    icons: choice(ICONS, 'none'),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const checked = signal(props.checked)
    const icons = (): boolean | 'selected' | undefined => (props.icons === 'both'
      ? true
      : props.icons === 'selected'
        ? 'selected'
        : undefined)
    return (
      <Switch
        checked={checked()}
        icons={icons()}
        disabled={props.disabled}
        onChange={(next) => {
          checked.set(next)
          ctx.emit('onChange', next)
        }}
        testID={ctx.testID}
      />
    )
  },
})
