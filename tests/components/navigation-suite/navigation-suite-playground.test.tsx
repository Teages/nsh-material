/**
 * NavigationSuite — the presentation switch, driven through the
 * navigation-suite playground.
 *
 * The playground's `layout` knob pins a presentation (`auto` follows the
 * window), `destinations` is a preset of entry sets and `value` is the state
 * the caller owns, so a combination is an address (`layout=drawer`) rather than
 * a fixture row. What is asserted is the suite's own composition: which chrome
 * a width selects and that the explicit layout overrides it, that a press
 * selects through the mounted chrome, that bar/rail drop the entries only a
 * drawer can show, the delegated chrome roles, and the shared item's badge on
 * every presentation. The playground's own wiring is
 * `playgrounds/navigation-suite/navigation-suite.test.tsx`'s; the focus order,
 * the caller's entry forwarding and the adaptive modal rail stay on the
 * library's fixtures.
 */

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const LAYOUTS = ['bar', 'rail', 'drawer'] as const

function reported(app: Parameters<typeof events>[0], name = 'onChange'): unknown[] {
  return events(app, name).map(event => event.detail)
}

test('every presentation: only its chrome mounts, and its destinations report the selection', async () => {
  for (const layout of LAYOUTS) {
    const app = await openPlayground('navigation-suite', { layout })
    for (const other of LAYOUTS)
      expect(app.shows(`id:subject-${other}`)).toBe(other === layout)
    const item = layout === 'drawer'
      ? `id:subject-drawer-item-search`
      : `id:subject-${layout}-search`
    await app.press(item)
    expect(reported(app)).toEqual(['search'])
    expect(app.accessibility(item)?.selected).toBe(true)
  }
})

test('section labels and dividers are drawer-only entries: the bar and the rail drop them', async () => {
  for (const layout of ['bar', 'rail'] as const) {
    const app = await openPlayground('navigation-suite', { layout, destinations: 'grouped' })
    expect(app.texts()).not.toContain('Workspace')
  }
})

test('an explicit layout pins its chrome even at an expanded width', async () => {
  const pinned = await openPlayground('navigation-suite', { layout: 'bar' }, { width: 900, height: 900 })
  expect(pinned.shows('id:subject-bar')).toBe(true)
  expect(pinned.shows('id:subject-drawer')).toBe(false)
  await pinned.press('id:subject-bar-search')
  expect(reported(pinned)).toEqual(['search'])
})

test('auto at an expanded width maps to the expanded rail; the drawer is an explicit opt-in', async () => {
  const auto = await openPlayground('navigation-suite', { layout: 'auto' }, { width: 900, height: 900 })
  expect(auto.shows('id:subject-rail')).toBe(true)
  expect(auto.shows('id:subject-drawer')).toBe(false)
  expect(auto.shows('id:subject-bar')).toBe(false)

  const drawer = await openPlayground('navigation-suite', { layout: 'drawer' }, { width: 900, height: 900 })
  expect(drawer.shows('id:subject-drawer')).toBe(true)
  expect(drawer.shows('id:subject-rail')).toBe(false)
})

test('a real viewport resize swaps the presentation through all three breakpoints and expands the rail', async () => {
  const app = await openPlayground('navigation-suite')
  // The default window is compact.
  expect(app.shows('id:subject-bar')).toBe(true)
  await app.setViewport(700, 800)
  await app.waitFor('id:subject-rail')
  expect(app.shows('id:subject-bar')).toBe(false)
  await app.waitUntil(() => (app.layout('id:subject-rail')?.width ?? 0) > 0)
  const collapsedWidth = app.layout('id:subject-rail')!.width
  await app.setViewport(900, 900)
  // Still the rail presentation, now the expanded variant: its frame widens
  // past the medium collapsed rail while bar and drawer stay absent.
  await app.waitUntil(() => (app.layout('id:subject-rail')?.width ?? 0) > collapsedWidth)
  expect(app.shows('id:subject-rail')).toBe(true)
  expect(app.shows('id:subject-drawer')).toBe(false)
  expect(app.shows('id:subject-bar')).toBe(false)
  await app.setViewport(390, 800)
  await app.waitFor('id:subject-bar')
  expect(app.shows('id:subject-drawer')).toBe(false)
})

test('a11y: each presentation keeps its audited chrome role/name; the suite root adds no landmark', async () => {
  for (const layout of ['bar', 'rail'] as const) {
    const app = await openPlayground('navigation-suite', { layout })
    expect(app.count('role:tablist')).toBe(1)
    expect(app.count('role:tab[Inbox]')).toBe(1)
    expect(app.count('role:navigation')).toBe(0)
  }
  const drawer = await openPlayground('navigation-suite', { layout: 'drawer' })
  expect(drawer.count('role:navigation[Navigation menu]')).toBe(1)
  expect(drawer.count('role:tablist')).toBe(0)
  expect(drawer.count('role:tab[Inbox]')).toBe(1)
})

test('the item badge renders on every presentation (bar, rail, drawer)', async () => {
  const badge = {
    bar: 'id:subject-bar-inbox',
    rail: 'id:subject-rail-inbox',
    drawer: 'id:subject-drawer-item-inbox',
  }
  for (const layout of LAYOUTS) {
    const view = await openPlayground('navigation-suite', { destinations: 'grouped', layout })
    expect(view.texts()).toContain('7')
    expect(view.count(`${badge[layout]} >> text:7`)).toBe(1)
  }
})
