/**
 * FloatingToolbar — the prop combinations, driven through the toolbars
 * playground.
 *
 * The playground's knobs are the toolbar's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`view=direction&direction=vertical&expanded=true`) rather than a fixture
 * row. What is asserted is the component's: the controlled expansion revealing
 * and removing the labels, press routing per instance through `onChange` and
 * `onItemPress`, the disabled gate, the overflow channels (in place, a menu,
 * the pill's own scroller), the paired FAB's slot, the scroll-exit and
 * collapse-to-one-action rules and the platform press branches. The measured
 * pill frames and the caller slots stay in
 * `floating-toolbar.test.tsx`; the playground's own wiring is
 * `playgrounds/toolbars/toolbars.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const FEW = [
  'edit',
  'photos',
  'share',
  'delete',
]
const MANY = [
  ...FEW,
  'favorite',
  'star',
]

type Platform = 'android' | 'web'
type Direction = 'horizontal' | 'vertical'

function openFloating(
  params: Record<string, unknown> = {},
  options: { platform?: Platform, width?: number } = {},
) {
  return openPlayground('toolbars', { component: 'floating', ...params }, options)
}

/** The payloads one callback reported, in order. */
function reported(app: App, name: string): unknown[] {
  return events(app, name).map(event => event.detail)
}

test('expansion: the controlled flag reveals and removes the labels in both directions', async () => {
  for (const direction of ['horizontal', 'vertical'] as Direction[]) {
    const app = await openFloating({ direction })
    // Collapsed: the pill is the icons alone, while every action keeps its
    // accessible name (the label never leaves the accessibility tree).
    expect(app.count('id:subject >> text:Photos')).toBe(0)
    expect(app.count('id:subject >> role:button[Photos]')).toBe(1)
    await app.press('id:expand')
    await app.waitFor('id:panel')
    await app.press('id:knob-expanded')
    await app.waitUntil(() => app.count('id:subject >> text:Photos') === 1)
    expect(app.count('id:subject >> role:button[Photos]')).toBe(1)
    // Collapse again on the SAME instance: the labels leave the tree.
    await app.press('id:knob-expanded')
    await app.waitUntil(() => app.count('id:subject >> text:Photos') === 0)
    expect(app.texts()).not.toContain('Delete')
  }
})

test('every action in both directions presses through onChange and onItemPress', async () => {
  for (const direction of ['horizontal', 'vertical'] as Direction[]) {
    for (const items of ['few', 'many'] as const) {
      const app = await openFloating({ direction, items, expanded: true })
      const ids = items === 'few'
        ? FEW
        : MANY
      for (const id of ids)
        await app.press(`id:subject-${id}`)
      expect(reported(app, 'onChange')).toEqual(ids)
      expect(reported(app, 'onItemPress')).toEqual(ids)
      // Pressing the CURRENT one re-fires the action (momentary semantics):
      // the selection is idempotent but the press still counts.
      await app.press(`id:subject-${ids[0]}`)
      expect(reported(app, 'onItemPress')).toHaveLength(ids.length + 1)
      expect(reported(app, 'onChange')).toHaveLength(ids.length + 1)
      expect(reported(app, 'onChange').at(-1)).toBe(ids[0])
    }
  }
})

test('disabled: the gate swallows one action\'s press and lifting it restores the press', async () => {
  const app = await openFloating({ disabled: true, expanded: true })
  // The gate is per id: the named action refuses, its neighbours still report.
  expect(app.enabled('id:subject-share')).toBe(false)
  expect(app.enabled('id:subject-photos')).toBe(true)
  await expect(() => app.press('id:subject-share')).rejects.toThrow()
  expect(reported(app, 'onChange')).toEqual([])
  await app.press('id:subject-photos')
  expect(reported(app, 'onChange')).toEqual(['photos'])
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-disabled')
  await app.press('id:subject-share')
  expect(reported(app, 'onChange')).toEqual(['photos', 'share'])
})

test('every colour configuration presses its own pill', async () => {
  for (const variant of ['standard', 'vibrant']) {
    const app = await openFloating({ variant })
    expect(app.count('role:toolbar[Toolbar]')).toBe(1)
    await app.press('id:subject-photos')
    expect(reported(app, 'onChange')).toEqual(['photos'])
  }
})

test('overflow: none keeps every action in place, menu collects the ones that do not fit, scroll keeps them in the scroller', async () => {
  for (const direction of ['horizontal', 'vertical'] as Direction[]) {
    const inPlace = await openFloating({
      direction,
      items: 'many',
      overflow: 'none',
      maxSize: 160,
    })
    for (const id of MANY)
      expect(inPlace.shows(`id:subject-${id}`)).toBe(true)
    expect(inPlace.shows('id:subject-overflow-button')).toBe(false)
    expect(inPlace.shows('id:subject-scroller')).toBe(false)

    // The 160dp cap leaves one action on screen; the rest move into the menu,
    // as one choice of the caller's group (a selection is set).
    const menu = await openFloating({
      direction,
      items: 'many',
      overflow: 'menu',
      maxSize: 160,
    })
    expect(menu.shows('id:subject-edit')).toBe(true)
    expect(menu.shows('id:subject-star')).toBe(false)
    await menu.press('id:subject-overflow-button')
    await menu.waitFor('id:subject-overflow-menu')
    expect(menu.shows('role:menuitemradio[Star]')).toBe(true)
    await menu.press('id:subject-overflow-menu-star')
    expect(reported(menu, 'onChange')).toEqual(['star'])
    await menu.waitFor('id:subject-overflow-menu', { state: 'gone' })

    // The scroll mode keeps every action in the pill's own scroller instead:
    // the last one is reachable after scrolling its run.
    const scroll = await openFloating({
      direction,
      items: 'many',
      overflow: 'scroll',
      maxSize: 160,
    })
    expect(scroll.shows('id:subject-scroller')).toBe(true)
    expect(scroll.shows('id:subject-overflow-button')).toBe(false)
    await scroll.scroll('id:subject-scroller', 220)
    await scroll.press('id:subject-star')
    expect(reported(scroll, 'onChange')).toEqual(['star'])
  }
})

test('overflow menu + FAB without maxSize: the pill budgets its own frame and does not reserve the sibling FAB', async () => {
  // The FAB is a sibling OUTSIDE the pill, so its 64dp (56 + 8 gap) is not part
  // of the pill's measured 220dp four-item frame: all four actions fit.
  const app = await openFloating({ overflow: 'menu', fab: true, items: 'few' })
  for (const id of FEW)
    expect(app.shows(`id:subject-${id}`)).toBe(true)
  expect(app.shows('id:subject-overflow-button')).toBe(false)
  expect(reported(app, 'onOverflowChange')).toEqual([
    { visible: 4, hidden: 0, overflow: false },
  ])
})

test('overflow menu + maxSize: the pinned run reserves the measured FAB and its gap', async () => {
  // Pinned at 200dp: 4 × 48 + 3 × 4 + 16 = 220 overflows, fitting
  // floor((200 - 16 - 48) / 52) = 2 without a FAB and
  // floor((200 - 16 - 48 - 64) / 52) = 1 with the FAB's measured 64dp reserve.
  const plain = await openFloating({ overflow: 'menu', items: 'few', maxSize: 200 })
  expect(plain.shows('id:subject-edit')).toBe(true)
  expect(plain.shows('id:subject-photos')).toBe(true)
  expect(plain.shows('id:subject-share')).toBe(false)
  expect(reported(plain, 'onOverflowChange')).toEqual([
    { visible: 2, hidden: 2, overflow: true },
  ])
})

test('overflow menu + FAB at maxSize: the pinned run subtracts the FAB and its gap', async () => {
  const app = await openFloating({
    overflow: 'menu',
    fab: true,
    items: 'few',
    maxSize: 200,
  })
  expect(app.shows('id:subject-edit')).toBe(true)
  expect(app.shows('id:subject-photos')).toBe(false)
  // The first report (before the FAB's onLayout measured its 64dp) fits 2; the
  // measured reserve settles on 1.
  expect(reported(app, 'onOverflowChange').at(-1)).toEqual({
    visible: 1,
    hidden: 3,
    overflow: true,
  })
})

test('fab: the paired action renders beside the pill at either position and in both expansion states', async () => {
  for (const expanded of [false, true]) {
    const app = await openFloating({ view: 'fab-position', expanded })
    // The FAB is a sibling of the pill, never one of its items.
    expect(app.count('id:subject-start-fab')).toBe(1)
    expect(app.count('id:subject-end-fab')).toBe(1)
    expect(app.count('role:button[Create]')).toBe(2)
    expect(app.count('role:toolbar[Toolbar]')).toBe(2)
  }
})

test('exit-always: a growing offset hides the bar and a shrinking one re-enters it; fixed never hides', async () => {
  for (const scrollBehavior of ['fixed', 'exit-always']) {
    const app = await openFloating({ scrollBehavior })
    await app.press('id:expand')
    await app.waitFor('id:panel')
    // The caller's offset is a knob here; the rule is the component's.
    await app.drag('id:knob-scrollOffset', { x: 60 })
    const hidden = reported(app, 'onVisibilityChange')
    await app.drag('id:knob-scrollOffset', { x: -120 })
    const shown = reported(app, 'onVisibilityChange')
    if (scrollBehavior === 'fixed') {
      expect(hidden).toEqual([])
      expect(shown).toEqual([])
    }
    else {
      expect(hidden).toEqual([false])
      // Hidden is a transform, not an unmount.
      expect(app.shows('id:subject')).toBe(true)
      expect(shown).toEqual([false, true])
    }
  }
})

test('collapse: a growing offset keeps only the caller-named action, a shrinking one restores the run', async () => {
  const app = await openFloating({
    items: 'many',
    overflow: 'none',
    scrollBehavior: 'collapse',
    collapseAction: 'star',
  })
  for (const id of MANY)
    expect(app.shows(`id:subject-${id}`)).toBe(true)
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.drag('id:knob-scrollOffset', { x: 60 })
  await app.waitUntil(() => MANY.filter(id => app.shows(`id:subject-${id}`)).length === 1)
  expect(app.shows('id:subject-star')).toBe(true)
  expect(app.shows('id:subject')).toBe(true)
  // The survivor still reports through the caller's selection path.
  await app.press('id:subject-star')
  expect(reported(app, 'onChange')).toEqual(['star'])
  await app.drag('id:knob-scrollOffset', { x: -120 })
  await app.waitUntil(() => MANY.every(id => app.shows(`id:subject-${id}`)))
})

test('collapse: the restored run is the width the pill had before it, not the survivor\'s', async () => {
  // The overflow budget is the pill's own measured frame here (no `maxSize`), so
  // a measurement taken while the collapse holds the survivor alone would fit
  // zero actions — and the pill, hugging the items it renders, could never grow
  // back out of it. Both item sets and both axes: the collapsed frame is the
  // survivor alone on the pill's main axis whichever it is.
  for (const direction of ['horizontal', 'vertical'] as Direction[]) {
    for (const items of ['few', 'many'] as const) {
      const all = items === 'few'
        ? FEW
        : MANY
      const app = await openFloating({
        direction,
        items,
        overflow: 'menu',
        scrollBehavior: 'collapse',
        collapseAction: 'photos',
      }, { width: 1280 })
      expect(all.every(id => app.shows(`id:subject-${id}`))).toBe(true)
      expect(reported(app, 'onOverflowChange')).toEqual([
        { visible: all.length, hidden: 0, overflow: false },
      ])
      await app.press('id:expand')
      await app.waitFor('id:panel')
      await app.drag('id:knob-scrollOffset', { x: 60 })
      await app.waitUntil(() => all.filter(id => app.shows(`id:subject-${id}`)).length === 1)
      expect(app.shows('id:subject-photos')).toBe(true)
      await app.drag('id:knob-scrollOffset', { x: -120 })
      await app.wait(1200)
      // Restored: every action back, no overflow trigger, and no spurious
      // "nothing fits" report from the collapsed frame.
      expect(all.every(id => app.shows(`id:subject-${id}`))).toBe(true)
      expect(app.shows('id:subject-overflow-button')).toBe(false)
      expect(reported(app, 'onOverflowChange')).toEqual([
        { visible: all.length, hidden: 0, overflow: false },
      ])
    }
  }
})

test('platforms: android and web both press every action, the hover path only on web', async () => {
  for (const platform of ['android', 'web'] as Platform[]) {
    const app = await openFloating({ expanded: true }, { platform })
    for (const id of FEW)
      await app.press(`id:subject-${id}`)
    expect(reported(app, 'onChange')).toEqual(FEW)
    if (platform === 'web')
      await app.hover('id:subject-edit')
  }
})
