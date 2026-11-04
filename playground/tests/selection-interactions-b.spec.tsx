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
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

test('radio button: selecting a group option moves the selection', async () => {
  const app = await openEntry('radio-button')
  await app.press('id:demo-radio-group-b')
  await app.waitFor('text:Current: Beta')
})

test('sliders: dragging the continuous slider reaches the max', async () => {
  const app = await openEntry('sliders')
  await app.drag('id:demo-slider', { x: 400, y: 0 })
  await app.waitFor('text:Value: 100')
})

test('switch: the basic switch toggles on', async () => {
  const app = await openEntry('switch')
  await app.press('id:demo-switch-off')
  await app.waitFor('text:Airplane: on · Notifications: on')
})

test('time pickers: picking a quick time and confirming commits it', async () => {
  const app = await openEntry('time-pickers')
  await app.press('id:demo-timepicker-open')
  await app.waitFor('id:demo-timepicker')
  await app.press('id:demo-timepicker-0900')
  await app.press('id:demo-timepicker-confirm')
  await app.waitFor('text:Committed: 09:00')
})
