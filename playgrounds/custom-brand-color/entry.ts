/**
 * Custom brand color (`custom-brand-color`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'custom-brand-color',
  section: 'styles',
  group: 'Color',
  title: 'Custom brand color',
  description:
'A custom brand color replaces the baseline source color so a static scheme carries a product\'s own identity.',
  spec: 'styles/color/static/custom-brand',
  knobs: ['source', 'variant', 'contrast'],
  examples: [
    {
      id: 'brands',
      title: 'Brands',
      description: 'Three product sources, each generating its own scheme.',
      source: 'spec',
      knob: 'source',
      values: ['#0061a4', '#2e7d32', '#b3261e'],
    },
    {
      id: 'variant',
      title: 'Variants',
      description: 'The nine official variants from one brand source.',
      source: 'catalog',
      knob: 'variant',
    },
    {
      id: 'contrast',
      title: 'Contrast',
      description: 'The official contrast range, from -1 to 1, at one brand source.',
      source: 'catalog',
      knob: 'contrast',
    },
  ],
} satisfies Entry
