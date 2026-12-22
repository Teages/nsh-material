/**
 * Carousel — the prop combinations, driven through the carousel playground.
 *
 * The playground's knobs are the Carousel's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`layout=hero&alignment=center&disabledItems=true`) rather than a fixture
 * row. What is asserted is the component's: press routing per layout and
 * alignment, the selection a scroll moves, the end-of-row settle, the per-item
 * disabled gate, the focal item a layout or alignment change re-anchors, the
 * row's group label with each item's position name, and the Show all forms.
 *
 * What stays on `tests/fixtures/carousel.tsx` is what the playground cannot
 * hold: an `onLayout` frame probe (the resolved keyline widths the engine lays
 * out, the multi-aspect band, the reduced-motion flattening, the resize), the
 * caller-owned Show all page and the state-elevation rows. The playground's
 * own wiring is `playgrounds/carousel/carousel.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const LAYOUTS = [
  'multi-browse',
  'uncontained',
  'hero',
  'multi-aspect',
  'full-screen',
  'fading',
] as const
const ALIGNMENTS = ['start', 'center'] as const

function openCarousel(params: Record<string, unknown> = {}): Promise<App> {
  return openPlayground('carousel', params)
}

/** The selection the row reported, in order. */
function indexes(app: App): number[] {
  return events(app, 'onIndexChange').map(event => Number(event.detail))
}

/** The selection the row last reported. */
function selection(app: App): number {
  const reported = indexes(app)
  return reported[reported.length - 1] ?? -1
}

/** The indices the playground reported a press from, in order. */
function pressed(app: App): number[] {
  return events(app, 'onItemPress').map(event => Number(event.detail))
}

/** One item's frame relative to the carousel viewport (stage-independent). */
function relativeFrame(app: App, id: string) {
  const viewport = app.layout('id:subject-viewport')!
  const frame = app.layout(id)!
  return {
    x: frame.x - viewport.x,
    y: frame.y - viewport.y,
    width: frame.width,
    height: frame.height,
  }
}

test('every layout × alignment: a press selects that item on its own row', async () => {
  for (const layout of LAYOUTS) {
    for (const alignment of ALIGNMENTS) {
      const app = await openCarousel({ layout, alignment })
      // The centred hero anchors on its large item, every other arrangement on
      // its first one.
      expect(selection(app)).toBe(
        layout === 'hero' && alignment === 'center'
          ? 1
          : 0,
      )
      await app.press('id:subject-item-2')
      expect(selection(app)).toBe(2)
      expect(pressed(app)).toEqual([2])
    }
  }
})

test('a scroll moves the selection and is not a press', async () => {
  const app = await openCarousel()
  expect(selection(app)).toBe(0)
  await app.scroll('id:subject-scroll', 240)
  const forward = selection(app)
  expect(forward > 0).toBe(true)
  expect(pressed(app)).toEqual([])
  await app.scroll('id:subject-scroll', -240)
  expect(selection(app) < forward).toBe(true)
  expect(pressed(app)).toEqual([])
})

test('every layout settles at the end of the row on the LAST item', async () => {
  // Before the provider's end shift the last item's rest offset sat past the
  // content end, so the settle bounced back to the second-to-last one. The
  // centred hero is the arrangement whose end shift differs.
  const combos = [
    ...LAYOUTS.map(layout => ({ layout, alignment: 'start' })),
    { layout: 'hero', alignment: 'center' },
  ]
  for (const combo of combos) {
    const app = await openCarousel(combo)
    await app.scroll('id:subject-scroll', 4000)
    expect(selection(app)).toBe(7)
    expect(pressed(app)).toEqual([])
  }
})

test('every layout: a disabled item keeps its place and ignores the press, its neighbour still selects', async () => {
  for (const layout of LAYOUTS) {
    for (const outlinedItems of [false, true]) {
      const app = await openCarousel({ layout, outlinedItems, disabledItems: true })
      expect(app.enabled('id:subject-item-1')).toBe(false)
      await expect(() => app.press('id:subject-item-1')).rejects.toThrow('is disabled')
      expect(pressed(app)).toEqual([])
      expect(app.enabled('id:subject-item-2')).toBe(true)
      await app.press('id:subject-item-2')
      expect(selection(app)).toBe(2)
      expect(pressed(app)).toEqual([2])
    }
  }
})

test('a disabled item dims its whole content to the 0.38 disabled cue', async () => {
  const app = await openCarousel({ view: 'disabled-items' })
  expect(app.viewStyle('id:subject-off-item-1-content')?.opacity).toBe(1)
  expect(Math.abs((app.viewStyle('id:subject-on-item-1-content')?.opacity ?? 0) - 0.38)).toBeLessThan(1e-6)
})

test('the disabled gate is live: the same item presses once the knob is off', async () => {
  const app = await openCarousel()
  await app.press('id:expand')
  await app.press('id:knob-disabledItems')
  expect(app.enabled('id:subject-item-1')).toBe(false)
  await expect(() => app.press('id:subject-item-1')).rejects.toThrow('is disabled')
  await app.press('id:knob-disabledItems')
  expect(app.enabled('id:subject-item-1')).toBe(true)
  await app.press('id:subject-item-1')
  expect(pressed(app)).toEqual([1])
})

test('alignment: the centred hero anchors on its large item and a press on the leading small selects it', async () => {
  const app = await openCarousel({ view: 'alignment' })
  const anchored = events(app, 'onIndexChange')
  expect(anchored.filter(event => event.instance === 'start').map(event => event.detail)).toEqual([0])
  expect(anchored.filter(event => event.instance === 'center').map(event => event.detail)).toEqual([0, 1])
  await app.press('id:subject-center-item-0')
  expect(events(app, 'onItemPress')).toEqual([
    { name: 'onItemPress', detail: 0, instance: 'center' },
  ])
  expect(events(app, 'onIndexChange').filter(event => event.instance === 'center').pop()?.detail).toBe(0)
  expect(selection(app)).toBe(0)
})

test('a layout or alignment change re-anchors the same mounted row', async () => {
  const app = await openCarousel()
  await app.press('id:expand')
  await app.press('id:knob-layout-hero')
  expect(selection(app)).toBe(0)
  await app.press('id:knob-alignment-center')
  expect(selection(app)).toBe(1)
  await app.press('id:knob-layout-uncontained')
  expect(selection(app)).toBe(0)
})

test('the row is a named group and each item is a press target named with its position', async () => {
  // accessibility.md §Labeling elements: the carousel container has the
  // container role and its label reads the item count. nsh has no carousel
  // role, so the container is a named `group` — a CONTAINER role, which keeps
  // the items reachable (a labelled non-container element would be ONE
  // accessibility element on iOS and swallow them).
  for (const [items, count] of [
    ['uniform', 8],
    ['aspect', 6],
  ] as const) {
    const app = await openCarousel({ items })
    expect(app.count(`role:group[Carousel, ${count} items]`)).toBe(1)
    // The items themselves are the Tab stops the page asks for, not the
    // container: no item-less list container remains.
    expect(app.count('role:list')).toBe(0)
  }
  const app = await openCarousel()
  await app.press('label:Studio session, 3 of 8')
  expect(pressed(app)).toEqual([2])
})

test('Show all: the header form replaces the text button, and each form reports its press', async () => {
  const header = await openCarousel({ header: 'title', showAll: true })
  expect(header.shows('id:subject-show-all-arrow')).toBe(true)
  expect(header.shows('id:subject-show-all')).toBe(false)
  expect(header.count('role:button[Show all]')).toBe(1)
  await header.press('id:subject-show-all-arrow')
  expect(events(header, 'onShowAll')).toHaveLength(1)

  const footer = await openCarousel({ showAll: true })
  expect(footer.shows('id:subject-show-all-arrow')).toBe(false)
  expect(footer.shows('id:subject-show-all')).toBe(true)
  await footer.press('id:subject-show-all')
  expect(events(footer, 'onShowAll')).toHaveLength(1)

  // No affordance either way without the prop.
  const none = await openCarousel()
  expect(none.shows('id:subject-show-all-arrow')).toBe(false)
  expect(none.shows('id:subject-show-all')).toBe(false)
  expect(none.count('role:button[Show all]')).toBe(0)
})

test('full-screen defaults to a vertical feed at the viewport width with the 16dp gap', async () => {
  const app = await openCarousel({ layout: 'full-screen' })
  const viewport = app.layout('id:subject-viewport')!
  const first = app.layout('id:subject-item-0')!
  const second = app.layout('id:subject-item-1')!
  expect(first.width).toBe(viewport.width)
  expect(second.width).toBe(viewport.width)
  expect(second.x).toBe(first.x)
  expect(second.y - (first.y + first.height)).toBe(16)
})

test('orientation horizontal on full-screen lays the row out horizontally with the 16dp gap', async () => {
  const app = await openCarousel({ layout: 'full-screen', orientation: 'horizontal' })
  const first = app.layout('id:subject-item-0')!
  const second = app.layout('id:subject-item-1')!
  expect(first.height > 0).toBe(true)
  expect(second.y).toBe(first.y)
  expect(second.x - (first.x + first.width)).toBe(16)
})

test('orientation vertical on a horizontal layout scrolls on y and moves the selection', async () => {
  const app = await openCarousel({ layout: 'multi-browse', orientation: 'vertical' })
  expect(selection(app)).toBe(0)
  await app.scroll('id:subject-scroll', 240)
  expect(selection(app) > 0).toBe(true)
  expect(pressed(app)).toEqual([])
})

test('switching orientation live re-lays the items on the new axis', async () => {
  const live = await openCarousel({ layout: 'multi-browse' })
  await live.press('id:expand')
  await live.press('id:knob-orientation-vertical')
  await live.waitUntil(() => {
    const first = relativeFrame(live, 'id:subject-item-0')
    const second = relativeFrame(live, 'id:subject-item-1')
    return first.x === second.x && second.y > first.y
  })
  const fresh = await openCarousel({ layout: 'multi-browse', orientation: 'vertical' })
  expect(relativeFrame(live, 'id:subject-item-0')).toEqual(relativeFrame(fresh, 'id:subject-item-0'))
  expect(relativeFrame(live, 'id:subject-item-1')).toEqual(relativeFrame(fresh, 'id:subject-item-1'))
})

test('outlined items paint the border overlay inside the item frame; plain items have none', async () => {
  const outlined = await openCarousel({ outlinedItems: true })
  const item = outlined.layout('id:subject-item-0')!
  const border = outlined.layout('id:subject-item-0-border')!
  expect(border).toMatchObject({
    x: item.x,
    y: item.y,
    width: item.width,
    height: item.height,
  })
  const plain = await openCarousel()
  expect(plain.shows('id:subject-item-0-border')).toBe(false)
  expect(plain.count('id:subject-item-0-border')).toBe(0)
})
