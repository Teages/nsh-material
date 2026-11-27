/**
 * Split button (`split-button`) — the registry entry: what the catalog lists, the
 * knob view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'split-button',
  section: 'components',
  group: 'Actions',
  title: 'Split button',
  description: 'Split buttons open a menu of more options related to an action.',
  spec: 'components/split-button',
  knobs: [
    'variant',
    'size',
    'label',
    'icon',
    'items',
    'disabled',
    'menuAlign',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Variants',
      description: 'Filled, tonal, elevated and outlined.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'size',
      title: 'Sizes',
      description: 'XS (32), S (40, the default), M (56), L (96) and XL (136).',
      source: 'spec',
      knob: 'size',
    },
    {
      id: 'label',
      title: 'Label',
      source: 'spec',
      knob: 'label',
      values: ['Save', 'Save draft'],
    },
    {
      id: 'icon',
      title: 'Icon',
      description: 'The leading action without an icon, and with one.',
      source: 'catalog',
      knob: 'icon',
    },
    {
      id: 'items',
      title: 'Menu items',
      description: 'Two rows, three rows, and a row the menu shows but cannot select.',
      source: 'catalog',
      knob: 'items',
    },
    {
      id: 'disabled',
      title: 'Disabled',
      description: 'Disables both segments: the menu can no longer be opened.',
      source: 'spec',
      knob: 'disabled',
    },
  ],
  stage: { height: 480 },
} satisfies Entry
