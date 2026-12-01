/**
 * Button groups playground tests: the wiring of its `render` — the selection
 * the subject starts in, the change a segment press reports, and the knobs the
 * tree shows. The group's own behaviour (its geometry, its press model, its
 * colours) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a segment press moves the subject and reports the next selection', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-Starred')
  expect(app.texts()).toContain('onChange ["Starred"]')
})

test('the options preset, the starting selection and multiple drive the subject', async () => {
  const app = await openPlayground('./App.tsx', { options: 'icon-only', value: 'Starred', multiple: true })
  expect(app.shows('id:subject-Starred')).toBe(true)
  await app.press('id:subject-Starred')
  expect(app.texts()).toContain('onChange []')
})

test('an example shows the subject once per value of its knob', async () => {
  const app = await openPlayground('./App.tsx', { view: 'variant' })
  expect(app.shows('id:subject-connected')).toBe(true)
  expect(app.shows('id:subject-standard')).toBe(true)
})

test('the playground gives a connected group room to stretch', async () => {
  for (const stretch of [true, false]) {
    const app = await openPlayground('./App.tsx', { stretch }, { width: 840 })
    const first = app.layout('id:subject-All')!
    const last = app.layout('id:subject-Shared')!
    const span = last.x + last.width - first.x
    if (stretch)
      expect(span).toBe(840 - 48)
    else
      expect(span).toBeLessThan(840 - 48)
  }
})
