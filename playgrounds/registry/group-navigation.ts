/**
 * Group "Navigation". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as appBarWithSearchEntry } from '../app-bar-with-search/entry'
import { entry as appBarsEntry } from '../app-bars/entry'
import { entry as navigationBarEntry } from '../navigation-bar/entry'
import { entry as navigationDrawerEntry } from '../navigation-drawer/entry'
import { entry as navigationRailEntry } from '../navigation-rail/entry'
import { entry as tabsEntry } from '../tabs/entry'
import { entry as toolbarsEntry } from '../toolbars/entry'

export const GROUP: CatalogGroup = {
  id: 'navigation',
  section: 'components',
  title: 'Navigation',
  entries: [
    appBarsEntry,
    appBarWithSearchEntry,
    navigationBarEntry,
    navigationDrawerEntry,
    navigationRailEntry,
    tabsEntry,
    toolbarsEntry,
  ],
}
