/**
 * Shape morph playground tests: the wiring of its `render` — the from, to and
 * progress knobs reach the frame and its caption, and the progress example
 * shows one instance per step. The morph math itself is the library's and is
 * never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the from and to knobs reach the morph caption', async () => {
  const app = await openPlayground('./App.tsx', { from: 'oval', to: 'pill', progress: 0.5 })
  const texts = app.texts()
  expect(texts).toContain('Oval → Pill')
  expect(texts).toContain('t = 0.50')
})

test('the progress knob reaches the caption', async () => {
  const app = await openPlayground('./App.tsx', { progress: 1 })
  expect(app.texts()).toContain('t = 1.00')
})

test('the progress example shows one instance per step', async () => {
  const app = await openPlayground('./App.tsx', { view: 'progress' })
  expect(app.shows('id:subject-0')).toBe(true)
  expect(app.shows('id:subject-0-25')).toBe(true)
  expect(app.shows('id:subject-1')).toBe(true)
})
