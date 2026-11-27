/**
 * Dialogs playground tests: the wiring of its `render` — the trigger and the
 * dismissal it reports, the two actions, the second component, and the knobs
 * the tree shows. The dialog's own contract (its motion, its focus pass, its
 * tokens) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the trigger opens the dialog and a scrim press reports the dismissal', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject-dialog')).toBe(false)
  await app.press('id:subject')
  await app.waitFor('id:subject-dialog')
  expect(app.texts()).toContain('Delete item?')
  await app.press('id:subject-dialog-scrim', {
    position: { x: 8, y: 8 },
  })
  await app.waitFor('text:onDismiss')
})

test('the two actions report themselves and close the dialog', async () => {
  const app = await openPlayground('./App.tsx', { open: true })
  await app.press('id:subject-dialog-dismiss')
  await app.waitFor('text:dismiss')
  await app.press('id:subject')
  await app.waitFor('id:subject-dialog')
  await app.press('id:subject-dialog-confirm')
  await app.waitFor('text:confirm')
})

test('the component knob selects the full-screen dialog and its header action', async () => {
  const app = await openPlayground('./App.tsx', { component: 'full-screen', form: 'field', divider: true })
  await app.press('id:subject')
  await app.waitFor('id:subject-full-screen')
  expect(app.shows('id:subject-full-screen-close')).toBe(true)
  expect(app.shows('id:subject-field')).toBe(true)
  await app.press('id:subject-full-screen-confirm')
  await app.waitFor('text:confirm')
})

test('the knobs reach the dialog where the tree shows them', async () => {
  const app = await openPlayground('./App.tsx', {
    open: true,
    icon: 'warning',
    form: 'field',
    divider: true,
    headline: 'Permanently remove this item from your library?',
  })
  expect(app.texts()).toContain('Permanently remove this item from your library?')
  expect(app.shows('id:subject-dialog-icon')).toBe(true)
  expect(app.shows('id:subject-field')).toBe(true)
  expect(app.shows('id:subject-dialog-divider')).toBe(true)
})
