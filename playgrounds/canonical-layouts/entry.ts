/**
 * Canonical layouts (`canonical-layouts`) — the registry entry: what the catalog
 * lists, the knob view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'canonical-layouts',
  section: 'foundations',
  group: 'Layout',
  title: 'Canonical layouts',
  description: 'Canonical layouts adapt one content model to every window size, from a single pane to a list and a detail pane side by side.',
  spec: 'foundations/layout/canonical-examples',
  knobs: ['layout', 'selected'],
  examples: [
    {
      id: 'layout',
      title: 'Layouts',
      description: 'The list-detail, supporting-pane and feed compositions.',
      source: 'spec',
      knob: 'layout',
    },
    {
      id: 'selected',
      title: 'Selected item',
      description: 'The detail pane follows the mailbox the list starts on.',
      source: 'catalog',
      knob: 'selected',
      set: { layout: 'list-detail' },
    },
  ],
  stage: { height: 480 },
} satisfies Entry
