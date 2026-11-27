/**
 * FAB (`fab`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'fab',
  section: 'components',
  group: 'Actions',
  title: 'FAB',
  description: 'FABs highlight the most common or important action on a screen.',
  spec: 'components/floating-action-button',
  knobs: [
    'component',
    'variant',
    'size',
    'icon',
    'shape',
    'disabled',
  ],
  examples: [
    {
      id: 'component',
      title: 'Components',
      description: 'The regular FAB, and the Expressive one that morphs its silhouette.',
      source: 'catalog',
      knob: 'component',
    },
    {
      id: 'variant',
      title: 'Color styles',
      description: 'The tonal-container sets, the tone sets and surface.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'size',
      title: 'Sizes',
      description: 'Small (40), regular (56), medium (80) and large (96).',
      source: 'spec',
      knob: 'size',
    },
    {
      id: 'shape',
      title: 'Animated shape',
      description: 'The circle, and the 9-sided cookie it morphs into.',
      source: 'catalog',
      knob: 'shape',
      set: { component: 'animated' },
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
    },
  ],
} satisfies Entry
