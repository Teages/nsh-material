/**
 * Segmented buttons — the playground: the `SegmentedButton` behind its knobs.
 * `value` is the selection the subject starts in (a controlled prop: the caller
 * owns it), so a change to it remounts; a press moves the subject's own
 * selection and reports it.
 */

import type { SegmentedButtonOption } from 'nsh-material'
import { signal } from 'nsh'
import { SegmentedButton } from 'nsh-material'
import { choice, definePlayground, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const OPTION_SETS = [
  'labels',
  'icons',
  'icon-only',
  'disabled',
] as const
const STARTS = ['none', 'Mon', 'Tue', 'Wed'] as const

const ICONS = {
  Mon: demoIcon('event'),
  Tue: demoIcon('star'),
  Wed: demoIcon('image'),
} as const

const DAYS = ['Mon', 'Tue', 'Wed'] as const

/** One options preset: the segments a caller would hand the group. */
function optionsFor(preset: string): SegmentedButtonOption[] {
  if (preset === 'icons') {
    return DAYS.map(id => ({
      id,
      label: id,
      icon: ICONS[id],
    }))
  }
  if (preset === 'icon-only') {
    return DAYS.map(id => ({
      id,
      icon: ICONS[id],
      accessibilityLabel: id,
    }))
  }
  if (preset === 'disabled') {
    return [
      { id: 'Mon', label: 'Mon' },
      { id: 'Tue', label: 'Tue' },
      { id: 'Wed', label: 'Wed', disabled: true },
    ]
  }
  return DAYS.map(id => ({ id, label: id }))
}

export const playground = definePlayground(entry, {
  knobs: {
    options: choice(OPTION_SETS, 'labels'),
    value: choice(STARTS, 'Mon', { remount: true }),
    multiple: toggle(false),
  },
  render: (props, ctx) => {
    const value = signal<string[]>(props.value === 'none'
      ? []
      : [props.value])
    return (
      <SegmentedButton
        options={optionsFor(props.options)}
        value={value()}
        multiple={props.multiple}
        onChange={(next) => {
          value.set(next)
          ctx.emit('onChange', next)
        }}
        testID={ctx.testID}
      />
    )
  },
})
