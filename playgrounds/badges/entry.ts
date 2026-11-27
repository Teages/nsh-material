/**
 * Badges (`badges`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'badges',
  section: 'components',
  group: 'Communication',
  title: 'Badges',
  description: 'Badges show notifications, counts, or status information on navigation items and icons.',
  spec: 'components/badges',
  knobs: [
    'count',
    'label',
    'dot',
    'showZero',
    'host',
    'pin',
  ],
  examples: [
    {
      id: 'count',
      title: 'Count',
      description: 'A single digit, two digits, and the 999+ cap.',
      source: 'spec',
      knob: 'count',
      values: [1, 12, 1200],
    },
    {
      id: 'label',
      title: 'Label',
      description: 'A short text label makes the large pill, and wins over the count.',
      source: 'spec',
      knob: 'label',
      values: ['New', 'In review'],
    },
    {
      id: 'dot',
      title: 'Small dot',
      description: 'The bare 6dp dot, and the count pill it falls back to.',
      source: 'spec',
      knob: 'dot',
    },
    {
      id: 'show-zero',
      title: 'Zero count',
      description: 'A zero count stays hidden unless showZero asks for it.',
      source: 'catalog',
      knob: 'showZero',
      set: { count: 0 },
    },
    {
      id: 'host',
      title: 'Placement',
      description: 'Standalone, pinned to an icon, and pinned to an avatar.',
      source: 'catalog',
      knob: 'host',
    },
    {
      id: 'pin',
      title: 'Inside a slot',
      description: 'A badge built outside its host box pins to the box it is placed in.',
      source: 'catalog',
      knob: 'pin',
      set: { host: 'none', count: 8 },
    },
  ],
} satisfies Entry
