/**
 * Side sheets playground tests: the wiring of its `render` — the trigger takes
 * the playground's test id, the state it opens is the caller's, a dismissal
 * reaches the event strip, and the width and actions knobs reach the sheet. The
 * sheet's own contract (its motion, focus and token rows) is the library's
 * suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the trigger opens the standard dock, and dismissing it is reported', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject')).toBe(true)
  expect(app.shows('id:subject-sheet')).toBe(false)

  await app.press('id:subject')
  await app.waitFor('id:subject-sheet')
  expect(app.texts()).toContain('Choose the photos and albums this view should include.')

  await app.press('id:subject-sheet-close')
  await app.waitFor('id:subject-sheet', { state: 'gone' })
  await app.waitFor('text:onDismiss')
})

test('the modal variant opens over its scrim and closes from the close affordance', async () => {
  const app = await openPlayground('./App.tsx', { variant: 'modal' })
  expect(app.texts()).toContain('Open modal side sheet')

  await app.press('id:subject')
  await app.waitFor('id:subject-sheet-scrim')
  await app.press('id:subject-sheet-close')
  await app.waitFor('id:subject-sheet-scrim', { state: 'gone', timeout: 2000 })
  await app.waitFor('text:onDismiss')
})

test('the open and width knobs reach the standard dock', async () => {
  const app = await openPlayground('./App.tsx', { open: true, width: 400 })
  expect(app.shows('id:subject-sheet')).toBe(true)
  expect(app.layout('id:subject-sheet')?.width).toBe(400)
})

test('the actions knob pins the action row, and a press reaches the strip', async () => {
  const app = await openPlayground('./App.tsx', { actions: 'apply-reset' })
  await app.press('id:subject')
  await app.waitFor('id:subject-sheet-action-0')
  expect(app.texts()).toContain('Apply')
  await app.press('id:subject-sheet-action-1')
  await app.waitFor('text:onAction Apply')
})

test('the action examples place Reset and Cancel before their affirmative actions', async () => {
  const app = await openPlayground('./App.tsx', { view: 'actions' })
  const texts = app.texts()
  expect(texts.indexOf('Reset')).toBeGreaterThanOrEqual(0)
  expect(texts.indexOf('Reset')).toBeLessThan(texts.indexOf('Apply'))
  expect(texts.indexOf('Cancel')).toBeGreaterThanOrEqual(0)
  expect(texts.indexOf('Cancel')).toBeLessThan(texts.indexOf('Save'))
})
