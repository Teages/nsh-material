/**
 * Navigation bar playground tests: the wiring of its `render` — a destination
 * press selects and reports its id, the starting value reaches the bar, and the
 * item set's disabled destination refuses presses — and the declaration that
 * hands the bar the stage's width. The bar's own contract (its layouts,
 * indicator and badge rules) is the library's suite.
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

test('the bar takes the stage\'s width, so its labels stay on one line', async () => {
  const app = await openPlayground('./App.tsx', {}, { width: 1280 })
  const stage = app.layout('id:stage')
  const bar = app.layout('id:subject')
  // The stage's 24pt padding on each side is all the bar leaves out.
  expect(bar?.width).toBe((stage?.width ?? 0) - 48)
  // The expressive container is 64dp: a wrapped label would grow it to 80.
  expect(bar?.height).toBe(64)
})

test('an example gives each instance a share of the stage line', async () => {
  const app = await openPlayground('./App.tsx', { view: 'arrangement' }, { width: 1280 })
  const row = app.layout('id:example-arrangement')
  const equalWeight = app.layout('id:subject-equalweight')
  const centered = app.layout('id:subject-centered')
  // Two instances share the line, a 24pt gap between them.
  expect(equalWeight?.width).toBe(((row?.width ?? 24) - 24) / 2)
  expect(centered?.width).toBe(equalWeight?.width)
  expect(equalWeight?.height).toBe(64)
  expect(centered?.height).toBe(64)
})
