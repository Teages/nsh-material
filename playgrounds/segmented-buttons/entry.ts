/**
 * Segmented buttons (`segmented-buttons`) — the registry entry: what the catalog
 * lists, the knob view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'segmented-buttons',
  section: 'components',
  group: 'Actions',
  title: 'Segmented buttons',
  description: 'Segmented buttons help people select options, switch views, or sort elements.',
  spec: 'components/segmented-buttons',
  note: 'Segmented buttons are no longer recommended in the Material 3 expressive update. Use the connected button group instead, which has mostly the same functionality with an updated visual design.',
  knobs: ['options', 'value', 'multiple'],
  examples: [
    {
      id: 'options',
      title: 'Content',
      description: 'Labels, leading icons, icon-only segments and a disabled one.',
      source: 'catalog',
      knob: 'options',
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'Where the group starts: nothing, or one of the three days.',
      source: 'catalog',
      knob: 'value',
    },
    {
      id: 'multiple',
      title: 'Multi-select',
      description: 'One selected segment, then any number of them.',
      source: 'spec',
      knob: 'multiple',
      set: { value: 'Tue' },
    },
  ],
} satisfies Entry
