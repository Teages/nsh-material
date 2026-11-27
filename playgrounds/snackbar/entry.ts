/**
 * Snackbar (`snackbar`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'snackbar',
  section: 'components',
  group: 'Communication',
  title: 'Snackbar',
  description: 'Snackbars show short updates about app processes at the bottom of the screen.',
  spec: 'components/snackbar',
  knobs: [
    'kind',
    'message',
    'actionLabel',
    'actionOnNewLine',
    'withDismissAction',
    'duration',
    'content',
    'maxVisible',
  ],
  examples: [
    {
      id: 'kind',
      title: 'Pill and host',
      description: 'The pill on its own, and the host that queues and stacks it.',
      source: 'catalog',
      knob: 'kind',
    },
    {
      id: 'duration',
      title: 'Duration',
      description: 'The presets: a short and a long wait, and one that never times out.',
      source: 'spec',
      knob: 'duration',
      values: ['short', 'long', 'indefinite'],
    },
    {
      id: 'action',
      title: 'Action',
      description: 'A message alone, and one with a text action.',
      source: 'spec',
      knob: 'actionLabel',
      values: ['', 'Undo'],
      set: { duration: 'indefinite' },
    },
    {
      id: 'action-on-new-line',
      title: 'Action on a new line',
      description: 'A long action moves under the message.',
      source: 'spec',
      knob: 'actionOnNewLine',
      set: { actionLabel: 'Restore all archived photos', duration: 'indefinite' },
    },
    {
      id: 'dismiss-action',
      title: 'Dismiss action',
      description: 'The trailing close affordance.',
      source: 'spec',
      knob: 'withDismissAction',
      set: { duration: 'indefinite' },
    },
    {
      id: 'max-visible',
      title: 'Stacking',
      description: 'The host shows one, two or three entries of its queue at a time.',
      source: 'catalog',
      knob: 'maxVisible',
      set: { kind: 'host', duration: 'indefinite' },
    },
    {
      id: 'content',
      title: 'Custom content',
      description: 'Caller content inside the spec surface, in place of the message row.',
      source: 'catalog',
      knob: 'content',
      set: { duration: 'indefinite' },
    },
  ],
} satisfies Entry
