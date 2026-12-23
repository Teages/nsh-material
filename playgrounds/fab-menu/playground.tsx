/**
 * FAB menu — the playground: the `FabMenu` behind its knobs. Its anchor FAB is
 * the trigger, so no separate button stands in for it. `open` is the controlled
 * flag the caller owns, so a change to it remounts; a toggle, an item or an
 * outside press moves the subject's own flag and is reported.
 */

import type { FabMenuItem } from 'nsh-material'
import { signal } from 'nsh'
import { FabMenu } from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const ITEM_SETS = ['two', 'three', 'six', 'with-disabled'] as const
const VARIANTS = [
  'primary',
  'secondary',
  'tertiary',
  'surface',
  'primaryTone',
  'secondaryTone',
  'tertiaryTone',
] as const
const SIZES = ['small', 'regular', 'medium', 'large'] as const

const THREE: FabMenuItem[] = [
  {
    id: 'post',
    label: 'New post',
    icon: demoIcon('edit'),
  },
  {
    id: 'story',
    label: 'New story',
    icon: demoIcon('camera'),
  },
  {
    id: 'live',
    label: 'Go live',
    icon: demoIcon('play'),
  },
]

const SIX: FabMenuItem[] = [
  {
    id: 'post',
    label: 'New post',
    icon: demoIcon('edit'),
  },
  {
    id: 'story',
    label: 'New story',
    icon: demoIcon('camera'),
  },
  {
    id: 'live',
    label: 'Go live',
    icon: demoIcon('play'),
  },
  {
    id: 'photo',
    label: 'Add photo',
    icon: demoIcon('image'),
  },
  {
    id: 'file',
    label: 'Upload file',
    icon: demoIcon('download'),
  },
  {
    id: 'event',
    label: 'New event',
    icon: demoIcon('event'),
  },
]

/** One item preset: the entries a caller would hand the menu. */
function itemsFor(preset: string): FabMenuItem[] {
  if (preset === 'two')
    return THREE.slice(0, 2)
  if (preset === 'six')
    return SIX
  return THREE
}

export const playground = definePlayground(entry, {
  knobs: {
    items: choice(ITEM_SETS, 'three'),
    open: toggle(false, { remount: true }),
    label: text(''),
    fabVariant: choice(VARIANTS, 'primary'),
    size: choice(SIZES, 'regular'),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const open = signal(props.open)
    return (
      <FabMenu
        items={itemsFor(props.items)}
        open={open()}
        label={props.label === ''
          ? undefined
          : props.label}
        fabVariant={props.fabVariant}
        size={props.size}
        disabled={props.disabled}
        itemDisabled={id => props.items === 'with-disabled' && id === 'live'}
        onChange={(next) => {
          open.set(next)
          ctx.emit('onChange', next)
        }}
        onAction={id => ctx.emit('onAction', id)}
        testID={ctx.testID}
      />
    )
  },
})
