/**
 * Dialogs (`dialogs`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'dialogs',
  section: 'components',
  group: 'Containment',
  title: 'Dialogs',
  description: 'Dialogs provide important prompts in a user flow.',
  spec: 'components/dialogs',
  knobs: [
    'component',
    'open',
    'icon',
    'headline',
    'children',
    'form',
    'divider',
    'confirm',
    'dismiss',
  ],
  examples: [
    {
      id: 'variants',
      title: 'Variants',
      description: 'The basic dialog over its scrim, and the full-screen task surface.',
      source: 'spec',
      knob: 'component',
    },
    {
      id: 'icon',
      title: 'With icon',
      description: 'The optional icon above the headline.',
      source: 'spec',
      knob: 'icon',
    },
    {
      id: 'headline',
      title: 'Headline',
      description: 'A short headline, and one that wraps.',
      source: 'catalog',
      knob: 'headline',
      values: ['Delete item?', 'Permanently remove this item from your library?'],
    },
    {
      id: 'form',
      title: 'Form',
      description: 'A field in the form slot, with the body above it.',
      source: 'catalog',
      knob: 'form',
    },
    {
      id: 'divider',
      title: 'Divider',
      description: 'The optional rule between the body and the actions.',
      source: 'spec',
      knob: 'divider',
    },
  ],
} satisfies Entry
