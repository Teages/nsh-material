/**
 * Tabs (`tabs`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'tabs',
  section: 'components',
  group: 'Navigation',
  title: 'Tabs',
  description: 'Tabs organize content across different screens and views.',
  spec: 'components/tabs',
  knobs: [
    'items',
    'variant',
    'scrollable',
    'align',
    'indicator',
    'value',
  ],
  examples: [
    {
      id: 'items',
      title: 'Item sets',
      description: 'Text tabs, stacked icons (which raise the primary row to 64dp), and the leading-icon composition.',
      source: 'catalog',
      knob: 'items',
    },
    {
      id: 'variant',
      title: 'Variants',
      description: 'The primary 3dp inset indicator, and the secondary full-width one.',
      source: 'spec',
      knob: 'variant',
      set: { items: 'icons' },
    },
    {
      id: 'scrollable',
      title: 'Scrollable',
      description: 'A row of eight tabs, fixed and scrolled.',
      source: 'spec',
      knob: 'scrollable',
      set: { items: 'many' },
    },
    {
      id: 'align',
      title: 'Alignment',
      description: 'The tab group at the start of the row, and centered.',
      source: 'catalog',
      knob: 'align',
    },
    {
      id: 'indicator',
      title: 'Custom indicator',
      description: 'The default sliding bar, and a caller-drawn pill in its place.',
      source: 'spec',
      knob: 'indicator',
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'The indicator sits under the selected tab.',
      source: 'spec',
      knob: 'value',
      set: { items: 'many' },
    },
  ],
} satisfies Entry
