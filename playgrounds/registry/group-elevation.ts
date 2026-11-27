/**
 * Group "Elevation". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as elevationLevelsEntry } from '../elevation-levels/entry'

export const GROUP: CatalogGroup = {
  id: 'elevation',
  section: 'styles',
  title: 'Elevation',
  entries: [
    elevationLevelsEntry,
  ],
}
