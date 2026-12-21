/**
 * Tabs — the prop combinations, driven through the tabs playground.
 *
 * The playground's knobs are the `Tabs` row's props and its examples sweep one
 * of them with the others held, so a combination is an address
 * (`items=disabled`, `scrollable=true`) rather than a fixture row. What is
 * asserted is the component's: the selection a press reports per item set, the
 * per-item disabled gate, the scrollable row, the leading-icon composition and
 * the custom-indicator slot (which suppresses the default bar), plus the fixed
 * row's widest-width rule and where `align` places the group. The playground's
 * own wiring is `playgrounds/tabs/tabs.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const LABELED_SETS = ['text', 'icons', 'leading'] as const
const ITEM_IDS = ['home', 'favorites', 'profile'] as const
const SCROLLABLE_SETS = ['many'] as const

function openTabs(params: Record<string, unknown> = {}): Promise<App> {
  return openPlayground('tabs', params)
}

/** The ids the row reported a selection for, in order. */
function selected(app: App): unknown[] {
  return events(app, 'onChange').map(event => event.detail)
}

test('selection: every labeled item set reports the tab it pressed', async () => {
  for (const items of LABELED_SETS) {
    const app = await openTabs({ items })
    for (const id of ITEM_IDS)
      await app.press(`id:subject-${id}`)
    await app.wait(50)
    expect(selected(app)).toEqual([...ITEM_IDS])
    // The row keeps the selection the caller gave back to it.
    expect(app.accessibility('id:subject-profile')?.selected).toBe(true)
  }
})

test('disabled: an enabled tab of the row reports, the disabled one takes no press', async () => {
  const app = await openTabs({ items: 'disabled' })
  // The positive control comes first: the same row's enabled tab reports.
  expect(app.enabled('id:subject-home')).toBe(true)
  await app.press('id:subject-home')
  await app.wait(50)
  expect(selected(app)).toEqual(['home'])
  expect(app.enabled('id:subject-favorites')).toBe(false)
  await expect(() => app.press('id:subject-favorites')).rejects.toThrow()
  expect(selected(app)).toEqual(['home'])
})

test('scrollable: every tab renders and the selection reports through the Scroll', async () => {
  for (const items of SCROLLABLE_SETS) {
    for (const scrollable of [false, true]) {
      const app = await openTabs({ items, scrollable })
      expect(app.texts()).toContain('Chocolate')
      expect(app.texts()).toContain('Pistachio')
      await app.press('id:subject-vanilla')
      await app.press('id:subject-chocolate')
      await app.wait(50)
      expect(selected(app)).toEqual(['vanilla', 'chocolate'])
    }
  }
})

test('custom indicator: the slot replaces the default bar and the selection still reports', async () => {
  // Headless engines lay out (onLayout fires — the inline fallback never
  // mounts here), so the DEFAULT rows show the sliding bar while the slot's
  // measured branch is what runs.
  const standard = await openTabs({ indicator: 'default' })
  expect(standard.shows('id:subject-default-indicator')).toBe(true)
  expect(standard.shows('id:subject-pill')).toBe(false)

  const app = await openTabs({ indicator: 'pill' })
  expect(app.shows('id:subject-default-indicator')).toBe(false)
  expect(app.shows('id:subject-pill')).toBe(true)
  // The caller's element is still there after the selection moved.
  await app.press('id:subject-profile')
  await app.wait(50)
  expect(selected(app)).toEqual(['profile'])
  expect(app.shows('id:subject-pill')).toBe(true)
})

test('items hot switch: the fixed row remeasures for the new item set instead of keeping the old widths', async () => {
  const fresh = await openTabs({ items: 'leading' })
  await fresh.waitUntil(() => (fresh.layout('id:subject-profile')?.width ?? 0) > 0)
  const expected = ITEM_IDS.map(id => fresh.layout(`id:subject-${id}`)!.width)

  const app = await openTabs({ items: 'text' })
  await app.waitUntil(() => (app.layout('id:subject-profile')?.width ?? 0) > 0)
  const before = app.layout('id:subject-profile')!.width
  expect(expected.every(width => width > before)).toBe(true)
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-items-leading')
  await app.waitUntil(() => ITEM_IDS.every((id, index) =>
    app.layout(`id:subject-${id}`)?.width === expected[index]))
  expect(ITEM_IDS.map(id => app.layout(`id:subject-${id}`)!.width)).toEqual(expected)
})

test('fixed row: every tab takes the widest width, and align start/center place the group', async () => {
  const start = await openTabs({ items: 'text', align: 'start' })
  const widths = ITEM_IDS.map(id => start.layout(`id:subject-${id}`)?.width ?? 0)
  expect(widths.every(width => width > 0)).toBe(true)
  // The widest intrinsic tab sizes the row; no tab exceeds it.
  expect(widths.every(width => width === Math.max(...widths))).toBe(true)
  const startX = start.layout('id:subject-home')?.x ?? 0

  const center = await openTabs({ items: 'text', align: 'center' })
  // The centered group leaves a fluid leading margin.
  expect(center.layout('id:subject-home')?.x ?? 0).toBeGreaterThan(startX)
  expect(center.layout('id:subject-profile')?.width).toBe(Math.max(...widths))
})
