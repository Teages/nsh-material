/**
 * Emphasized type (`emphasized-type`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'emphasized-type',
  section: 'styles',
  group: 'Typography',
  title: 'Emphasized type',
  description:
    'Emphasized type styles add weight and tighter spacing to highlight the moments that matter most.',
  spec: 'styles/typography/overview',
  knobs: ['role', 'emphasized', 'text'],
  examples: [
    {
      id: 'roles',
      title: 'Emphasized roles',
      description: 'All 15 roles in the emphasized set.',
      source: 'spec',
      knob: 'role',
      set: { emphasized: true },
    },
    {
      id: 'emphasis',
      title: 'Baseline and emphasized',
      description: 'The same role in both sets, for comparing weight and tracking.',
      source: 'spec',
      knob: 'emphasized',
      set: { role: 'headlineLarge' },
    },
  ],
} satisfies Entry
