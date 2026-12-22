/**
 * Carousel playground tests: the wiring of its `render` — the press and the
 * focal item it reports, the Show all affordance, the items the `items` knob
 * maps to, and the full-screen spacing knob. The carousel's own contract (its
 * keylines, its scroll, its orientation) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press reports the item and a compact item keeps its full name', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-item-1')
  await app.waitFor('text:onItemPress 1')

  const compact = await openPlayground('./App.tsx', { layout: 'uncontained', itemWidth: 80 }, { width: 420 })
  expect(compact.texts()).not.toContain('Night market')
  expect(compact.accessibility('id:subject-item-1')?.name).toContain('Night market')
})

test('a scroll moves the focal item and reports the new index', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.texts()).toContain('onIndexChange 0')
  await app.scroll('id:subject-scroll', 200)
  await app.waitUntil(() => app.texts().some(text => text.startsWith('onIndexChange ') && text !== 'onIndexChange 0'))
})

test('the Show all affordance reports its press and the items knob maps its preset', async () => {
  const showAll = await openPlayground('./App.tsx', { showAll: true })
  await showAll.press('id:subject-show-all')
  await showAll.waitFor('text:onShowAll')

  const items = await openPlayground('./App.tsx')
  expect(items.shows('id:subject-item-7')).toBe(true)
  await items.press('id:expand')
  await items.press('id:knob-items-aspect')
  await items.waitFor('id:subject-item-5')
  expect(items.shows('id:subject-item-6')).toBe(false)
})

test('the full-screen example uses its layout spacing unless the knob supplies an override', async () => {
  for (const [itemSpacing, gap] of [
    [undefined, 16],
    [0, 0],
    [8, 8],
  ]) {
    const app = await openPlayground('./App.tsx', { layout: 'full-screen', itemSpacing }, { width: 840 })
    const first = app.layout('id:subject-item-0')!
    const second = app.layout('id:subject-item-1')!
    expect(first.height > 0).toBe(true)
    expect(second.x).toBe(first.x)
    expect(second.y - (first.y + first.height)).toBe(gap)
  }
})
