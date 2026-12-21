/**
 * Carousel (`carousel`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'carousel',
  section: 'components',
  group: 'Containment',
  title: 'Carousel',
  description: 'Carousels show a collection of items that can be scrolled on and off the screen.',
  spec: 'components/carousel',
  knobs: [
    'items',
    'layout',
    'orientation',
    'alignment',
    'itemHeight',
    'itemSpacing',
    'itemWidth',
    'preferredItemWidth',
    'outlinedItems',
    'disabledItems',
    'fading',
    'showAll',
    'header',
  ],
  examples: [
    {
      id: 'layouts',
      title: 'Layouts',
      description: 'The hub\'s six layouts: multi-browse, uncontained, hero, multi-aspect, full-screen and the library\'s fading.',
      source: 'spec',
      knob: 'layout',
    },
    {
      id: 'orientation',
      title: 'Orientation',
      description: 'Full-screen scrolls vertically by default; Horizontal and Vertical override the scroll axis.',
      source: 'catalog',
      knob: 'orientation',
      set: { layout: 'full-screen' },
    },
    {
      id: 'alignment',
      title: 'Alignment',
      description: 'The hero is start-aligned, or center-aligned between two smalls.',
      source: 'spec',
      knob: 'alignment',
      set: { layout: 'hero' },
    },
    {
      id: 'items',
      title: 'Items',
      description: 'Multi-aspect derives each width from the item\'s own aspect ratio; without one, every item is square.',
      source: 'spec',
      knob: 'items',
      set: { layout: 'multi-aspect' },
    },
    {
      id: 'item-height',
      title: 'Item height',
      description: 'The row\'s height; the item width follows the keylines.',
      source: 'spec',
      knob: 'itemHeight',
    },
    {
      id: 'item-width',
      title: 'Item width',
      description: 'The uncontained layout\'s own item width, against its default of 75% of the inner width.',
      source: 'catalog',
      knob: 'itemWidth',
      set: { layout: 'uncontained' },
    },
    {
      id: 'outlined-items',
      title: 'Outlined items',
      description: 'The with-outline variant adds the 1dp outline to every item.',
      source: 'spec',
      knob: 'outlinedItems',
    },
    {
      id: 'disabled-items',
      title: 'Disabled items',
      description: 'A disabled item keeps its place in the row and ignores presses.',
      source: 'spec',
      knob: 'disabledItems',
    },
    {
      id: 'fading',
      title: 'Fading',
      description: 'Library extension: the multi-browse keylines with a scroll-linked alpha as items leave.',
      source: 'catalog',
      knob: 'fading',
    },
    {
      id: 'show-all',
      title: 'Show all',
      description: 'The affordance that opens a dedicated page of every item.',
      source: 'spec',
      knob: 'showAll',
    },
    {
      id: 'header',
      title: 'Header',
      description: 'An optional header row; with Show all, its action is the trailing arrow.',
      source: 'catalog',
      knob: 'header',
      set: { showAll: true },
    },
  ],
} satisfies Entry
