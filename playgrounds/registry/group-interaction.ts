/**
 * Group "Interaction". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as selectionEntry } from '../selection/entry'
import { entry as statesEntry } from '../states/entry'

export const GROUP: CatalogGroup = {
  id: 'interaction',
  section: 'foundations',
  title: 'Interaction',
  entries: [
    statesEntry,
    selectionEntry,
  ],
}
