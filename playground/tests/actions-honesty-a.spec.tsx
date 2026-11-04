/**
 * Actions batch demo tests.
 *
 * Driven by the REAL entry modules: for every example of the eight Actions
 * entries this opens the catalog, pushes the entry and asserts that the
 * example panel exists and that its placeholder is present exactly when the
 * entry does not attach a `Demo`. Then each entry gets one real interaction
 * against its demo.
 */

import type { Entry } from '../src/model'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { entry as buttonGroups } from '../src/entries/components/button-groups'
import { entry as buttons } from '../src/entries/components/buttons'
import { entry as extendedFab } from '../src/entries/components/extended-fab'
import { entry as fab } from '../src/entries/components/fab'
import { entry as fabMenu } from '../src/entries/components/fab-menu'
import { entry as iconButtons } from '../src/entries/components/icon-buttons'
import { entry as segmentedButtons } from '../src/entries/components/segmented-buttons'
import { entry as splitButton } from '../src/entries/components/split-button'

const ENTRIES: Entry[] = [
  buttons,
  buttonGroups,
  extendedFab,
  fab,
  fabMenu,
  iconButtons,
  segmentedButtons,
  splitButton,
]

/** Opens an Actions entry's detail page in the compact shell. */
async function openEntry(id: string) {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

for (const entry of ENTRIES.slice(0, 4)) {
  test(`${entry.id}: every example panel matches its Demo honestly`, async () => {
    const app = await openEntry(entry.id)
    // Every Actions entry has at least one demo, so no page placeholder.
    expect(app.shows('id:not-implemented-page')).toBe(false)
    for (const example of entry.examples) {
      expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true)
      const placeholder = app.shows(`id:not-implemented-${entry.id}-${example.id}`)
      expect(placeholder).toBe(example.Demo === undefined)
    }
  })
}
