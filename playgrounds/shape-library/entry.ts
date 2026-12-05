/**
 * Shape library (`shape-library`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'shape-library',
  section: 'styles',
  group: 'Shape',
  title: 'Shape library',
  description:
'The Material shape library adds 35 shapes to the corner radius scale for emphasis and decoration.',
  spec: 'styles/shape/overview-principles',
  note: 'All 35 androidx MaterialShapes constructions render through the official RoundedPolygon.kt corner-cubic expansion: 28 smoothing-0 shapes come out as circular arcs, and the 7 smoothed shapes add two flanking curves per corner.',
  knobs: ['shape'],
  examples: [
    {
      id: 'shapes',
      title: 'Material shape library',
      description: 'All 35 shapes, the seven loading-indicator shapes first.',
      source: 'catalog',
      knob: 'shape',
    },
    {
      id: 'loading-indicator-cycle',
      title: 'Loading indicator cycle',
      description: 'The seven shapes the indeterminate loading indicator morphs through, in cycle order.',
      source: 'catalog',
      knob: 'shape',
      values: [
        'softBurst',
        'cookie9Sided',
        'pentagon',
        'pill',
        'sunny',
        'cookie4Sided',
        'oval',
      ],
    },
    {
      id: 'smoothed',
      title: 'Smoothed corners',
      description: 'The seven constructions whose corners use a non-zero smoothing value.',
      source: 'catalog',
      knob: 'shape',
      values: [
        'slanted',
        'fan',
        'arrow',
        'diamond',
        'gem',
        'ghostish',
        'softBoom',
      ],
    },
  ],
} satisfies Entry
