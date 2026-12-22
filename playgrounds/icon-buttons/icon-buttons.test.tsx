/**
 * Icon buttons playground tests: the wiring of its `render` — the press it
 * reports, the disabled knob, and the examples' instances. The button's own
 * behaviour (its sizes, widths, toggle morph, focus ring) is the library's
 * suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press reports the action', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('disabled gates the subject', async () => {
  const app = await openPlayground('./App.tsx', { disabled: true })
  expect(app.enabled('id:subject')).toBe(false)
})

test('an example shows the subject once per value of its knob', async () => {
  const app = await openPlayground('./App.tsx', { view: 'size' })
  expect(app.shows('id:subject-xs')).toBe(true)
  expect(app.shows('id:subject-xl')).toBe(true)
  const shapes = await openPlayground('./App.tsx', { view: 'shape' })
  expect(shapes.shows('id:subject-round')).toBe(true)
  expect(shapes.shows('id:subject-square')).toBe(true)
})
