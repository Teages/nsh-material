/**
 * Easing and duration (`motion-easing`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'motion-easing',
  section: 'styles',
  group: 'Motion',
  title: 'Easing and duration',
  description:
    'Easing curves and duration tokens time a transition, and the legacy system still drives transitions in Material 3.',
  spec: 'styles/motion/easing-and-duration/tokens-specs',
  knobs: ['easing', 'duration'],
  examples: [
    {
      id: 'easing',
      title: 'Easing curves',
      description: 'The emphasized and standard curve sets, each playing over medium4 (400 ms).',
      source: 'spec',
      knob: 'easing',
      set: { duration: 'medium4' },
    },
    {
      id: 'duration',
      title: 'Duration tokens',
      description: 'The four-step duration scale and its effect variants, each on the emphasized curve.',
      source: 'spec',
      knob: 'duration',
      set: { easing: 'emphasized' },
    },
  ],
} satisfies Entry
