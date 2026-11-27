/**
 * Shape morph (`shape-morph`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'shape-morph',
  section: 'styles',
  group: 'Shape',
  title: 'Shape morph',
  description:
'Shape morph animates a component between two shapes to mark a state change or an action in progress.',
  spec: 'styles/shape/shape-morph',
  knobs: ['from', 'to', 'progress'],
  examples: [
    {
      id: 'progress',
      title: 'Progress',
      description: 'Soft burst to pentagon, sampled at five progress steps.',
      source: 'spec',
      knob: 'progress',
      values: [0, 0.25, 0.5, 0.75, 1],
    },
    {
      id: 'targets',
      title: 'Targets',
      description: 'Soft burst morphing into each shape of the loading indicator cycle.',
      source: 'catalog',
      knob: 'to',
      set: { progress: 1 },
    },
  ],
} satisfies Entry
