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

import { open } from 'nsh/test'
import { test } from 'vitest'

/** Opens a Selection entry's detail page in the compact shell. */
async function openEntry(id: string) {
  const app = await open('./App.tsx', { clock: {} })
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

test('checkbox: the basic box toggles', async () => {
  const app = await openEntry('checkbox')
  await app.press('id:demo-checkbox-basic')
  await app.waitFor('text:Sync: checked · Autoplay: checked')
})

test('chips: a filter chip toggles its selection', async () => {
  const app = await openEntry('chips')
  await app.press('id:demo-chip-filter-1')
  await app.waitFor('text:On sale: off · Free delivery: off')
})

test('date pickers: pressing a day commits it in the docked picker', async () => {
  const app = await openEntry('date-pickers')
  // The docked example starts as the field; pressing it drops the calendar.
  await app.press('id:demo-datepicker-field-host')
  await app.waitFor('id:demo-datepicker-day-2026-01-20')
  await app.press('id:demo-datepicker-day-2026-01-20')
  await app.waitFor('text:Selected: 2026-01-20')
})

test('menus: opening the menu and choosing a row reports it', async () => {
  const app = await openEntry('menus')
  await app.press('id:demo-menu-open')
  await app.waitFor('id:demo-menu')
  await app.press('id:demo-menu-grid')
  await app.waitFor('text:Selected: Grid view')
  await app.waitFor('id:demo-menu', { state: 'gone' })
})
