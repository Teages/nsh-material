/**
 * Corner radius scale (`corner-radius-scale`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'corner-radius-scale',
  section: 'styles',
  group: 'Shape',
  title: 'Corner radius scale',
  description:
'Corner radius tokens run from extra small to fully rounded and set the shape of every Material component.',
  spec: 'styles/shape/corner-radius-scale',
  knobs: ['corner', 'size'],
  examples: [
    {
      id: 'scale',
      title: 'Corner radius scale',
      description:
        'None, extra small, small, medium, large, large increased, extra large, extra large increased, extra extra large and fully rounded.',
      source: 'spec',
      knob: 'corner',
    },
    {
      id: 'size',
      title: 'Container size',
      description: 'One token on three containers, to show that full follows the container.',
      source: 'catalog',
      knob: 'size',
      values: [48, 96, 160],
      set: { corner: 'full' },
    },
  ],
} satisfies Entry
