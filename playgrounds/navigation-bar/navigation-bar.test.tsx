/**
 * Navigation bar playground tests: the wiring of its `render` — a destination
 * press selects and reports its id, the starting value reaches the bar, and the
 * item set's disabled destination refuses presses. The bar's own contract (its
 * layouts, indicator and badge rules) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a destination press selects it and reports the id', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-search')
  await app.waitFor('text:onChange search')
  expect(app.accessibility('id:subject-search')?.selected).toBe(true)
  expect(app.accessibility('id:subject-home')?.selected).toBe(false)
})

test('the starting value reaches the bar as the selected destination', async () => {
  const app = await openPlayground('./App.tsx', { value: 'profile' })
  expect(app.accessibility('id:subject-profile')?.selected).toBe(true)
})

test('the item set is a knob, and its disabled destination takes no press', async () => {
  const app = await openPlayground('./App.tsx', { items: 'disabled' })
  expect(app.enabled('id:subject-favorites')).toBe(false)
  expect(app.shows('id:events')).toBe(false)
})
