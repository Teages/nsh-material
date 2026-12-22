/**
 * Menus (`menus`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'menus',
  section: 'components',
  group: 'Selection',
  title: 'Menus',
  description: 'Menus display a list of choices on a temporary surface.',
  spec: 'components/menus',
  knobs: [
    'component',
    'variant',
    'color',
    'align',
    'gap',
    'items',
    'selected',
    'scrollable',
    'maxHeight',
    'focusOnOpen',
    'label',
    'disabled',
    'value',
  ],
  examples: [
    {
      id: 'component',
      title: 'Components',
      description: 'The anchored menu and the three field-triggered forms built on it.',
      source: 'catalog',
      knob: 'component',
    },
    {
      id: 'variant',
      title: 'Variant',
      description: 'The Expressive vertical menu (default) and the baseline menu opt-in.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'color',
      title: 'Expressive color',
      description: 'The standard and vibrant color styles of the expressive menu.',
      source: 'catalog',
      knob: 'color',
      set: { variant: 'expressive' },
    },
    {
      id: 'groups',
      title: 'Grouped surfaces',
      description: 'Expressive menu groups as separate rounded surfaces separated by a transparent gap.',
      source: 'spec',
      knob: 'items',
      values: ['groups'],
    },
    {
      id: 'items',
      title: 'Item anatomy',
      description: 'Plain rows, rows with a leading icon, supporting text and a shortcut, a divided group, grouped surfaces and a cascading row.',
      source: 'catalog',
      knob: 'items',
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'Which row carries the trailing check.',
      source: 'spec',
      knob: 'selected',
      set: { items: 'grouped' },
    },
    {
      id: 'scrollable',
      title: 'Scrollable',
      description: 'A long menu held under the height cap, scrolling with a persistent scrollbar.',
      source: 'spec',
      knob: 'scrollable',
      set: { items: 'long' },
    },
    {
      id: 'align',
      title: 'Alignment',
      description: 'The panel below the trigger and above it.',
      source: 'catalog',
      knob: 'align',
    },
    {
      id: 'gap',
      title: 'Gap',
      description: 'The distance between the trigger\'s edge and the panel.',
      source: 'catalog',
      knob: 'gap',
    },
    {
      id: 'disabled',
      title: 'Disabled',
      description: 'The exposed dropdown enabled and disabled.',
      source: 'spec',
      knob: 'disabled',
      set: { component: 'exposed' },
    },
  ],
  stage: { minHeight: 520 },
} satisfies Entry
