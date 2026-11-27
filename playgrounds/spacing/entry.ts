/**
 * Spacing (`spacing`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'spacing',
  section: 'styles',
  group: 'Spacing',
  title: 'Spacing',
  description:
    'Spacing is the distance around and between elements, measured on a scale built from an 8dp base unit.',
  spec: 'styles/spacing/overview',
  knobs: ['token'],
  examples: [
    {
      id: 'tokens',
      title: 'Spacing tokens',
      description: 'Every system spacing token; each bar is exactly its token\'s width.',
      source: 'spec',
      knob: 'token',
    },
  ],
} satisfies Entry
