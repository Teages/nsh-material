/**
 * Group "Communication". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as badgesEntry } from '../badges/entry'
import { entry as loadingIndicatorEntry } from '../loading-indicator/entry'
import { entry as progressIndicatorsEntry } from '../progress-indicators/entry'
import { entry as pullToRefreshEntry } from '../pull-to-refresh/entry'
import { entry as snackbarEntry } from '../snackbar/entry'
import { entry as tooltipsEntry } from '../tooltips/entry'

export const GROUP: CatalogGroup = {
  id: 'communication',
  section: 'components',
  title: 'Communication',
  entries: [
    badgesEntry,
    loadingIndicatorEntry,
    progressIndicatorsEntry,
    pullToRefreshEntry,
    snackbarEntry,
    tooltipsEntry,
  ],
}
