/**
 * Icon buttons (`icon-buttons`) — the registry entry: what the catalog lists, the
 * knob view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'icon-buttons',
  section: 'components',
  group: 'Actions',
  title: 'Icon buttons',
  description: 'Icon buttons help people take minor actions with one tap.',
  spec: 'components/icon-buttons',
  knobs: [
    'variant',
    'size',
    'shape',
    'width',
    'icon',
    'selected',
    'selectedIcon',
    'tooltip',
    'expanded',
    'disabled',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Variants',
      description: 'Standard, filled, tonal, outlined and the component-owned tinted set.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'size',
      title: 'Sizes',
      description: 'XS (32), S (40), M (56), L (96) and XL (136).',
      source: 'spec',
      knob: 'size',
    },
    {
      id: 'shape',
      title: 'Shapes',
      description: 'The round and square silhouettes at the default S (40dp) size.',
      source: 'spec',
      knob: 'shape',
    },
    {
      id: 'width',
      title: 'Widths',
      description: 'The narrow, uniform and wide containers.',
      source: 'spec',
      knob: 'width',
    },
    {
      id: 'selected',
      title: 'Toggle states',
      description: 'A plain icon button, the toggle off and the toggle selected.',
      source: 'spec',
      knob: 'selected',
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
    },
    {
      id: 'icon',
      title: 'Icons',
      source: 'catalog',
      knob: 'icon',
    },
  ],
} satisfies Entry
