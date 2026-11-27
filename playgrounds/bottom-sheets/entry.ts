/**
 * Bottom sheets (`bottom-sheets`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'bottom-sheets',
  section: 'components',
  group: 'Containment',
  title: 'Bottom sheets',
  description: 'Bottom sheets show secondary content anchored to the bottom of the screen.',
  spec: 'components/bottom-sheets',
  knobs: [
    'open',
    'variant',
    'dragHandle',
    'peekHeight',
    'expanded',
    'children',
  ],
  examples: [
    {
      id: 'variants',
      title: 'Variants',
      description: 'The modal (a trigger and an overlay over the screen) and the standard inline dock.',
      source: 'spec',
      knob: 'variant',
    },
    {
      id: 'drag-handle',
      title: 'Drag handle',
      description: 'The handle is optional; without it the sheet is content alone.',
      source: 'spec',
      knob: 'dragHandle',
    },
    {
      id: 'peek-height',
      title: 'Peek height',
      description: 'A peek anchors the standard dock, which then opens between its collapsed and expanded heights. 104 is one row under the handle.',
      source: 'catalog',
      knob: 'peekHeight',
      values: [0, 104, 200],
      set: { variant: 'standard' },
    },
    {
      id: 'expanded',
      title: 'Expanded',
      description: 'The anchored dock\'s controlled anchor: left to the component, then collapsed and expanded by the caller.',
      source: 'catalog',
      knob: 'expanded',
      set: { variant: 'standard', peekHeight: 104 },
    },
    {
      id: 'content',
      title: 'Content',
      description: 'The sheet is a surface for the caller\'s content: text, a list, or a list that scrolls inside the sheet.',
      source: 'catalog',
      knob: 'children',
      set: { variant: 'standard' },
    },
  ],
} satisfies Entry
