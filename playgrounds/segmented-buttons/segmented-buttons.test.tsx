/**
 * Segmented buttons playground tests: the wiring of its `render` — the
 * selection the subject starts in, the change a press reports, and how the
 * options preset and `multiple` drive it. The group's own behaviour (its
 * geometry, its check morph, its radiogroup semantics) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a segment press moves the subject and reports the next selection', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-Tue')
  expect(app.texts()).toContain('onChange ["Tue"]')
})

test('multiple turns a press on the selected segment into a removal', async () => {
  const app = await openPlayground('./App.tsx', { multiple: true, value: 'Tue' })
  await app.press('id:subject-Tue')
  expect(app.texts()).toContain('onChange []')
})

test('an options preset carries a disabled segment', async () => {
  const app = await openPlayground('./App.tsx', { options: 'disabled' })
  expect(app.enabled('id:subject-Wed')).toBe(false)
})
