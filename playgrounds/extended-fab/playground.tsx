/**
 * Extended FAB — the playground: the labeled `Fab` behind its knobs. `expanded`
 * is the controlled expand/collapse (`undefined` keeps the static labeled
 * form); every knob is read live, so none of them remounts.
 */

import { Fab } from 'nsh-material'
import { choice, definePlayground, optionalToggle, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const VARIANTS = [
  'primary',
  'secondary',
  'tertiary',
  'surface',
  'primaryTone',
  'secondaryTone',
  'tertiaryTone',
] as const
const SIZES = ['small', 'medium', 'large'] as const
const ICONS = [
  'none',
  'add',
  'edit',
  'favorite',
  'star',
  'check',
] as const

export const playground = definePlayground(entry, {
  knobs: {
    variant: choice(VARIANTS, 'primary'),
    size: choice(SIZES, 'small'),
    label: text('Create'),
    icon: choice(ICONS, 'add'),
    expanded: optionalToggle(),
    disabled: toggle(false),
  },
  render: (props, ctx) => (
    <Fab
      variant={props.variant}
      size={props.size}
      label={props.label}
      icon={props.icon === 'none'
        ? undefined
        : demoIcon(props.icon)}
      expanded={props.expanded}
      disabled={props.disabled}
      onPress={() => ctx.emit('onPress')}
      testID={ctx.testID}
    />
  ),
})
