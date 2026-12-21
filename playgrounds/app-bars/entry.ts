/**
 * App bars (`app-bars`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'app-bars',
  section: 'components',
  group: 'Navigation',
  title: 'App bars',
  description:
'App bars are placed at the top of the screen to help people navigate through a product.',
  spec: 'components/app-bars',
  knobs: [
    'size',
    'title',
    'subtitle',
    'leading',
    'actions',
    'centerAligned',
    'adaptiveActions',
    'maxVisibleActions',
    'scrollBehavior',
    'scrollOffset',
    'collapseOnScroll',
    'secondRow',
  ],
  examples: [
    {
      id: 'size',
      title: 'Sizes',
      description: 'The small, medium and large bars, each at its token height.',
      source: 'spec',
      knob: 'size',
    },
    {
      id: 'subtitle',
      title: 'Subtitles',
      description: 'A subtitle raises the flexible sets to their with-subtitle height.',
      source: 'spec',
      knob: 'subtitle',
      values: ['3 unread messages', 'A subtitle that wraps to a second line'],
    },
    {
      id: 'center-aligned',
      title: 'Center-aligned',
      description: 'The title stack centers on the bar, clamping between the slots.',
      source: 'spec',
      knob: 'centerAligned',
      set: { leading: 'menu', subtitle: 'Center-aligned' },
    },
    {
      id: 'leading-icon',
      title: 'Leading icon',
      description: 'The navigation slot, from none to a caller icon.',
      source: 'spec',
      knob: 'leading',
    },
    {
      id: 'actions',
      title: 'Actions',
      source: 'spec',
      knob: 'actions',
      set: { leading: 'none' },
    },
    {
      id: 'adaptive-actions',
      title: 'Adaptive actions',
      description: 'Actions that no longer fit move into the trailing overflow menu.',
      source: 'catalog',
      knob: 'adaptiveActions',
      set: { actions: 'many', maxVisibleActions: 3 },
    },
    {
      id: 'max-visible-actions',
      title: 'Max visible actions',
      description: 'A cap on the row keeps the latest actions in the overflow menu.',
      source: 'catalog',
      knob: 'maxVisibleActions',
      set: { actions: 'many', adaptiveActions: true },
    },
    {
      id: 'scroll-behavior',
      title: 'Scroll behaviors',
      description: '`none` changes nothing at a scrolled offset; `pinned` takes the on-scroll fill; enter-always also gives up its height; `exitUntilCollapsed` collapses a medium or large bar continuously as the offset grows, then stays pinned at the small chrome height.',
      source: 'spec',
      knob: 'scrollBehavior',
      set: { size: 'medium', scrollOffset: 120, leading: 'arrow-back' },
    },
    {
      id: 'collapse-on-scroll',
      title: 'Collapsing',
      description: 'A medium or large bar collapses continuously with the offset up to its expanded title row (the expanded height less the 64dp chrome row), then holds the small chrome height.',
      source: 'catalog',
      knob: 'collapseOnScroll',
      set: { size: 'medium', scrollOffset: 120 },
    },
    {
      id: 'second-row',
      title: 'Second row',
      description: 'A caller row of controls under the chrome row.',
      source: 'spec',
      knob: 'secondRow',
    },
  ],
} satisfies Entry
