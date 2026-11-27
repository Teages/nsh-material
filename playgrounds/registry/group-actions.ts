/**
 * Group "Actions". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as buttonGroupsEntry } from '../button-groups/entry'
import { entry as buttonsEntry } from '../buttons/entry'
import { entry as extendedFabEntry } from '../extended-fab/entry'
import { entry as fabMenuEntry } from '../fab-menu/entry'
import { entry as fabEntry } from '../fab/entry'
import { entry as iconButtonsEntry } from '../icon-buttons/entry'
import { entry as segmentedButtonsEntry } from '../segmented-buttons/entry'
import { entry as splitButtonEntry } from '../split-button/entry'

export const GROUP: CatalogGroup = {
  id: 'actions',
  section: 'components',
  title: 'Actions',
  entries: [
    buttonsEntry,
    buttonGroupsEntry,
    extendedFabEntry,
    fabEntry,
    fabMenuEntry,
    iconButtonsEntry,
    segmentedButtonsEntry,
    splitButtonEntry,
  ],
}
