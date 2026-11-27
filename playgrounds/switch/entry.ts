/**
 * Switch (`switch`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'switch',
  section: 'components',
  group: 'Selection',
  title: 'Switch',
  description: 'Switches toggle the selection of an item on or off.',
  spec: 'components/switch',
  knobs: ['checked', 'icons', 'disabled'],
  examples: [
    {
      id: 'checked',
      title: 'States',
      description: 'Off and on, side by side.',
      source: 'spec',
      knob: 'checked',
    },
    {
      id: 'icons',
      title: 'Icons',
      description: 'The hub\'s three icon configurations.',
      source: 'spec',
      knob: 'icons',
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
    },
  ],
} satisfies Entry
