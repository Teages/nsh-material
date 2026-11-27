/**
 * Carousel playground tests: the wiring of its `render` — the press and the
 * focal item it reports, the Show all affordance, and the items the `items`
 * knob maps to. The carousel's own contract (its keylines, its scroll) is the
 * library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press on an item reports it', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-item-1')
  await app.waitFor('text:onItemPress 1')
})

test('a scroll moves the focal item and reports the new index', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.texts()).toContain('onIndexChange 0')
  await app.scroll('id:subject-scroll', 200)
  await app.waitUntil(() => app.texts().some(text => text.startsWith('onIndexChange ') && text !== 'onIndexChange 0'))
})

test('the Show all affordance reports its press', async () => {
  const app = await openPlayground('./App.tsx', { showAll: true })
  await app.press('id:subject-show-all')
  await app.waitFor('text:onShowAll')
})

test('the items knob maps its preset to the row', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject-item-7')).toBe(true)
  await app.press('id:expand')
  await app.press('id:knob-items-aspect')
  await app.waitFor('id:subject-item-5')
  expect(app.shows('id:subject-item-6')).toBe(false)
})
