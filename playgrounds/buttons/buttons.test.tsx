/**
 * Buttons playground tests: the wiring of its `render` — the press it reports,
 * the knobs the tree shows, and the `selected` toggle's example. The Button
 * contract itself (its variants, sizes, shapes, its icon slots, its toggle
 * rows) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press reaches the strip', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('the label and disabled knobs reach the subject', async () => {
  const app = await openPlayground('./App.tsx', { label: 'Save draft', disabled: true })
  expect(app.texts()).toContain('Save draft')
  expect(app.enabled('id:subject')).toBe(false)
})

test('the selected toggle example shows the subject unset, off and on', async () => {
  const app = await openPlayground('./App.tsx', { view: 'toggle' })
  expect(app.shows('id:subject-default')).toBe(true)
  expect(app.shows('id:subject-off')).toBe(true)
  expect(app.shows('id:subject-on')).toBe(true)
})
