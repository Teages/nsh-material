/**
 * Side sheets (`side-sheets`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'side-sheets',
  section: 'components',
  group: 'Containment',
  title: 'Side sheets',
  description: 'Side sheets show secondary content anchored to the side of the screen.',
  spec: 'components/side-sheets',
  knobs: [
    'variant',
    'open',
    'headline',
    'leadingIcon',
    'actions',
    'divider',
    'width',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Standard and modal',
      description: 'A standard sheet docks beside the content it complements; a modal one sits over a scrim.',
      source: 'spec',
      knob: 'variant',
      set: { open: false },
    },
    {
      id: 'leading-icon',
      title: 'Leading icon',
      description: 'The header\'s icon slot, or the headline on its own.',
      source: 'catalog',
      knob: 'leadingIcon',
      set: { variant: 'standard', open: true },
    },
    {
      id: 'actions',
      title: 'Actions',
      description: 'The pinned action row, dismissive action first.',
      source: 'spec',
      knob: 'actions',
      set: { variant: 'standard', open: true },
    },
    {
      id: 'divider',
      title: 'Divider',
      description: 'The optional hairline above the action row.',
      source: 'catalog',
      knob: 'divider',
      set: { variant: 'standard', open: true },
    },
    {
      id: 'width',
      title: 'Width',
      description: 'The 256dp default and the hub\'s 400dp maximum.',
      source: 'spec',
      knob: 'width',
      values: [256, 400],
      set: { variant: 'standard', open: true },
    },
  ],
} satisfies Entry
