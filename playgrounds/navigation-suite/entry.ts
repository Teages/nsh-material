/**
 * Navigation suite (`navigation-suite`) — the registry entry: what the catalog
 * lists, the knob view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'navigation-suite',
  section: 'foundations',
  group: 'Layout',
  title: 'Navigation suite',
  description: 'A navigation suite swaps between a navigation bar, a rail and an opt-in drawer as the window size changes; expanded windows default to the expanded rail.',
  spec: 'foundations/layout/scaffold',
  catalogOnly: true,
  knobs: [
    'layout',
    'destinations',
    'value',
    'header',
    'headline',
    'railVariant',
    'railModal',
    'railOpen',
  ],
  examples: [
    {
      id: 'layout',
      title: 'Presentations',
      description: 'The bar, the rail and the explicit drawer opt-in, and the automatic choice for this window (expanded rail at expanded widths).',
      source: 'spec',
      knob: 'layout',
    },
    {
      id: 'destinations',
      title: 'Destinations',
      description: 'Four, five, and the grouped set the drawer alone can show.',
      source: 'spec',
      knob: 'destinations',
    },
    {
      id: 'value',
      title: 'Selection',
      description: 'The selected destination, one per instance.',
      source: 'spec',
      knob: 'value',
    },
    {
      id: 'rail-variant',
      title: 'Rail variant',
      description: 'The rail variant sweep: auto (expanded at expanded widths), collapsed, and expanded with its side-by-side items.',
      source: 'spec',
      knob: 'railVariant',
      set: { layout: 'rail' },
    },
    {
      id: 'header',
      title: 'Header',
      description: 'The header slot above the destinations, a menu button here.',
      source: 'catalog',
      knob: 'header',
      set: { layout: 'drawer' },
    },
    {
      id: 'headline',
      title: 'Headline',
      description: 'The drawer\'s headline row.',
      source: 'catalog',
      knob: 'headline',
      values: ['Mail', 'A longer headline'],
      set: { layout: 'drawer' },
    },
  ],
  stage: { height: 480 },
} satisfies Entry
