/**
 * Buttons (`buttons`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'buttons',
  section: 'components',
  group: 'Actions',
  title: 'Buttons',
  description: 'Buttons prompt most actions in a UI, with an optional leading icon.',
  spec: 'components/buttons',
  knobs: [
    'variant',
    'size',
    'shape',
    'label',
    'icon',
    'trailingIcon',
    'selected',
    'loading',
    'disabled',
    'fullWidth',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Variants',
      description: 'The five emphasis variants, side by side.',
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
      description: 'The resting pill and the square silhouette.',
      source: 'catalog',
      knob: 'shape',
    },
    {
      id: 'leading-icon',
      title: 'Leading icon',
      source: 'catalog',
      knob: 'icon',
    },
    {
      id: 'trailing-icon',
      title: 'Trailing icon',
      source: 'catalog',
      knob: 'trailingIcon',
    },
    {
      id: 'toggle',
      title: 'Toggle',
      description: 'A plain button, then the toggle unselected and selected.',
      source: 'spec',
      knob: 'selected',
    },
    {
      id: 'loading',
      title: 'Loading',
      source: 'catalog',
      knob: 'loading',
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
    },
  ],
} satisfies Entry
