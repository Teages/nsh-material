/**
 * FAB menu (`fab-menu`) — the registry entry: what the catalog lists, the knob
 * view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'fab-menu',
  section: 'components',
  group: 'Actions',
  title: 'FAB menu',
  description: 'The FAB menu opens from a FAB to show related actions.',
  spec: 'components/fab-menu',
  knobs: [
    'items',
    'open',
    'label',
    'fabVariant',
    'size',
    'disabled',
  ],
  examples: [
    {
      id: 'items',
      title: 'Items',
      description: 'One open column; the preset knob switches between two, three, six and the disabled row.',
      source: 'spec',
      knob: 'items',
      values: ['three'],
      set: { open: true },
    },
    {
      id: 'open',
      title: 'Open state',
      description: 'The closed anchor, and the open column of rows above it.',
      source: 'catalog',
      knob: 'open',
    },
    {
      id: 'label',
      title: 'Anchor label',
      description: 'An icon-only anchor, and the extended labeled one.',
      source: 'catalog',
      knob: 'label',
      values: ['Create', 'New post'],
    },
    {
      id: 'fab-variant',
      title: 'Color styles',
      description: 'The tonal-container sets, the tone sets and surface.',
      source: 'catalog',
      knob: 'fabVariant',
    },
    {
      id: 'size',
      title: 'Anchor sizes',
      description: 'Small (40), regular (56), medium (80) and large (96).',
      source: 'catalog',
      knob: 'size',
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
    },
  ],
  stage: { height: 480 },
} satisfies Entry
