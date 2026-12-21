/**
 * FAB menu — the playground: the `FabMenu` behind its knobs. Its anchor FAB is
 * the trigger, so no separate button stands in for it. `open` is the controlled
 * flag the caller owns, so a change to it remounts; a toggle, an item or an
 * outside press moves the subject's own flag and is reported.
 */

import type { FabMenuItem } from 'nsh-material'
import { signal, View } from 'nsh'
import { FabMenu } from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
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
  { id: 'post', label: 'New post', icon: 'edit' },
  { id: 'story', label: 'New story', icon: 'camera' },
  { id: 'live', label: 'Go live', icon: 'play' },
]

const SIX: FabMenuItem[] = [
  { id: 'post', label: 'New post', icon: 'edit' },
  { id: 'story', label: 'New story', icon: 'camera' },
  { id: 'live', label: 'Go live', icon: 'play' },
  { id: 'photo', label: 'Add photo', icon: 'image' },
  { id: 'file', label: 'Upload file', icon: 'download' },
  { id: 'event', label: 'New event', icon: 'event' },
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
    // Reserve the measured panel as the instance's lane (its width across, its height below the
    // anchor): the trailing-aligned menu extends left onto empty space and down into the lane, so
    // open panels stay inside the window and never overlap the next instance in an example row.
    const panelWidth = signal(0)
    const panelHeight = signal(0)
    const anchorHeight = signal(0)
    const laneHeight = () => panelHeight() > 0
      ? Math.max(anchorHeight(), 56) + panelHeight() + 8
      : undefined
    return (
      <View
        style={{
          width: panelWidth() > 0
            ? panelWidth()
            : undefined,
          height: laneHeight(),
          alignItems: 'flex-end',
        }}
      >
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
          onAnchorLayout={({ bounds }) => anchorHeight.set(bounds.size.height)}
          onPanelLayout={({ bounds }) => {
            panelWidth.set(bounds.size.width)
            panelHeight.set(bounds.size.height)
          }}
          style={{ alignSelf: 'flex-end' }}
          testID={ctx.testID}
        />
      </View>
    )
  },
})
