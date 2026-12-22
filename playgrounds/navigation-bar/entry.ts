/**
 * Navigation bar (`navigation-bar`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'navigation-bar',
  section: 'components',
  group: 'Navigation',
  title: 'Navigation bar',
  description: 'Navigation bars let people switch between UI views on smaller devices.',
  spec: 'components/navigation-bar',
  knobs: [
    'component',
    'items',
    'variant',
    'arrangement',
    'value',
  ],
  examples: [
    {
      id: 'component',
      title: 'Bar and floating',
      description: 'The standard navigation bar, and the floating pill whose full-content indicator encloses both icon and label.',
      source: 'spec',
      knob: 'component',
    },
    {
      id: 'variant',
      title: 'Variants',
      description: 'The Expressive short bar, and the baseline 80dp set.',
      source: 'spec',
      knob: 'variant',
      set: { component: 'bar' },
    },
    {
      id: 'items',
      title: 'Item sets',
      description: 'Badged destinations, the horizontal item, the label rule, and a disabled destination.',
      source: 'catalog',
      knob: 'items',
    },
    {
      id: 'arrangement',
      title: 'Arrangement',
      description: 'Equal weight, and the centered group that leaves the ends empty.',
      source: 'catalog',
      knob: 'arrangement',
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'One destination carries the indicator; an unread badge hides while its destination is selected.',
      source: 'spec',
      knob: 'value',
      set: { items: 'badges' },
    },
    {
      id: 'floating-items',
      title: 'Floating items',
      description: 'Badged, horizontal (icon before label) and disabled destinations in the floating pill.',
      source: 'catalog',
      knob: 'items',
      values: [
        'standard',
        'badges',
        'horizontal',
        'disabled',
      ],
      set: { component: 'floating' },
    },
  ],
} satisfies Entry
