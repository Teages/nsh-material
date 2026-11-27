/**
 * Group "Text inputs". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as searchEntry } from '../search/entry'
import { entry as textFieldsEntry } from '../text-fields/entry'

export const GROUP: CatalogGroup = {
  id: 'text-inputs',
  section: 'components',
  title: 'Text inputs',
  entries: [
    searchEntry,
    textFieldsEntry,
  ],
}
