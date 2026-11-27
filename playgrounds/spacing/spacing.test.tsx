/**
 * Spacing playground tests: the wiring of its `render` — the subject's test
 * id, the token it names and the scale the example lays out. The token values
 * themselves are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject names the token and its value', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject')).toBe(true)
  expect(app.texts()).toContain('space400')
  expect(app.texts()).toContain('32 pt')
})

test('the token knob reaches the subject', async () => {
  const app = await openPlayground('./App.tsx', { token: 'space600' })
  expect(app.texts()).toContain('space600')
  expect(app.texts()).toContain('48 pt')
})

test('the example spans the spacing scale', async () => {
  const app = await openPlayground('./App.tsx', { view: 'tokens' })
  expect(app.shows('id:example-tokens')).toBe(true)
  expect(app.shows('id:subject-space0')).toBe(true)
  expect(app.shows('id:subject-space900')).toBe(true)
})
