/**
 * Group "Selection". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as checkboxEntry } from '../checkbox/entry'
import { entry as chipsEntry } from '../chips/entry'
import { entry as datePickersEntry } from '../date-pickers/entry'
import { entry as menusEntry } from '../menus/entry'
import { entry as radioButtonEntry } from '../radio-button/entry'
import { entry as scrollFieldEntry } from '../scroll-field/entry'
import { entry as slidersEntry } from '../sliders/entry'
import { entry as switchEntry } from '../switch/entry'
import { entry as timePickersEntry } from '../time-pickers/entry'

export const GROUP: CatalogGroup = {
  id: 'selection',
  section: 'components',
  title: 'Selection',
  entries: [
    checkboxEntry,
    chipsEntry,
    datePickersEntry,
    menusEntry,
    radioButtonEntry,
    scrollFieldEntry,
    slidersEntry,
    switchEntry,
    timePickersEntry,
  ],
}
