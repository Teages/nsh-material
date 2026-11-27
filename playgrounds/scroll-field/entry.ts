/**
 * Scroll field (`scroll-field`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'scroll-field',
  section: 'components',
  group: 'Selection',
  title: 'Scroll field',
  description: 'Scroll fields let people pick a value from a scrolling list of options.',
  spec: '',
  catalogOnly: true,
  knobs: [
    'values',
    'count',
    'value',
    'itemHeight',
    'fieldHeight',
    'width',
    'shape',
    'itemTypeRole',
    'selectedTypeRole',
    'selectedTypeSet',
    'disabled',
  ],
  examples: [
    {
      id: 'values',
      title: 'Option labels',
      description: 'Counting numbers, named planets, or a unit wheel.',
      source: 'catalog',
      knob: 'values',
      set: { value: 0 },
    },
    {
      id: 'count',
      title: 'Count',
      description: 'Two options, ten, and the full range.',
      source: 'catalog',
      knob: 'count',
      values: [2, 10, 24],
      set: { value: 0 },
    },
    {
      id: 'value',
      title: 'Selected option',
      description: 'The wheel rests on the option the caller gives it.',
      source: 'catalog',
      knob: 'value',
      values: [0, 5, 9],
      set: { count: 10 },
    },
    {
      id: 'item-height',
      title: 'Item height',
      description: 'The distance between rows.',
      source: 'catalog',
      knob: 'itemHeight',
      values: [36, 52, 72],
    },
    {
      id: 'height',
      title: 'Field height',
      description: 'How much of the wheel is visible.',
      source: 'catalog',
      knob: 'fieldHeight',
      values: [80, 120, 200],
    },
    {
      id: 'shape',
      title: 'Shape',
      description: 'The container corner token.',
      source: 'catalog',
      knob: 'shape',
    },
    {
      id: 'row-type',
      title: 'Row type',
      description: 'The unselected rows\' type role.',
      source: 'catalog',
      knob: 'itemTypeRole',
      values: ['bodyLarge', 'displayMedium', 'displayLarge'],
    },
    {
      id: 'selected-type',
      title: 'Selected type',
      description: 'The selected row\'s type role and set.',
      source: 'catalog',
      knob: 'selectedTypeRole',
      values: ['headlineMedium', 'displayLarge'],
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'catalog',
      knob: 'disabled',
    },
  ],
} satisfies Entry
