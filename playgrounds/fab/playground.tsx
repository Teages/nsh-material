/**
 * FAB — the playground: the icon-only `Fab` and the shape-morphing `AnimatedFab`
 * behind one knob set. `component` picks which of the two renders, so a change
 * to it remounts; each component reads the rest of its props live.
 */

import { AnimatedFab, Fab } from 'nsh-material'
import { choice, definePlayground, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const COMPONENTS = ['fab', 'animated'] as const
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
const ICONS = [
  'add',
  'edit',
  'favorite',
  'star',
  'settings',
] as const
const SHAPES = ['circle', 'cookie'] as const

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(COMPONENTS, 'fab', { remount: true }),
    variant: choice(VARIANTS, 'primary'),
    size: choice(SIZES, 'regular'),
    icon: choice(ICONS, 'add'),
    shape: choice(SHAPES, 'circle'),
    disabled: toggle(false),
  },
  render: (props, ctx) => (props.component === 'animated'
    ? (
        <AnimatedFab
          variant={props.variant}
          shape={props.shape}
          icon={demoIcon(props.icon)}
          accessibilityLabel="Animated FAB"
          disabled={props.disabled}
          onPress={() => ctx.emit('onPress')}
          testID={ctx.testID}
        />
      )
    : (
        <Fab
          variant={props.variant}
          size={props.size}
          icon={demoIcon(props.icon)}
          accessibilityLabel="Add"
          disabled={props.disabled}
          onPress={() => ctx.emit('onPress')}
          testID={ctx.testID}
        />
      )),
})
