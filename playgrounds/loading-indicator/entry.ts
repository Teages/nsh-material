/**
 * Loading indicator (`loading-indicator`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'loading-indicator',
  section: 'components',
  group: 'Communication',
  title: 'Loading indicator',
  description: 'Loading indicators show the progress of a short wait.',
  spec: 'components/loading-indicator',
  knobs: [
    'kind',
    'determinate',
    'progress',
    'size',
  ],
  examples: [
    {
      id: 'kind',
      title: 'Plain and contained',
      description: 'The bare morph and the same morph inside its container.',
      source: 'catalog',
      knob: 'kind',
    },
    {
      id: 'determinate',
      title: 'Determinate',
      description: 'The morph loop, and the shape frozen at a known value.',
      source: 'catalog',
      knob: 'determinate',
      set: { progress: 0.4 },
    },
    {
      id: 'progress',
      title: 'Known progress',
      description: 'The frozen shape at the ends and the middle of its range.',
      source: 'catalog',
      knob: 'progress',
      values: [0, 0.5, 1],
      set: { determinate: true },
    },
    {
      id: 'size',
      title: 'Sizes',
      description: 'The default footprint and two larger ones.',
      source: 'catalog',
      knob: 'size',
      values: [48, 96, 160],
    },
  ],
} satisfies Entry
