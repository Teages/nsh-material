/**
 * Divider playground tests: the wiring of its `render` — the subject takes the
 * playground's test id in both views, and the inset and orientation knobs reach
 * it where layout shows them. The Divider's own contract (its 1dp and its token
 * colour) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject takes the playground test id, and an example names each instance', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject')).toBe(true)

  const example = await openPlayground('./App.tsx', { view: 'inset' })
  expect(example.shows('id:subject-none')).toBe(true)
  expect(example.shows('id:subject-start')).toBe(true)
  expect(example.shows('id:subject-end')).toBe(true)
  expect(example.shows('id:subject-both')).toBe(true)
  expect(example.texts()).toContain('start')
})

test('the inset knob reaches the rule: the leading inset is 16pt narrower', async () => {
  const app = await openPlayground('./App.tsx', { view: 'inset' })
  const full = app.layout('id:subject-none')
  const start = app.layout('id:subject-start')
  const both = app.layout('id:subject-both')
  expect(full?.width).toBe(app.layout('id:example-inset')?.width)
  expect(start?.width).toBe(full!.width - 16)
  expect(both?.width).toBe(full!.width - 32)
  expect(start?.height).toBe(1)
})

test('the orientation knob reaches the rule: the vertical one is 1pt wide and 96pt tall', async () => {
  const app = await openPlayground('./App.tsx', { view: 'orientation' })
  expect(app.layout('id:subject-horizontal')?.width).toBe(app.layout('id:example-orientation')?.width)
  expect(app.layout('id:subject-horizontal')?.height).toBe(1)
  expect(app.layout('id:subject-vertical')?.width).toBe(1)
  expect(app.layout('id:subject-vertical')?.height).toBe(96)
})
