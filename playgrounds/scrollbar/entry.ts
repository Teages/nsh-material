/**
 * Scrollbar (`scrollbar`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'scrollbar',
  section: 'components',
  group: 'Containment',
  title: 'Scrollbar',
  description: 'Scrollbars indicate the position and amount of content in a scrollable area.',
  spec: '',
  catalogOnly: true,
  knobs: [
    'horizontal',
    'showScrollbar',
    'fade',
    'fadeDelay',
    'fadeDuration',
    'direction',
    'thickness',
    'thumbMinLength',
    'mainAxisInset',
    'crossAxisInset',
  ],
  examples: [
    {
      id: 'orientation',
      title: 'Orientation',
      description: 'A vertical list scrolls top to bottom; a horizontal row scrolls left to right, its bar along the bottom edge.',
      source: 'catalog',
      knob: 'horizontal',
    },
    {
      id: 'fade',
      title: 'Fade',
      description: 'The bar fades after scrolling; without fading it stays visible while the content overflows.',
      source: 'catalog',
      knob: 'fade',
    },
    {
      id: 'show-scrollbar',
      title: 'Scrollbar',
      description: 'The scroll area with and without its overlay bar.',
      source: 'catalog',
      knob: 'showScrollbar',
      set: { fade: false },
    },
    {
      id: 'thickness',
      title: 'Thickness',
      description: 'The 4dp default, thinner and thicker.',
      source: 'catalog',
      knob: 'thickness',
      values: [2, 4, 8],
      set: { fade: false },
    },
    {
      id: 'thumb-min-length',
      title: 'Minimum thumb length',
      description: 'A long content\'s thumb stops shrinking at this length.',
      source: 'catalog',
      knob: 'thumbMinLength',
      values: [8, 24, 48],
      set: { fade: false },
    },
    {
      id: 'direction',
      title: 'Direction',
      description: 'Right-to-left moves the vertical bar to the left edge and mirrors horizontal travel.',
      source: 'catalog',
      knob: 'direction',
      set: { fade: false },
    },
    {
      id: 'main-axis-inset',
      title: 'Track inset',
      description: 'Where the track starts and ends along the scroll axis.',
      source: 'catalog',
      knob: 'mainAxisInset',
      values: [0, 2, 8],
      set: { fade: false },
    },
  ],
} satisfies Entry
