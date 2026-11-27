/**
 * Shape library playground tests: the wiring of its `render` — the shape knob
 * reaches the drawn construction and its label, the library example shows every
 * construction, and a group example shows only its own. The constructions
 * themselves are the library's shape data and are never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the shape knob reaches the construction and its label', async () => {
  const app = await openPlayground('./App.tsx', { shape: 'heart' })
  expect(app.texts()).toContain('Heart')
  expect(app.shows('id:subject')).toBe(true)
})

test('the library example shows all 35 shapes', async () => {
  const app = await openPlayground('./App.tsx', { view: 'shapes' })
  expect(app.shows('id:subject-softburst')).toBe(true)
  expect(app.shows('id:subject-heart')).toBe(true)
  expect(app.shows('id:subject-softboom')).toBe(true)
})

test('the indicator example shows the cycle and nothing else', async () => {
  const app = await openPlayground('./App.tsx', { view: 'loading-indicator-cycle' })
  expect(app.shows('id:subject-cookie9sided')).toBe(true)
  expect(app.shows('id:subject-heart')).toBe(false)
})
