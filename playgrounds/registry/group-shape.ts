/**
 * Group "Shape". A group module only orders its entries: each lives in its
 * playground's directory (`<id>/entry.ts`), so adding one touches that
 * directory and one line here.
 */

import type { CatalogGroup } from './model'

import { entry as cornerRadiusScaleEntry } from '../corner-radius-scale/entry'
import { entry as shapeLibraryEntry } from '../shape-library/entry'
import { entry as shapeMorphEntry } from '../shape-morph/entry'

export const GROUP: CatalogGroup = {
  id: 'shape',
  section: 'styles',
  title: 'Shape',
  entries: [
    cornerRadiusScaleEntry,
    shapeLibraryEntry,
    shapeMorphEntry,
  ],
}
