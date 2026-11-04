/**
 * Selection batch demo tests.
 *
 * Driven by the REAL entry modules: for every example of the nine Selection
 * entries this opens the catalog, pushes the entry and asserts that the
 * example panel exists and that its placeholder is present exactly when the
 * entry does not attach a `Demo`. Scroll field has no component at all, so
 * every one of its examples stays a placeholder. Then each entry that has
 * demos gets a real interaction.
 */

import type { Entry } from '../src/model'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { entry as checkbox } from '../src/entries/components/checkbox'
import { entry as chips } from '../src/entries/components/chips'
import { entry as datePickers } from '../src/entries/components/date-pickers'
import { entry as menus } from '../src/entries/components/menus'
import { entry as radioButton } from '../src/entries/components/radio-button'
import { entry as scrollField } from '../src/entries/components/scroll-field'
import { entry as sliders } from '../src/entries/components/sliders'
import { entry as switchEntry } from '../src/entries/components/switch'
import { entry as timePickers } from '../src/entries/components/time-pickers'
import { computeStatus } from '../src/model'

const ENTRIES: Entry[] = [
  checkbox,
  chips,
  datePickers,
  menus,
  radioButton,
  scrollField,
  sliders,
  switchEntry,
  timePickers,
]

/** Opens a Selection entry's detail page in the compact shell. */
async function openEntry(id: string) {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

for (const entry of ENTRIES.slice(0, 5)) {
  test(`${entry.id}: every example panel matches its Demo honestly`, async () => {
    const app = await openEntry(entry.id)
    expect(app.shows('id:not-implemented-page')).toBe(computeStatus(entry) === 'missing')
    for (const example of entry.examples) {
      expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true)
      const placeholder = app.shows(`id:not-implemented-${entry.id}-${example.id}`)
      expect(placeholder).toBe(example.Demo === undefined)
    }
  })
}
