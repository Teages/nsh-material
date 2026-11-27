/**
 * Overview (`motion-overview`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'motion-overview',
  section: 'styles',
  group: 'Motion',
  title: 'Overview',
  description:
    'The motion physics system replaces easing curves with springs, so movement stays fluid and can be interrupted at any moment.',
  spec: 'styles/motion/overview/how-it-works',
  knobs: ['motionScheme', 'spring'],
  examples: [
    {
      id: 'schemes',
      title: 'Motion schemes',
      description: 'The expressive and standard fast spatial springs on the same track.',
      source: 'spec',
      knob: 'motionScheme',
      set: { spring: 'fastSpatial' },
    },
    {
      id: 'spring',
      title: 'Springs',
      description: 'The spatial and effects presets, at fast, default and slow speeds.',
      source: 'spec',
      knob: 'spring',
      set: { motionScheme: 'expressive' },
    },
  ],
} satisfies Entry
