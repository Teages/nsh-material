/**
 * Icons (`icons`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'icons',
  section: 'styles',
  group: 'Icons',
  title: 'Icons',
  description: 'Icons are small symbols that identify actions, categories and states at a glance.',
  spec: 'styles/icons/overview',
  knobs: ['name', 'size', 'strokeWidth'],
  examples: [
    {
      id: 'icon-set',
      title: 'Icon set',
      description: 'Every icon the library draws, at the default size.',
      source: 'catalog',
      knob: 'name',
    },
    {
      id: 'sizes',
      title: 'Sizes',
      description: '20, 24, 40 and 48 dp.',
      source: 'spec',
      knob: 'size',
      values: [20, 24, 40, 48],
    },
    {
      id: 'stroke-width',
      title: 'Stroke width',
      description: 'The 1, 2 and 3 unit weights on the 24-unit grid.',
      source: 'catalog',
      knob: 'strokeWidth',
      values: [1, 2, 3],
    },
  ],
} satisfies Entry
