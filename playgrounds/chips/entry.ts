/**
 * Chips (`chips`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'chips',
  section: 'components',
  group: 'Selection',
  title: 'Chips',
  description:
    'Chips help people enter information, make selections, filter content, or trigger actions.',
  spec: 'components/chips',
  note:
    'Filter and input chips render their M3 Expressive styles by default; `appearance="baseline"` opts a chip or a whole group out. Assist and suggestion chips keep their baseline styles under both, and the M3 Expressive guidance for new designs is an extra-small button.',
  knobs: [
    'group',
    'selectionMode',
    'variant',
    'appearance',
    'label',
    'icon',
    'avatar',
    'selected',
    'elevated',
    'trailingIcon',
    'removable',
    'shapes',
    'disabled',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Variants',
      description: 'The four token sets: assist, filter, input and suggestion.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'appearance',
      title: 'Appearance',
      description:
        'The M3 Expressive filter chip (the default) against the M3 baseline one: 12dp corners and a 4dp element gap, then the static 8dp corner.',
      source: 'spec',
      knob: 'appearance',
      set: { variant: 'filter' },
    },
    {
      id: 'elevated',
      title: 'Elevated',
      description: 'The filter chip\'s flat and elevated forms.',
      source: 'spec',
      knob: 'elevated',
      set: { variant: 'filter' },
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'A filter chip left unset, unselected and selected.',
      source: 'spec',
      knob: 'selected',
      set: { variant: 'filter' },
    },
    {
      id: 'leading-icon',
      title: 'Leading icon',
      description: 'A selected filter chip swaps the icon for a check.',
      source: 'catalog',
      knob: 'icon',
      set: { variant: 'filter' },
    },
    {
      id: 'trailing-icon',
      title: 'Trailing icon',
      source: 'catalog',
      knob: 'trailingIcon',
      set: { variant: 'filter' },
    },
    {
      id: 'avatar',
      title: 'Input with avatar',
      description: 'The input chip\'s 24dp leading avatar.',
      source: 'catalog',
      knob: 'avatar',
      set: { variant: 'input' },
    },
    {
      id: 'remove',
      title: 'Remove action',
      description: 'An input chip with and without its trailing remove control.',
      source: 'spec',
      knob: 'removable',
      set: { variant: 'input' },
    },
    {
      id: 'shapes',
      title: 'Corner morphing',
      description:
        'The appearance\'s default ladder, androidx\'s own and a custom one. Select a chip to see it morph; the last two replace the default, an avatar chip\'s pill included.',
      source: 'catalog',
      knob: 'shapes',
      set: { variant: 'filter' },
    },
    {
      id: 'group',
      title: 'Chip group',
      description: 'One chip, and a group with one Tab stop and arrow-key focus.',
      source: 'catalog',
      knob: 'group',
    },
    {
      id: 'selection-mode',
      title: 'Selection model',
      description:
        'A multi-select group of checkboxes, and a single-select radio group whose selected chip is the Tab stop.',
      source: 'spec',
      knob: 'selectionMode',
      set: { group: 'group', variant: 'filter' },
    },
  ],
} satisfies Entry
