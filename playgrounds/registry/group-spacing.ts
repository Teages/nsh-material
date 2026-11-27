/**
 * Group "Spacing". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as spacingEntry } from '../spacing/entry'

export const GROUP: CatalogGroup = {
  id: 'spacing',
  section: 'styles',
  title: 'Spacing',
  entries: [
    spacingEntry,
  ],
}
