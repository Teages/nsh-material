/**
 * Group "Color". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as baselineSchemeEntry } from '../baseline-scheme/entry'
import { entry as colorRolesEntry } from '../color-roles/entry'
import { entry as customBrandColorEntry } from '../custom-brand-color/entry'
import { entry as dynamicColorEntry } from '../dynamic-color/entry'

export const GROUP: CatalogGroup = {
  id: 'color',
  section: 'styles',
  title: 'Color',
  entries: [
    colorRolesEntry,
    baselineSchemeEntry,
    dynamicColorEntry,
    customBrandColorEntry,
  ],
}
