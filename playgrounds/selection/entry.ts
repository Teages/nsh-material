/**
 * Selection (`selection`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'selection',
  section: 'foundations',
  group: 'Interaction',
  title: 'Selection',
  description: 'Selection lets people choose items to act on with pointer, keyboard and modifier shortcuts.',
  spec: 'foundations/interaction/selection',
  knobs: [
    'kind',
    'disabledItems',
  ],
  examples: [
    {
      id: 'kind',
      title: 'Rows and chips',
      description: 'The same multi-selection controller over vertical list rows and wrapping chips.',
      source: 'spec',
      knob: 'kind',
    },
    {
      id: 'disabled-items',
      title: 'Disabled items',
      description: 'Disabled items stay visible, skip keyboard focus and ranges, and ignore presses.',
      source: 'catalog',
      knob: 'disabledItems',
    },
  ],
} satisfies Entry
