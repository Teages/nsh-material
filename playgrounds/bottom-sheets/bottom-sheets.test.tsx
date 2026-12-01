/**
 * Bottom sheets playground tests: the wiring of its `render` — the trigger and
 * the dismissal it reports, the dock's anchor request, and the knobs the tree
 * shows. The bottom sheet's own contract (its motion, its anchors, its scrim)
 * is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the trigger opens the sheet and a scrim press reports the dismissal', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject-sheet')).toBe(false)
  await app.press('id:subject')
  await app.waitFor('id:subject-sheet')
  expect(app.texts()).toContain('Share')
  await app.press('id:subject-sheet-scrim')
  await app.waitFor('text:onDismiss')
})

test('the standard dock is inline, and its handle asks the caller for the anchor', async () => {
  const app = await openPlayground('./App.tsx', { variant: 'standard', peekHeight: 104 })
  expect(app.shows('id:subject')).toBe(false)
  expect(app.shows('id:subject-sheet-body')).toBe(true)
  await app.press('id:subject-sheet-handle')
  await app.waitFor('text:onExpandedChange true')
})

test('the variant and the drag handle reach the subject where the tree shows them', async () => {
  const app = await openPlayground('./App.tsx', { variant: 'standard' })
  expect(app.shows('id:subject-sheet-handle')).toBe(true)
  await app.press('id:expand')
  await app.press('id:knob-dragHandle')
  expect(app.shows('id:subject-sheet-handle')).toBe(false)
  await app.press('id:knob-variant-modal')
  expect(app.shows('id:subject')).toBe(true)
})

test('the stage gives the standard dock room to fit at wide and compact sizes', async () => {
  for (const [width, dockWidth] of [
    [1280, 640],
    [420, 372],
  ]) {
    const app = await openPlayground('./App.tsx', { variant: 'standard' }, { width })
    expect(app.layout('id:subject-sheet')?.width).toBe(dockWidth)
  }
})
