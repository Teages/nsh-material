/**
 * Button groups (`button-groups`) — the registry entry: what the catalog lists,
 * the knob view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'button-groups',
  section: 'components',
  group: 'Actions',
  title: 'Button groups',
  description: 'Button groups organize buttons and add interactions between them.',
  spec: 'components/button-groups',
  knobs: [
    'variant',
    'size',
    'shape',
    'options',
    'value',
    'multiple',
    'orientation',
    'stretch',
    'expandOnPress',
    'overflow',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Variants',
      description: 'The connected silhouette and the standard set of independent buttons.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'size',
      title: 'Sizes',
      description: 'XS, S, M, L and XL.',
      source: 'spec',
      knob: 'size',
    },
    {
      id: 'shape',
      title: 'Shape',
      description: 'The standard group\'s square default, and the round silhouette; a selected segment flips either.',
      source: 'spec',
      knob: 'shape',
      values: ['auto', 'round'],
      set: { variant: 'standard' },
    },
    {
      id: 'options',
      title: 'Content',
      description: 'Label-and-icon segments, icon-only ones, a caller-built item and a disabled one.',
      source: 'catalog',
      knob: 'options',
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'The selection the group starts with.',
      source: 'catalog',
      knob: 'value',
    },
    {
      id: 'multiple',
      title: 'Multi-select',
      description: 'One selected segment, then any number of them.',
      source: 'catalog',
      knob: 'multiple',
      set: { value: 'Starred' },
    },
    {
      id: 'orientation',
      title: 'Orientation',
      description: 'The row, and the same tokens transposed into a column.',
      source: 'spec',
      knob: 'orientation',
    },
    {
      id: 'overflow',
      title: 'Overflow',
      description: 'The trailing trigger collapses the last one or two segments into a menu.',
      source: 'catalog',
      knob: 'overflow',
    },
  ],
} satisfies Entry
