/**
 * States (`states`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'states',
  section: 'foundations',
  group: 'Interaction',
  title: 'States',
  description: 'States are the visual feedback a component shows as people hover, focus, press and drag it.',
  spec: 'foundations/interaction/states',
  knobs: [
    'component',
    'variant',
    'label',
    'value',
    'labeled',
    'disabled',
  ],
  examples: [
    {
      id: 'component',
      title: 'State surfaces',
      description: 'A button, a card and a slider, each painting its own hover, focus, pressed and dragged layers.',
      source: 'spec',
      knob: 'component',
    },
    {
      id: 'variant',
      title: 'Variants',
      description: 'The filled, elevated and outlined containers, each with the state layer of its own set.',
      source: 'spec',
      knob: 'variant',
      set: { component: 'button' },
    },
    {
      id: 'disabled',
      title: 'Disabled',
      description: 'A disabled subject takes no press and paints no state layer.',
      source: 'spec',
      knob: 'disabled',
    },
  ],
} satisfies Entry
