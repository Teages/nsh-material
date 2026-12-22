/**
 * Icons (`icons`) — the registry entry: what the catalog lists. The page is a
 * docs-only integration guide: the library ships no public icon set, so every
 * icon slot takes the caller's `IconSlot`.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'icons',
  section: 'styles',
  group: 'Icons',
  title: 'Icons',
  description: 'Icons are supplied by the caller through each component\'s IconSlot; the library ships no public icon set.',
  spec: 'styles/icons/overview',
  docsOnly: true,
  examples: [],
} satisfies Entry
