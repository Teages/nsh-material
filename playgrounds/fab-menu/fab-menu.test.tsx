/**
 * FAB menu playground tests: the wiring of its `render` — the anchor that opens
 * the subject's column, the action and open state it reports, and the knobs the
 * tree shows. The menu's own behaviour (its stagger, its focus pass, its
 * closure on Escape and outside presses) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the anchor opens the column, and an item press closes it through the caller', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-fab')
  await app.waitFor('id:subject-menu')
  await app.press('id:subject-item-post')
  await app.waitFor('id:subject-menu', { state: 'gone' })
  // The row reports `onAction` first, then the close: the strip keeps the latest line.
  expect(app.texts()).toContain('onChange false')
})

test('the item preset and the starting open state reach the subject', async () => {
  const app = await openPlayground('./App.tsx', { items: 'six', open: true })
  expect(app.shows('id:subject-menu')).toBe(true)
  expect(app.shows('id:subject-item-event')).toBe(true)
})

test('disabled gates the anchor and the label knob names it', async () => {
  const app = await openPlayground('./App.tsx', { disabled: true, label: 'Create' })
  expect(app.enabled('id:subject-fab')).toBe(false)
  expect(app.texts()).toContain('Create')
})
