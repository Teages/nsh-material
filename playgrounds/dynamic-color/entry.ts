/**
 * Dynamic color (`dynamic-color`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'dynamic-color',
  section: 'styles',
  group: 'Color',
  title: 'Dynamic color',
  description:
'Dynamic color derives a scheme from a source color, such as a user\'s wallpaper or the content of an app.',
  spec: 'styles/color/dynamic/choosing-a-source',
  knobs: ['cover', 'source', 'variant'],
  examples: [
    {
      id: 'cover',
      title: 'Content-based',
      description:
        'A source extracted from the pixels of real content, then a content scheme from it.',
      source: 'spec',
      knob: 'cover',
      set: { variant: 'content' },
    },
    {
      id: 'source',
      title: 'User-generated',
      description: 'Four sources a person may choose, each generating its own scheme.',
      source: 'spec',
      knob: 'source',
      values: [
        '#6750a4',
        '#00696e',
        '#b3261e',
        '#7d5260',
      ],
    },
    {
      id: 'variant',
      title: 'Variants',
      description: 'The nine official variants from one source.',
      source: 'catalog',
      knob: 'variant',
    },
  ],
} satisfies Entry
