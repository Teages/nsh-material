/**
 * Chips (`chips`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'chips',
  section: 'components',
  group: 'Selection',
  title: 'Chips',
  description:
    'Chips help people enter information, make selections, filter content, or trigger actions.',
  spec: 'components/chips',
  knobs: [
    'group',
    'variant',
    'label',
    'icon',
    'avatar',
    'selected',
    'elevated',
    'trailingIcon',
    'removable',
    'shapes',
    'disabled',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Variants',
      description: 'The four token sets: assist, filter, input and suggestion.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'elevated',
      title: 'Elevated',
      description: 'The filter chip\'s flat and elevated forms.',
      source: 'spec',
      knob: 'elevated',
      set: { variant: 'filter' },
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'A filter chip left unset, unselected and selected.',
      source: 'spec',
      knob: 'selected',
      set: { variant: 'filter' },
    },
    {
      id: 'leading-icon',
      title: 'Leading icon',
      description: 'A selected filter chip swaps the icon for a check.',
      source: 'catalog',
      knob: 'icon',
      set: { variant: 'filter' },
    },
    {
      id: 'trailing-icon',
      title: 'Trailing icon',
      source: 'catalog',
      knob: 'trailingIcon',
      set: { variant: 'filter' },
    },
    {
      id: 'avatar',
      title: 'Input with avatar',
      description: 'The input chip\'s 24dp leading avatar.',
      source: 'catalog',
      knob: 'avatar',
      set: { variant: 'input' },
    },
    {
      id: 'remove',
      title: 'Remove action',
      description: 'An input chip with and without its trailing remove control.',
      source: 'spec',
      knob: 'removable',
      set: { variant: 'input' },
    },
    {
      id: 'shapes',
      title: 'Corner morphing',
      description: 'The static corner, and androidx\'s opt-in shape ladder.',
      source: 'catalog',
      knob: 'shapes',
      set: { variant: 'filter' },
    },
    {
      id: 'group',
      title: 'Chip group',
      description: 'One chip, and a group with one Tab stop and arrow-key focus.',
      source: 'catalog',
      knob: 'group',
    },
  ],
} satisfies Entry
