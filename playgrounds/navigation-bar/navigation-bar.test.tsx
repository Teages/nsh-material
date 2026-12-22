/**
 * Navigation bar playground tests: the wiring of its `render` — a destination
 * press selects and reports its id, the `component` knob swaps in the floating
 * bar, the item set's disabled destination refuses presses — and the stage
 * width and example row the subject is given. The bars' own contract (layouts,
 * indicators, badges, roving focus) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a destination press selects it and reports the id', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.accessibility('id:subject-home')?.selected).toBe(true)
  await app.press('id:subject-search')
  await app.waitFor('text:onChange search')
  expect(app.accessibility('id:subject-search')?.selected).toBe(true)
  expect(app.accessibility('id:subject-home')?.selected).toBe(false)
})

test('the component knob swaps in the floating bar with the same selection wiring', async () => {
  const app = await openPlayground('./App.tsx', { component: 'floating', value: 'profile' })
  expect(app.accessibility('id:subject-profile')?.selected).toBe(true)
  // The full-content pill indicator only the floating destination draws.
  expect(app.count('id:subject-profile-indicator')).toBe(1)
  await app.press('id:subject-home')
  await app.waitFor('text:onChange home')
  expect(app.accessibility('id:subject-home')?.selected).toBe(true)
  expect(app.accessibility('id:subject-profile')?.selected).toBe(false)
})

test('the item set is a knob, and its disabled destination takes no press', async () => {
  const app = await openPlayground('./App.tsx', { items: 'disabled' })
  expect(app.enabled('id:subject-favorites')).toBe(false)
  await expect(() => app.press('id:subject-favorites')).rejects.toThrow()
  expect(app.shows('id:events')).toBe(false)
})

test('the bar takes the stage width and an example shares the stage line', async () => {
  const app = await openPlayground('./App.tsx', {}, { width: 1280 })
  const stage = app.layout('id:stage')
  const bar = app.layout('id:subject')
  // The stage's 24pt padding on each side is all the bar leaves out.
  expect(bar?.width).toBe((stage?.width ?? 0) - 48)
  // The expressive container is 64dp: a wrapped label would grow it to 80.
  expect(bar?.height).toBe(64)

  const example = await openPlayground('./App.tsx', { view: 'arrangement' }, { width: 1280 })
  const row = example.layout('id:example-arrangement')
  const equalWeight = example.layout('id:subject-equalweight')
  const centered = example.layout('id:subject-centered')
  // Two instances share the line, a 24pt gap between them.
  expect(equalWeight?.width).toBe(((row?.width ?? 24) - 24) / 2)
  expect(centered?.width).toBe(equalWeight?.width)
  expect(equalWeight?.height).toBe(64)
  expect(centered?.height).toBe(64)
})
