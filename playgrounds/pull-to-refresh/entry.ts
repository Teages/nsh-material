/**
 * Pull to refresh (`pull-to-refresh`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'pull-to-refresh',
  section: 'components',
  group: 'Communication',
  title: 'Pull to refresh',
  description: 'Pull to refresh lets people reload content by dragging it down.',
  spec: '',
  catalogOnly: true,
  knobs: [
    'refreshing',
    'indicator',
    'threshold',
    'disabled',
  ],
  examples: [
    {
      id: 'refreshing',
      title: 'Idle and refreshing',
      description: 'The pull chrome at rest, and the in-flight state it turns into.',
      source: 'catalog',
      knob: 'refreshing',
    },
    {
      id: 'indicator',
      title: 'Indicator',
      description: 'The M3 Expressive LoadingIndicator default, the baseline circular indicator, and caller-drawn content.',
      source: 'catalog',
      knob: 'indicator',
    },
    {
      id: 'threshold',
      title: 'Threshold',
      description: 'The pull distance that triggers a refresh.',
      source: 'catalog',
      knob: 'threshold',
      values: [40, 80, 160],
    },
    {
      id: 'disabled',
      title: 'Disabled',
      description: 'A disabled area refuses the refresh and the scroll.',
      source: 'catalog',
      knob: 'disabled',
    },
  ],
} satisfies Entry
