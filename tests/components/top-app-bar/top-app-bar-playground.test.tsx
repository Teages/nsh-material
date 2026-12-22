/**
 * TopAppBar — the prop combinations, driven through the app bars playground.
 *
 * The playground's knobs are the bar's props and its examples sweep one of them
 * with the others held, so a combination is an address
 * (`size=large&collapseOnScroll=true&scrollOffset=60`) rather than a fixture
 * row. What is asserted is the component's: the leading slot and the actions
 * reporting their presses, the title as the page heading at every size and
 * phase, the merged center-aligned configuration, the flexible sizes' collapse
 * threshold, the pinned/enterAlways offset math (including the re-entry on the
 * way back), the caller's second row and the platform press branches. The
 * playground's own wiring is `playgrounds/app-bars/app-bars.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { appBarTopTitleAlpha } from '../../../src/components/top-app-bar/geometry'
import { events, openPlayground } from '../../playground'

const SIZES = ['small', 'medium', 'large'] as const
const LEADS = {
  'menu': 'Menu',
  'arrow-back': 'Back',
  'search': 'Search',
  'close': 'Close',
} as const
/** Each preset's action count and the accessible name its icon leaves. */
const ACTION_SETS = {
  two: ['search', 'more vert'],
  three: ['search', 'favorite', 'more vert'],
  many: [
    'search',
    'share',
    'favorite',
    'download',
    'more vert',
  ],
} as const
/** The chrome row: a non-collapsing bar never drops below it. */
const CHROME = 64

function openAppBars(
  params: Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' } = {},
): Promise<App> {
  return openPlayground('app-bars', params, options)
}

/** The bar's own laid-out height, once a frame has landed. */
async function barHeight(app: App): Promise<number> {
  await app.waitUntil(() => app.layout('id:subject') !== null)
  return app.layout('id:subject')!.height
}

/** The indexes the bar reported an action press for, in order. */
function actionPresses(app: App): unknown[] {
  return events(app, 'onActionPress').map(event => event.detail)
}

test('leading: every navigation slot is enabled and reports its press, none leaves the slot out', async () => {
  for (const [leading, name] of Object.entries(LEADS)) {
    const app = await openAppBars({ leading, title: 'Library' })
    expect(app.shows(`role:button[${name}]`)).toBe(true)
    expect(app.enabled('id:subject-leading')).toBe(true)
    await app.press('id:subject-leading')
    await app.wait(50)
    expect(events(app, 'onLeadingPress')).toHaveLength(1)
  }
  const bare = await openAppBars({ leading: 'none' })
  expect(bare.shows('id:subject-leading')).toBe(false)
  expect(events(bare, 'onLeadingPress')).toEqual([])
})

test('actions: every preset reports the index it was pressed at', async () => {
  for (const [actions, names] of Object.entries(ACTION_SETS)) {
    const app = await openAppBars({ actions, title: 'Library' })
    for (const [index, name] of names.entries()) {
      expect(app.shows(`role:button[${name}]`)).toBe(true)
      await app.press(`id:subject-action-${index}`)
    }
    await app.wait(50)
    expect(actionPresses(app)).toEqual(names.map((_, index) => index))
  }
  const none = await openAppBars({ actions: 'none' })
  expect(none.shows('id:subject-action-0')).toBe(false)
})

test('a11y: the title is the page heading at every size and in the collapsed phase', async () => {
  for (const size of SIZES) {
    const app = await openAppBars({
      size,
      title: 'Expressive',
      leading: 'arrow-back',
      actions: 'two',
    })
    expect(app.shows('role:header[Expressive]')).toBe(true)
    // The bar container itself carries no header role, so the heading is the
    // title Text only (app-bars/accessibility.md: the headline is "Title").
    expect(app.shows('role:button[Back]')).toBe(true)
    expect(app.shows('role:button[search]')).toBe(true)
  }
  for (const size of ['medium', 'large'] as const) {
    const app = await openAppBars({
      size,
      title: 'Your trip',
      collapseOnScroll: true,
      scrollOffset: 200,
    })
    await app.waitUntil(() => app.layout('id:subject')?.height === CHROME)
    expect(app.shows('role:header[Your trip]')).toBe(true)
  }
})

test('center-aligned: the merged configuration renders the title between named slots', async () => {
  // The hub merged the center-aligned variant into the small bar's
  // centered-text configuration; spanStyle cannot read textAlign, so the
  // headless check is presence (the alignment projection is reviewed with
  // the pixels `tools/screenshots/` shows).
  const app = await openAppBars({
    centerAligned: true,
    title: 'Expressive',
    leading: 'arrow-back',
    actions: 'two',
  })
  expect(app.texts()).toContain('Expressive')
  expect(app.shows('role:button[Back]')).toBe(true)
  expect(app.shows('role:button[search]')).toBe(true)
})

test('flexible: every flexible size collapses to the small height past its chrome row', async () => {
  for (const size of ['medium', 'large'] as const) {
    for (const [offset, collapsed] of [
      [0, false],
      [40, false],
      [60, true],
      [200, true],
    ] as const) {
      const app = await openAppBars({
        size,
        collapseOnScroll: true,
        scrollOffset: offset,
        title: 'Trip',
      })
      const height = await barHeight(app)
      expect(collapsed
        ? height === CHROME
        : height > CHROME).toBe(true)
    }
    // The flag is the gate: the same offset leaves the bar expanded without it.
    const expanded = await openAppBars({
      size,
      collapseOnScroll: false,
      scrollOffset: 200,
      title: 'Trip',
    })
    expect(await barHeight(expanded)).toBeGreaterThan(CHROME)
    // A subtitle is a taller flexible configuration than the plain one, and
    // both measure (the heights themselves are declared rows in ./tokens.ts).
    const plain = await openAppBars({ size, title: 'Trip' })
    const subtitled = await openAppBars({ size, title: 'Trip', subtitle: 'Pack light' })
    expect(await barHeight(subtitled)).toBeGreaterThan(await barHeight(plain))
  }
})

test('scroll behavior: pinned and none keep the height, enterAlways gives up exactly the offset and takes it back', async () => {
  for (const scrollBehavior of ['none', 'pinned'] as const) {
    const rest = await openAppBars({ size: 'large', scrollBehavior, scrollOffset: 0 })
    const atRest = await barHeight(rest)
    const scrolled = await openAppBars({ size: 'large', scrollBehavior, scrollOffset: 160 })
    expect(await barHeight(scrolled)).toBe(atRest)
  }

  const app = await openAppBars({ size: 'large', scrollBehavior: 'enterAlways', scrollOffset: 0 })
  const expanded = await barHeight(app)
  await app.press('id:expand')
  await app.waitFor('id:panel')
  // androidx's floor: the 64dp chrome row never leaves a single-row bar.
  await app.drag('id:knob-scrollOffset', { x: 400 })
  await app.waitUntil(() => (app.layout('id:subject')?.height ?? expanded) < expanded)
  expect(app.layout('id:subject')?.height).toBe(CHROME)
  // Scrolling back re-enters IMMEDIATELY: no threshold, no snap — the bar
  // gets its height back.
  await app.drag('id:knob-scrollOffset', { x: -400 })
  await app.waitUntil(() => app.layout('id:subject')?.height === expanded)
  expect(app.layout('id:subject')?.height).toBe(expanded)
})

test('exitUntilCollapsed: flexible medium/large bars collapse continuously to the chrome height and stay pinned', async () => {
  for (const size of ['medium', 'large'] as const) {
    const base = {
      size,
      title: 'Trip',
      leading: 'arrow-back',
      actions: 'two',
      scrollBehavior: 'exitUntilCollapsed',
    }
    const expanded = await barHeight(await openAppBars({ ...base, scrollOffset: 0 }))
    expect(expanded).toBeGreaterThan(CHROME)
    const half = await barHeight(await openAppBars({ ...base, scrollOffset: 24 }))
    expect(half).toBeGreaterThan(CHROME)
    expect(half).toBeLessThan(expanded)
    const collapsed = await openAppBars({ ...base, scrollOffset: 200 })
    expect(await barHeight(collapsed)).toBe(CHROME)
    // The chrome row keeps the navigation slot and the actions when collapsed.
    expect(collapsed.shows('role:button[Back]')).toBe(true)
    expect(collapsed.shows('role:button[search]')).toBe(true)
    // No offset leaves the bar expanded.
    const atRest = await barHeight(await openAppBars(base))
    expect(atRest).toBe(expanded)
  }
  // A small bar has no flexible row to collapse: its chrome height is all there is.
  const small = await openAppBars({
    size: 'small',
    title: 'Trip',
    scrollBehavior: 'exitUntilCollapsed',
    scrollOffset: 200,
  })
  expect(await barHeight(small)).toBe(CHROME)
})

test('exitUntilCollapsed: scrolling back up re-expands the bar in one mount', async () => {
  const app = await openAppBars({
    size: 'large',
    title: 'Trip',
    scrollBehavior: 'exitUntilCollapsed',
    scrollOffset: 0,
  })
  const expanded = await barHeight(app)
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.drag('id:knob-scrollOffset', { x: 400 })
  await app.waitUntil(() => app.layout('id:subject')?.height === CHROME)
  expect(app.layout('id:subject')?.height).toBe(CHROME)
  await app.drag('id:knob-scrollOffset', { x: -400 })
  await app.waitUntil(() => app.layout('id:subject')?.height === expanded)
  expect(app.layout('id:subject')?.height).toBe(expanded)
})

test('exitUntilCollapsed: the title and subtitle layers interpolate with the collapse fraction', async () => {
  // Medium with subtitle expands to 136, chrome 64: offset 18 is a quarter collapsed
  // (the expanded row still has room for its title and subtitle at that travel).
  const app = await openAppBars({
    size: 'medium',
    title: 'Trip',
    subtitle: 'Pack light',
    scrollBehavior: 'exitUntilCollapsed',
    scrollOffset: 18,
  })
  await app.waitUntil(() => app.shows('id:subject-subtitle-top'))
  for (const id of [
    'subject-title-top',
    'subject-title-bottom',
    'subject-subtitle-top',
    'subject-subtitle-bottom',
  ])
    expect(app.shows(`id:${id}`)).toBe(true)
  const fraction = 0.25
  const top = appBarTopTitleAlpha(fraction)
  const bottom = 1 - fraction
  const opacity = (id: string) => app.viewStyle(`id:${id}`)?.effectiveOpacity ?? -1
  expect(Math.abs(opacity('subject-title-top') - top)).toBeLessThan(0.02)
  expect(Math.abs(opacity('subject-subtitle-top') - top)).toBeLessThan(0.02)
  expect(Math.abs(opacity('subject-title-bottom') - bottom)).toBeLessThan(0.02)
  expect(Math.abs(opacity('subject-subtitle-bottom') - bottom)).toBeLessThan(0.02)
})

test('second row: the caller\'s chip row joins the bar below the chrome row', async () => {
  const bare = await openAppBars({ size: 'small', title: 'Downloads', leading: 'arrow-back' })
  const chrome = await barHeight(bare)
  const app = await openAppBars({
    size: 'small',
    title: 'Downloads',
    leading: 'arrow-back',
    secondRow: 'chips',
  })
  expect(app.texts()).toContain('Audio')
  expect(app.texts()).toContain('Video')
  expect(app.texts()).toContain('Docs')
  // The row is part of the bar: the bar is taller than its chrome row alone.
  expect(await barHeight(app)).toBeGreaterThan(chrome)
  expect(app.shows('role:button[Back]')).toBe(true)
})

test('platforms: android and web both press the slots, and only web follows the hover', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openAppBars({ leading: 'menu', actions: 'two', title: 'Library' }, { platform })
    await app.press('id:subject-leading')
    await app.press('id:subject-action-0')
    await app.wait(50)
    expect(events(app, 'onLeadingPress')).toHaveLength(1)
    expect(actionPresses(app)).toEqual([0])
    // The hover path (port ink origin tracking) must not throw on a bar.
    if (platform === 'web')
      await app.hover('id:subject')
  }
})
