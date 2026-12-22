/**
 * Buttons — the playground: the `Button` behind its knobs. The entry's examples
 * each sweep one of them. `variant`, `size` and `shape` remount: `Button` reads
 * them once, in its body (`button.tsx`), so a later prop change would not reach
 * them.
 */

import { Button } from 'nsh-material'
import { choice, definePlayground, optionalToggle, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const ICONS = [
  'none',
  'check',
  'favorite',
  'star',
  'settings',
] as const
const TRAILING_ICONS = [
  'none',
  'arrow-forward',
  'expand-more',
  'close',
] as const

export const playground = definePlayground(entry, {
  knobs: {
    variant: choice([
      'filled',
      'elevated',
      'tonal',
      'outlined',
      'text',
    ], 'filled', { remount: true }),
    size: choice(['xs', 'sm', 'md', 'lg', 'xl'], 'md', { remount: true }),
    shape: choice(['round', 'square'], 'round', { remount: true }),
    label: text('Button'),
    icon: choice(ICONS, 'none'),
    trailingIcon: choice(TRAILING_ICONS, 'none'),
    selected: optionalToggle(),
    loading: toggle(false),
    disabled: toggle(false),
    fullWidth: toggle(false),
  },
  render: (props, ctx) => (
    <Button
      variant={props.variant}
      size={props.size}
      shape={props.shape}
      label={props.label}
      icon={props.icon === 'none'
        ? undefined
        : demoIcon(props.icon)}
      trailingIcon={props.trailingIcon === 'none'
        ? undefined
        : demoIcon(props.trailingIcon)}
      selected={props.selected}
      loading={props.loading}
      disabled={props.disabled}
      fullWidth={props.fullWidth}
      onPress={() => ctx.emit('onPress')}
      testID={ctx.testID}
    />
  ),
})
