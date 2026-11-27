/**
 * Easing and duration playground tests: the wiring of its `render` — the
 * subject's test id, the values it shows and the press it reports. The timing
 * data itself is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject shows the easing and duration the knobs name', async () => {
  const app = await openPlayground('./App.tsx', { easing: 'standardDecelerate', duration: 'short4' })
  expect(app.shows('id:subject')).toBe(true)
  expect(app.texts()).toContain('Standard decelerate · 200 ms')
})

test('a press reaches the strip', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('the duration example spans the token scale', async () => {
  const app = await openPlayground('./App.tsx', { view: 'duration' })
  expect(app.shows('id:example-duration')).toBe(true)
  expect(app.shows('id:subject-short1')).toBe(true)
  expect(app.shows('id:subject-extralong4')).toBe(true)
})
