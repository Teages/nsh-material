/**
 * Icon buttons — the playground: the `IconButton` behind its knobs. Every prop is
 * read in a computed or a JSX expression, so no knob remounts; the subject keeps
 * its own press, focus and toggle motion across a change.
 */

import { IconButton } from 'nsh-material'
import { choice, definePlayground, optionalToggle, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const VARIANTS = [
  'standard',
  'filled',
  'tonal',
  'outlined',
  'tinted',
] as const
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const SHAPES = ['round', 'square'] as const
const WIDTHS = ['narrow', 'default', 'wide'] as const
const ICONS = [
  'favorite',
  'star',
  'add',
  'close',
  'settings',
  'check',
  'more-vert',
] as const
const SELECTED_ICONS = ['same', 'star', 'check', 'add'] as const

export const playground = definePlayground(entry, {
  knobs: {
    variant: choice(VARIANTS, 'standard'),
    size: choice(SIZES, 'sm'),
    shape: choice(SHAPES, 'round'),
    width: choice(WIDTHS, 'default'),
    icon: choice(ICONS, 'favorite'),
    selected: optionalToggle(),
    selectedIcon: choice(SELECTED_ICONS, 'same'),
    tooltip: text(''),
    expanded: optionalToggle(),
    disabled: toggle(false),
  },
  render: (props, ctx) => (
    <IconButton
      variant={props.variant}
      size={props.size}
      shape={props.shape}
      width={props.width}
      icon={demoIcon(props.icon)}
      selected={props.selected}
      selectedIcon={props.selectedIcon === 'same'
        ? undefined
        : demoIcon(props.selectedIcon)}
      accessibilityLabel={props.icon.replace('-', ' ')}
      tooltip={props.tooltip === ''
        ? undefined
        : props.tooltip}
      expanded={props.expanded}
      disabled={props.disabled}
      onPress={() => ctx.emit('onPress')}
      testID={ctx.testID}
    />
  ),
})
