/**
 * Type scale playground tests: the wiring of its `render` — the subject's test
 * id, the role and sample text the knobs choose, and the scale the example
 * lays out. The role values themselves are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject names its role and shows the sample text', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject')).toBe(true)
  expect(app.texts().some(line => line.startsWith('Body Large'))).toBe(true)
  expect(app.texts()).toContain('Material you')
})

test('the role and text knobs reach the subject', async () => {
  const app = await openPlayground('./App.tsx', { role: 'headlineLarge', text: 'Hello, type' })
  expect(app.texts().some(line => line.startsWith('Headline Large'))).toBe(true)
  expect(app.texts()).toContain('Hello, type')
})

test('the example spans the type scale', async () => {
  const app = await openPlayground('./App.tsx', { view: 'scale' })
  expect(app.shows('id:example-scale')).toBe(true)
  expect(app.shows('id:subject-displaylarge')).toBe(true)
  expect(app.shows('id:subject-labelsmall')).toBe(true)
})
