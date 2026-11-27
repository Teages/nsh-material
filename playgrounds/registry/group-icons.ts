/**
 * Group "Icons". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as iconsEntry } from '../icons/entry'

export const GROUP: CatalogGroup = {
  id: 'icons',
  section: 'styles',
  title: 'Icons',
  entries: [
    iconsEntry,
  ],
}
