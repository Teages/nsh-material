/**
 * Navigation rail (`navigation-rail`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'navigation-rail',
  section: 'components',
  group: 'Navigation',
  title: 'Navigation rail',
  description: 'Navigation rails let people switch between UI views on mid-sized devices.',
  spec: 'components/navigation-rail',
  stage: { height: 576 },
  knobs: [
    'items',
    'variant',
    'width',
    'modal',
    'alignment',
    'orientation',
    'alwaysShowLabel',
    'header',
    'dismissible',
    'hideOnCollapse',
    'responsive',
    'value',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Collapsed and expanded',
      description: 'The icon-only rail, and the wider one with side-by-side items.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'items',
      title: 'Item sets',
      description: 'Badged destinations, a long list for the alignments, and a disabled destination.',
      source: 'catalog',
      knob: 'items',
    },
    {
      id: 'width',
      title: 'Collapsed width',
      description: 'The 96dp wide rail (the default) and the 80dp narrow one.',
      source: 'spec',
      knob: 'width',
      set: { variant: 'collapsed' },
    },
    {
      id: 'modal',
      title: 'Modal styling',
      description: 'The expanded rail\'s standard surface, and the modal surface a side sheet shares.',
      source: 'spec',
      knob: 'modal',
      set: { variant: 'expanded' },
    },
    {
      id: 'alignment',
      title: 'Alignment',
      description: 'The destination group at the top, centered, and at the bottom (the header stays top-aligned).',
      source: 'catalog',
      knob: 'alignment',
      set: { items: 'standard' },
    },
    {
      id: 'orientation',
      title: 'Item orientation',
      description: 'Icon over label, or the expanded set with the label beside it.',
      source: 'catalog',
      knob: 'orientation',
      set: { variant: 'expanded' },
    },
    {
      id: 'labels',
      title: 'Labels',
      description: 'With labels always shown, and with unselected labels hidden until selected.',
      source: 'catalog',
      knob: 'alwaysShowLabel',
      set: { variant: 'collapsed' },
    },
    {
      id: 'header',
      title: 'Header',
      description: 'No header, the built-in menu affordance, and a caller FAB.',
      source: 'catalog',
      knob: 'header',
    },
    {
      id: 'dismissible',
      title: 'Dismissible modal',
      description: 'The expanded rail over a scrim, dismissed by the scrim or Escape. With hideOnCollapse false the collapsed rail stays inline and the overlay opens over it.',
      source: 'catalog',
      knob: 'dismissible',
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'One destination carries the indicator.',
      source: 'spec',
      knob: 'value',
      set: { variant: 'expanded' },
    },
  ],
} satisfies Entry
