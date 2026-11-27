/**
 * Corner radius scale playground tests: the wiring of its `render` — the corner
 * and size knobs reach the rounded box and its caption, and the scale example
 * shows one box per token. The radius values themselves are the library's shape
 * data and are never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the corner knob reaches the rounded box', async () => {
  const app = await openPlayground('./App.tsx', { corner: 'large' })
  expect(app.texts()).toContain('large · 96 dp')
})

test('the size knob reaches the container and its caption', async () => {
  const app = await openPlayground('./App.tsx', { size: 48 })
  expect(app.texts()).toContain('medium · 48 dp')
})

test('the scale example shows one box per corner token', async () => {
  const app = await openPlayground('./App.tsx', { view: 'scale' })
  expect(app.shows('id:subject-extraextralarge')).toBe(true)
  expect(app.shows('id:subject-full')).toBe(true)
  expect(app.shows('id:subject-none')).toBe(true)
})
