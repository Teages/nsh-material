/**
 * App bar with search (`app-bar-with-search`) — the registry entry: what the
 * catalog lists, the knob view's knobs and its examples. Pure data: the docs
 * read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'app-bar-with-search',
  section: 'components',
  group: 'Navigation',
  title: 'App bar with search',
  description: 'An app bar with a navigation slot, an integrated search field and trailing actions.',
  spec: 'components/search',
  knobs: [
    'leading',
    'actions',
    'searchBarAlignment',
    'searchBarWidth',
    'searchBarMaxWidth',
    'scrollBehavior',
    'scrollOffset',
    'disabled',
  ],
  examples: [
    {
      id: 'leading',
      title: 'Leading icon',
      description: 'The navigation slot before the search field, from none to a caller icon.',
      source: 'spec',
      knob: 'leading',
    },
    {
      id: 'actions',
      title: 'Actions',
      description: 'Trailing actions after the search field.',
      source: 'spec',
      knob: 'actions',
      set: { leading: 'none' },
    },
    {
      id: 'alignment',
      title: 'Alignment',
      description: 'The field sits at the start, center or end of the free span between the slots.',
      source: 'spec',
      knob: 'searchBarAlignment',
    },
    {
      id: 'width',
      title: 'Width policy',
      description: 'Bounded fills up to 720dp; adaptive fills up to 312dp and takes half the span after it.',
      source: 'spec',
      knob: 'searchBarWidth',
      set: { actions: 'none', leading: 'none' },
    },
    {
      id: 'max-width',
      title: 'Maximum width',
      description: 'The adaptive policy capped by a caller maximum.',
      source: 'catalog',
      knob: 'searchBarMaxWidth',
      values: [0, 480],
      set: { searchBarWidth: 'adaptive', actions: 'none', leading: 'none' },
    },
    {
      id: 'scroll',
      title: 'Scroll behaviors',
      description: '`enterAlways` gives up its height with the offset; the single-row bar stays pinned under the collapsing behaviors.',
      source: 'spec',
      knob: 'scrollBehavior',
      set: { scrollOffset: 120 },
    },
    {
      id: 'scroll-offset',
      title: 'Scroll offset',
      description: 'The offset a scroll behavior reacts to.',
      source: 'catalog',
      knob: 'scrollOffset',
      values: [0, 120],
      set: { scrollBehavior: 'exitUntilCollapsed' },
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'spec',
      knob: 'disabled',
    },
  ],
} satisfies Entry
