/**
 * Window size classes (`window-size-classes`) — the registry entry: what the
 * catalog lists, the knob view's knobs and its examples. Pure data: the docs
 * read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'window-size-classes',
  section: 'foundations',
  group: 'Layout',
  title: 'Window size classes',
  description: 'Window size classes are breakpoints that describe how much room an app has: compact, medium, expanded, large and extra-large.',
  spec: 'foundations/layout/breakpoints',
  knobs: ['width'],
  examples: [
    {
      id: 'width',
      title: 'The scale',
      description: 'One width per class, from compact to extra-large.',
      source: 'spec',
      knob: 'width',
      values: [320, 700, 1000, 1300, 1700],
    },
  ],
} satisfies Entry
