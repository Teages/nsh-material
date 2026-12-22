/**
 * Transitions (`motion-transitions`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'motion-transitions',
  section: 'styles',
  group: 'Motion',
  title: 'Transitions',
  description:
    'Transition patterns connect screens and states so people keep their sense of place while they navigate.',
  spec: 'styles/motion/transitions/transition-patterns',
  knobs: ['pattern'],
  examples: [
    {
      id: 'pattern',
      title: 'Patterns',
      description: 'The transition patterns, each with the trigger that plays it, plus the NavigationTransitions shared-axis preset.',
      source: 'spec',
      knob: 'pattern',
    },
  ],
} satisfies Entry
