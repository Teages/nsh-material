/**
 * Group "Layout". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as canonicalLayoutsEntry } from '../canonical-layouts/entry'
import { entry as navigationSuiteEntry } from '../navigation-suite/entry'
import { entry as windowSizeClassesEntry } from '../window-size-classes/entry'

export const GROUP: CatalogGroup = {
  id: 'layout',
  section: 'foundations',
  title: 'Layout',
  entries: [
    windowSizeClassesEntry,
    canonicalLayoutsEntry,
    navigationSuiteEntry,
  ],
}
