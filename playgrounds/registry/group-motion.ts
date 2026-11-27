/**
 * Group "Motion". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as motionEasingEntry } from '../motion-easing/entry'
import { entry as motionOverviewEntry } from '../motion-overview/entry'
import { entry as motionTransitionsEntry } from '../motion-transitions/entry'

export const GROUP: CatalogGroup = {
  id: 'motion',
  section: 'styles',
  title: 'Motion',
  entries: [
    motionOverviewEntry,
    motionEasingEntry,
    motionTransitionsEntry,
  ],
}
