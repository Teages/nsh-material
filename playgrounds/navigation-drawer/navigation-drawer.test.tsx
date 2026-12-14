/**
 * Navigation drawer playground tests: the wiring of its `render` — the trigger
 * opens the sheet, a destination reports its id, the scrim reports the
 * dismissal, and a knob reaches the sheet. The drawer's own contract (its
 * variants, motion, gestures and focus) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the trigger opens the modal sheet and a destination reports its id', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject-drawer')).toBe(false)
  await app.press('id:subject')
  await app.waitFor('id:subject-drawer')
  await app.press('id:subject-drawer-item-starred')
  await app.waitFor('text:onChange starred')
})

test('the scrim reports the dismissal', async () => {
  // Wider than the 360pt modal sheet so the scrim has an exposed strip to press.
  const app = await openPlayground('./App.tsx', {}, { width: 520 })
  await app.press('id:subject')
  await app.waitFor('id:subject-drawer-scrim')
  const scrim = app.layout('id:subject-drawer-scrim')!
  await app.press('id:subject-drawer-scrim', {
    position: { x: scrim.width - 12, y: 12 },
  })
  await app.waitFor('text:onDismiss')
})

test('the item set and the headline are knobs the sheet shows', async () => {
  const app = await openPlayground('./App.tsx', { items: 'sections', headline: 'Labels' })
  await app.press('id:subject')
  await app.waitFor('id:subject-drawer')
  const texts = app.texts()
  expect(texts).toContain('Labels')
  expect(texts).toContain('Drafts')
  expect(app.enabled('id:subject-drawer-item-starred')).toBe(true)
})

test('a disabled destination takes no press', async () => {
  const app = await openPlayground('./App.tsx', { items: 'badges' })
  await app.press('id:subject')
  await app.waitFor('id:subject-drawer')
  expect(app.enabled('id:subject-drawer-item-trash')).toBe(false)
})
