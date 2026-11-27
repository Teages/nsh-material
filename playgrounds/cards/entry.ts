/**
 * Cards (`cards`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'cards',
  section: 'components',
  group: 'Containment',
  title: 'Cards',
  description: 'Cards display content and actions about a single subject.',
  spec: 'components/cards',
  knobs: [
    'variant',
    'onPress',
    'role',
    'disabled',
    'children',
  ],
  examples: [
    {
      id: 'variants',
      title: 'Variants',
      description: 'The three container treatments, filled, elevated and outlined.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'pressable',
      title: 'Static and pressable',
      description: 'Supplying the press callback is what makes the card a press host.',
      source: 'catalog',
      knob: 'onPress',
    },
    {
      id: 'role',
      title: 'Role',
      description: 'The press host is a button by default; a link is the caller\'s other choice.',
      source: 'catalog',
      knob: 'role',
      set: { onPress: true },
    },
    {
      id: 'disabled',
      title: 'Disabled',
      description: 'A disabled card takes no press and paints its disabled rows.',
      source: 'spec',
      knob: 'disabled',
      set: { onPress: true },
    },
    {
      id: 'content',
      title: 'Content',
      description: 'Text, a media block, or the actions a non-actionable card may hold.',
      source: 'catalog',
      knob: 'children',
      set: { variant: 'outlined' },
    },
  ],
} satisfies Entry
