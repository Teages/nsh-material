/**
 * Navigation drawer (`navigation-drawer`) — the registry entry: what the catalog lists, the knob
 * view's knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'navigation-drawer',
  section: 'components',
  group: 'Navigation',
  title: 'Navigation drawer',
  description: 'Navigation drawers let people switch between UI views on larger devices.',
  spec: 'components/navigation-drawer',
  note:
'Navigation drawer is no longer recommended in M3 Expressive — prefer the navigation rail on medium and expanded windows, or the navigation bar on compact ones.',
  stage: { height: 480 },
  knobs: [
    'variant',
    'items',
    'headline',
    'header',
    'footer',
    'width',
    'value',
  ],
  examples: [
    {
      id: 'variant',
      title: 'Variants',
      description: 'The modal sheet over a scrim, the permanent dock, and the dismissible dock.',
      source: 'catalog',
      knob: 'variant',
    },
    {
      id: 'items',
      title: 'Item sets',
      description: 'Groups with a section label and its rule, and a destination with a badge.',
      source: 'catalog',
      knob: 'items',
      set: { variant: 'standard' },
    },
    {
      id: 'headline',
      title: 'Headline',
      description: 'The title-small row above the destinations.',
      source: 'catalog',
      knob: 'headline',
      values: ['Mail', 'Labels'],
      set: { variant: 'standard' },
    },
    {
      id: 'header',
      title: 'Header slot',
      description: 'Free space above the destinations, for a logo or an account area.',
      source: 'catalog',
      knob: 'header',
      set: { variant: 'standard' },
    },
    {
      id: 'footer',
      title: 'Footer slot',
      source: 'catalog',
      knob: 'footer',
      set: { variant: 'standard' },
    },
    {
      id: 'width',
      title: 'Width',
      description: 'The 360dp token row, and a narrower sheet.',
      source: 'spec',
      knob: 'width',
      values: [280, 360],
      set: { variant: 'standard' },
    },
    {
      id: 'selection',
      title: 'Selection',
      description: 'One destination carries the indicator pill.',
      source: 'spec',
      knob: 'value',
      values: ['inbox', 'starred', 'trash'],
      set: { variant: 'standard' },
    },
  ],
} satisfies Entry
