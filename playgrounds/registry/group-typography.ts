/**
 * Group "Typography". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as emphasizedTypeEntry } from '../emphasized-type/entry'
import { entry as typeScaleEntry } from '../type-scale/entry'

export const GROUP: CatalogGroup = {
  id: 'typography',
  section: 'styles',
  title: 'Typography',
  entries: [
    typeScaleEntry,
    emphasizedTypeEntry,
  ],
}
