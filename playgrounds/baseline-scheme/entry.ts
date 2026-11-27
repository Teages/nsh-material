/**
 * Baseline scheme (`baseline-scheme`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'baseline-scheme',
  section: 'styles',
  group: 'Color',
  title: 'Baseline scheme',
  description:
'The baseline scheme is the default static palette Material uses when a product supplies no colors of its own.',
  spec: 'styles/color/static/baseline',
  knobs: ['role', 'contrast'],
  examples: [
    {
      id: 'palette',
      title: 'Baseline palette',
      description:
        'Every role the baseline scheme publishes, in the scheme\'s own order, at the stage\'s appearance.',
      source: 'spec',
      knob: 'role',
    },
    {
      id: 'contrast',
      title: 'Contrast levels',
      description:
        'The baseline\'s default, medium and high contrast layers for primary.',
      source: 'catalog',
      knob: 'contrast',
      set: { role: 'primary' },
    },
  ],
} satisfies Entry
