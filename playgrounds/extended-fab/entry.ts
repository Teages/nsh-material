/**
 * Extended FAB (`extended-fab`) — the registry entry: what the catalog lists,
 * the knob view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'extended-fab',
  section: 'components',
  group: 'Actions',
  title: 'Extended FAB',
  description: 'Extended FABs carry the most important action of a screen and add a label.',
  spec: 'components/extended-fab',
  knobs: [
    'variant',
    'size',
    'label',
    'icon',
    'expanded',
    'disabled',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Color styles',
      description: 'The tonal-container sets, the tone sets and surface.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'size',
      title: 'Sizes',
      description: 'Small (56), medium (80) and large (96).',
      source: 'spec',
      knob: 'size',
    },
    {
      id: 'label',
      title: 'Label',
      source: 'spec',
      knob: 'label',
      values: ['Create', 'Save draft'],
    },
    {
      id: 'icon',
      title: 'Icon',
      description: 'The icon is optional: an extended FAB may read as text alone.',
      source: 'catalog',
      knob: 'icon',
    },
    {
      id: 'expanded',
      title: 'Expand and collapse',
      description: 'Static, the collapsed square and the expanded icon-and-label form.',
      source: 'catalog',
      knob: 'expanded',
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
    },
  ],
} satisfies Entry
