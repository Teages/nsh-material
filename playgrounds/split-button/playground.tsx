/**
 * Split button — the playground: the `SplitButton` behind its knobs. The menu's
 * open state is the component's own; the leading action and a picked row are
 * reported, not answered. An empty `label` leaves the icon-only leading action,
 * which then takes its name from `actionAccessibilityLabel`.
 */

import type { SplitButtonItem } from 'nsh-material'
import { SplitButton } from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const VARIANTS = [
  'filled',
  'tonal',
  'elevated',
  'outlined',
] as const
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const ICONS = [
  'none',
  'download',
  'edit',
  'favorite',
  'star',
  'share',
] as const
const ITEM_SETS = ['two', 'three', 'with-disabled'] as const
const ALIGNS = ['bottom', 'top'] as const

const SAVE: SplitButtonItem[] = [
  {
    id: 'draft',
    label: 'Save as draft',
    icon: demoIcon('edit'),
  },
  {
    id: 'offline',
    label: 'Save offline',
    icon: demoIcon('download'),
  },
  {
    id: 'scheduled',
    label: 'Schedule save',
    icon: demoIcon('event'),
  },
]

/** One item preset: the rows the attached menu lists. */
function itemsFor(preset: string): SplitButtonItem[] {
  if (preset === 'two')
    return SAVE.slice(0, 2)
  if (preset === 'with-disabled') {
    return [
      ...SAVE.slice(0, 2),
      { ...SAVE[2], disabled: true },
    ]
  }
  return SAVE
}

export const playground = definePlayground(entry, {
  knobs: {
    variant: choice(VARIANTS, 'filled'),
    size: choice(SIZES, 'sm'),
    label: text('Save'),
    icon: choice(ICONS, 'download'),
    items: choice(ITEM_SETS, 'three'),
    disabled: toggle(false),
    menuAlign: choice(ALIGNS, 'bottom'),
  },
  render: (props, ctx) => (
    <SplitButton
      variant={props.variant}
      size={props.size}
      label={props.label === ''
        ? undefined
        : props.label}
      icon={props.icon === 'none'
        ? undefined
        : demoIcon(props.icon)}
      menuAccessibilityLabel={`More options: ${props.label || 'Save'}`}
      actionAccessibilityLabel={props.label === ''
        ? 'Save'
        : undefined}
      items={itemsFor(props.items)}
      disabled={props.disabled}
      menuAlign={props.menuAlign}
      onAction={() => ctx.emit('onAction')}
      onChange={id => ctx.emit('onChange', id)}
      testID={ctx.testID}
    />
  ),
})
