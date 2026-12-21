/**
 * Tooltips (`tooltips`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'tooltips',
  section: 'components',
  group: 'Communication',
  title: 'Tooltips',
  description: 'Tooltips display brief labels or messages about other elements.',
  spec: 'components/tooltips',
  knobs: [
    'kind',
    'trigger',
    'wrapper',
    'caret',
    'open',
    'label',
    'reveal',
    'headline',
    'text',
    'action',
    'secondaryAction',
    'link',
    'autoHideMs',
  ],
  examples: [
    {
      id: 'kind',
      title: 'Plain and rich',
      description: 'The short label pill, and the card with a headline, body and actions.',
      source: 'catalog',
      knob: 'kind',
      set: { trigger: 'controlled' },
    },
    {
      id: 'trigger',
      title: 'Trigger',
      description: 'A gesture reveal ignores the open flag; a controlled one follows it.',
      source: 'catalog',
      knob: 'trigger',
      set: { open: true },
    },
    {
      id: 'open',
      title: 'Controlled visibility',
      description: 'The caller-owned flag, closed and open.',
      source: 'catalog',
      knob: 'open',
      set: { trigger: 'controlled' },
    },
    {
      id: 'caret',
      title: 'Caret',
      description: 'The opt-in triangle, on every side of its anchor.',
      source: 'spec',
      knob: 'caret',
      set: { trigger: 'controlled' },
    },
    {
      id: 'action',
      title: 'Action',
      description: 'A rich tooltip\'s first text button.',
      source: 'catalog',
      knob: 'action',
      set: { kind: 'rich', trigger: 'controlled' },
    },
    {
      id: 'secondary-action',
      title: 'Second action',
      description: 'The hub allows up to two actions.',
      source: 'catalog',
      knob: 'secondaryAction',
      set: {
        kind: 'rich',
        action: 'undo',
        trigger: 'controlled',
        open: true,
      },
    },
    {
      id: 'link',
      title: 'Inline link',
      description: 'A link between the body and the actions, which keeps the tooltip up.',
      source: 'catalog',
      knob: 'link',
      set: { kind: 'rich', trigger: 'controlled' },
    },
    {
      id: 'reveal',
      title: 'Caller reveal',
      description: 'The plain tooltip\'s own reveal channel, without a gesture.',
      source: 'catalog',
      knob: 'reveal',
      set: { trigger: 'longpress' },
    },
  ],
} satisfies Entry
