/**
 * Checkbox (`checkbox`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'checkbox',
  section: 'components',
  group: 'Selection',
  title: 'Checkbox',
  description:
'Checkboxes let people select one or more items from a list, or turn an item on or off.',
  spec: 'components/checkbox',
  knobs: [
    'checked',
    'label',
    'disabled',
    'error',
    'roundedStrokes',
  ],
  examples: [
    {
      id: 'states',
      title: 'States',
      description: 'Unchecked, mixed and checked.',
      source: 'spec',
      knob: 'checked',
    },
    {
      id: 'label',
      title: 'Label',
      description: 'A label turns the box into the 48dp row.',
      source: 'spec',
      knob: 'label',
      values: ['Accept terms', 'A longer label'],
    },
    {
      id: 'error',
      title: 'Error',
      description: 'The error set recolours the outline, container, mark and state layers.',
      source: 'spec',
      knob: 'error',
      set: { label: 'Accept terms' },
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
      set: { checked: 'checked' },
    },
    {
      id: 'rounded-strokes',
      title: 'Rounded strokes',
      description: 'Expressive rounded strokes; the mixed dash follows the stroke.',
      source: 'catalog',
      knob: 'roundedStrokes',
      set: { checked: 'mixed' },
    },
  ],
} satisfies Entry
