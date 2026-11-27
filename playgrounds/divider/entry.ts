/**
 * Divider (`divider`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'divider',
  section: 'components',
  group: 'Containment',
  title: 'Divider',
  description: 'Dividers are thin lines that group content in lists or other containers.',
  spec: 'components/divider',
  knobs: ['inset', 'orientation'],
  examples: [
    {
      id: 'inset',
      title: 'Inset',
      description: 'A full-width rule, then the three inset modes: 16dp of leading, trailing or both.',
      source: 'catalog',
      knob: 'inset',
    },
    {
      id: 'orientation',
      title: 'Orientation',
      description: 'A horizontal rule, then the vertical one that stretches with its row.',
      source: 'catalog',
      knob: 'orientation',
    },
  ],
} satisfies Entry
