/**
 * Elevation levels (`elevation-levels`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'elevation-levels',
  section: 'styles',
  group: 'Elevation',
  title: 'Elevation levels',
  description:
'Elevation is the distance between two surfaces on the z-axis, expressed in levels 0 to 5.',
  spec: 'styles/elevation/overview',
  knobs: ['level', 'tonal'],
  examples: [
    {
      id: 'levels',
      title: 'Elevation levels',
      description: 'Level 0 through level 5, from resting on the surface to raised above it.',
      source: 'spec',
      knob: 'level',
      values: [0, 1, 2, 3, 4, 5],
    },
    {
      id: 'tonal',
      title: 'Surface tonal elevation',
      description: 'The tonal surface colors that raise a surface without a shadow, at level 3.',
      source: 'catalog',
      knob: 'tonal',
      set: { level: 3 },
    },
  ],
} satisfies Entry
