/**
 * Type scale (`type-scale`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'type-scale',
  section: 'styles',
  group: 'Typography',
  title: 'Type scale',
  description:
    'The type scale sets 15 baseline styles, from display large down to label small, that keep type consistent across a product.',
  spec: 'styles/typography/type-scale-tokens',
  knobs: ['role', 'text'],
  examples: [
    {
      id: 'scale',
      title: 'Type scale',
      description: 'Display, headline, title, body and label roles, each in large, medium and small.',
      source: 'spec',
      knob: 'role',
    },
  ],
} satisfies Entry
