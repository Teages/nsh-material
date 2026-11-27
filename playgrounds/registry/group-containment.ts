/**
 * Group "Containment". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as bottomSheetsEntry } from '../bottom-sheets/entry'
import { entry as cardsEntry } from '../cards/entry'
import { entry as carouselEntry } from '../carousel/entry'
import { entry as dialogsEntry } from '../dialogs/entry'
import { entry as dividerEntry } from '../divider/entry'
import { entry as listsEntry } from '../lists/entry'
import { entry as scrollbarEntry } from '../scrollbar/entry'
import { entry as sideSheetsEntry } from '../side-sheets/entry'

export const GROUP: CatalogGroup = {
  id: 'containment',
  section: 'components',
  title: 'Containment',
  entries: [
    bottomSheetsEntry,
    cardsEntry,
    carouselEntry,
    dialogsEntry,
    dividerEntry,
    listsEntry,
    scrollbarEntry,
    sideSheetsEntry,
  ],
}
