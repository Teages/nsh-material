/**
 * Catalog app tests — the rebuilt m3-shaped information architecture
 *, driven by the registry so the tests
 * assert the same data the app renders.
 *
 * Nothing here hardcodes one entry's status: an entry that is fully
 * unimplemented is picked from the registry (whatever it is at this phase),
 * and an entry with demos is picked the same way. That keeps the app tests
 * honest as coverage grows instead of breaking each time demos land.
 *
 * The default headless viewport is 390×844, i.e. the compact window size
 * class (< 600): the bottom `NavigationBar` is the destination switcher and
 * an entry pushes over the index. Expanded cases open at 1024 (≥ 840).
 *
 * Every test opens its own app instance; the shell resets its navigation
 * state on mount, so each starts on the Components index.
 */

import type { SECTIONS } from '../src/registry'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { computeStatus, coverageLabel, demoCount, sectionCoverageLabel } from '../src/model'
import { entriesOf } from '../src/registry'

/** The Components entries (39 once the inventory is complete). */
const COMPONENTS = entriesOf('components')

/** The first entry of a section whose status matches, or undefined. */
function firstWith(section: (typeof SECTIONS)[number]['id'], status: 'missing' | 'partial' | 'ready') {
  return entriesOf(section).find(entry => computeStatus(entry) === status)
}

test('launch lands on the Components index with its groups', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  const texts = app.texts()
  // The bottom bar's three destinations.
  expect(app.shows('id:nav-components')).toBe(true)
  expect(app.shows('id:nav-styles')).toBe(true)
  expect(app.shows('id:nav-foundations')).toBe(true)
  // The index page, its section header and the Actions group heading.
  expect(app.shows('id:index-page')).toBe(true)
  expect(app.shows('id:group-actions')).toBe(true)
  expect(texts).toContain('Actions')
  // Every registry entry of the section is listed, with the derived labels.
  for (const entry of COMPONENTS) {
    expect(app.shows(`id:entry-${entry.id}`)).toBe(true)
    expect(texts).toContain(entry.title)
    expect(texts).toContain(entry.description)
    expect(texts).toContain(coverageLabel(entry))
  }
  expect(texts).toContain(sectionCoverageLabel(COMPONENTS))
})

test('the components section has fully graduated — no missing entry, no page placeholder', async () => {
  // This test used to drive a fully-missing entry's page-level
  // placeholder; every components entry now ships real demos, so the
  // honest assertions are the graduation itself plus the routing the old
  // test exercised.
  expect(entriesOf('components').length).toBeGreaterThan(0)
  expect(entriesOf('components').some(entry => computeStatus(entry) === 'missing')).toBe(false)

  const entry = entriesOf('components')[0]
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press(`id:entry-${entry.id}`)
  await app.waitFor('id:detail-page')
  expect(app.shows('id:index-page')).toBe(false)
  expect(app.count('id:not-implemented-page')).toBe(0)
  expect(app.texts()).toContain(coverageLabel(entry))

  // Back returns to the index (the entry is no longer pushed).
  await app.press('id:back')
  await app.waitFor('id:index-page')
  expect(app.shows('id:detail-page')).toBe(false)
})

test('a migrated entry shows placeholders only where a demo is missing', async () => {
  const entry = firstWith('components', 'partial') ?? firstWith('components', 'ready')
  if (!entry)
    return // no demos landed yet in this phase
  const app = await open('./playground/src/App.tsx', { clock: {} })

  await app.press(`id:entry-${entry.id}`)
  await app.waitFor('id:detail-page')
  // A partly demoed entry carries no page-level placeholder.
  if (computeStatus(entry) !== 'missing') {
    expect(app.shows('id:not-implemented-page')).toBe(false)
  }
  let placeholders = 0
  for (const example of entry.examples) {
    expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true)
    const missing = app.shows(`id:not-implemented-${entry.id}-${example.id}`)
    expect(missing).toBe(example.Demo === undefined)
    if (missing)
      placeholders += 1
  }
  expect(placeholders).toBe(entry.examples.length - demoCount(entry))
  // The spec reference and the derived coverage line stay on the header.
  expect(app.texts()).toContain(coverageLabel(entry))
})
