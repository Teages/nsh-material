/**
 * Radio button (`radio-button`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'radio-button',
  section: 'components',
  group: 'Selection',
  title: 'Radio button',
  description: 'Radio buttons let people select one option from a set of options.',
  spec: 'components/radio-button',
  knobs: [
    'component',
    'checked',
    'value',
    'label',
    'disabled',
  ],
  examples: [
    {
      id: 'component',
      title: 'Standalone and group',
      description: 'One radio on its own, and the single-select group.',
      source: 'spec',
      knob: 'component',
      set: { checked: true, value: 'beta' },
    },
    {
      id: 'checked',
      title: 'Checked',
      description: 'The dot shows the selection.',
      source: 'spec',
      knob: 'checked',
      set: { label: 'Standalone radio' },
    },
    {
      id: 'value',
      title: 'Selection',
      description: 'The group never deselects: a selected row is a no-op.',
      source: 'spec',
      knob: 'value',
      set: { component: 'group' },
    },
    {
      id: 'label',
      title: 'Label',
      description: 'A label turns the 40dp circle into the 48dp row.',
      source: 'spec',
      knob: 'label',
      values: ['Standalone radio', 'A longer label'],
      set: { component: 'radio' },
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
      set: { checked: true, label: 'Archive kept' },
    },
  ],
} satisfies Entry
