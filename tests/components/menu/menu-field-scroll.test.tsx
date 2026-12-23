/**
 * Menu — its scroll is gated on what it measures. A menu that fits mounts no
 * Scroll, flat or grouped: nothing clips the shadows its groups draw at the
 * panel's edges. One whose entries overflow the cap mounts one and is held to
 * the room the Overlay has on its side; `menu={{ scrollable: false }}` opts
 * out of that on `FieldMenuBox` and on the option field built on it; and the
 * first row still takes the focus when the Scroll mounts after the first
 * layout.
 *
 * The frames are the layout tree's, and the room is the fixture's control
 * overlay's own `available.height`: the same engine, the same row of
 * anchors, no resolved cap replayed. What reaches the last row is a real
 * scroll.
 */

import type { App, LayoutTreeNode, ViewLayout } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/menu-field-scroll.tsx'
/** A phone in landscape: wide, and too short for a long menu under its field. */
const LANDSCAPE = { width: 852, height: 393 }
/** The same width with room for every row of the fixture's lists. */
const TALL = { width: 852, height: 1200 }
/** The cap `cap-max` carries: past the landscape room and inside the tall one. */
const MAX_HEIGHT = 480
/** The cap `cap-min` carries: under the landscape room, so it is the height there. */
const MIN_HEIGHT = 120

function subtreeHas(node: LayoutTreeNode, testID: string): boolean {
  return node.testID === testID || node.children.some(child => subtreeHas(child, testID))
}

function hasScrollAncestor(nodes: LayoutTreeNode[], testID: string): boolean {
  return nodes.some(node =>
    (node.type === 'scroll' && subtreeHas(node, testID))
    || hasScrollAncestor(node.children, testID))
}

/** Where layout placed a view once it is on screen. */
function frame(app: App, testID: string): ViewLayout {
  const layout = app.layout(testID)
  if (layout === null)
    throw new Error(`${testID} is not on screen`)
  return layout
}

/**
 * Opens an overflowing field menu on the landscape viewport and holds it to
 * its room: its rows in a Scroll, its panel under its field and inside the
 * window, and a real scroll brings its last row in. Leaves it open, scrolled
 * to the end; the panel's frame is returned.
 */
async function openOverflowing(app: App, id: string, last: number): Promise<ViewLayout> {
  await app.press(`id:${id}`)
  await app.waitFor(`id:${id}-menu`)
  await app.wait(100)
  const field = frame(app, `id:${id}`)
  const panel = frame(app, `id:${id}-menu`)
  expect(hasScrollAncestor(app.layoutTree(), `${id}-opt-0`)).toBe(true)
  expect(panel.y).toBeGreaterThanOrEqual(field.y + field.height)
  expect(panel.height).toBeGreaterThan(0)
  expect(panel.y + panel.height).toBeLessThanOrEqual(LANDSCAPE.height)
  const lastRow = `id:${id}-opt-${last}`
  expect(frame(app, lastRow).clipped).toBe(true)
  await app.scroll(`id:${id}-menu`, 600)
  await app.waitUntil(() => frame(app, lastRow).clipped === false)
  return panel
}

test('a menu that fits mounts no Scroll, flat or grouped: every row is on screen, unclipped', async () => {
  const app = await open(FIXTURE, { clock: {}, ...TALL })
  await app.press('id:dd-scroll')
  await app.waitFor('id:dd-scroll-menu')
  await app.wait(100)
  expect(hasScrollAncestor(app.layoutTree(), 'dd-scroll-opt-0')).toBe(false)
  expect(app.shows('id:dd-scroll-opt-11')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:dd-scroll-menu', { state: 'gone' })

  await app.press('id:dd-grouped')
  await app.waitFor('id:dd-grouped-menu')
  await app.wait(100)
  expect(hasScrollAncestor(app.layoutTree(), 'dd-grouped-opt-0')).toBe(false)
  expect(app.shows('id:dd-grouped-group-fruit')).toBe(true)
  expect(app.shows('id:dd-grouped-group-herbs')).toBe(true)
  expect(app.shows('id:dd-grouped-opt-7')).toBe(true)
})

test('a field menu that overflows scrolls by default, flat or grouped: it stays under its field inside the window, and the last option is reached by scrolling', async () => {
  // Where the whole list fits, the same menu is as tall as its rows.
  const tall = await open(FIXTURE, { clock: {}, ...TALL })
  await tall.press('id:dd-scroll')
  await tall.waitFor('id:dd-scroll-menu')
  const full = frame(tall, 'id:dd-scroll-menu')
  expect(full.y + full.height).toBeLessThan(TALL.height)

  const app = await open(FIXTURE, { clock: {}, ...LANDSCAPE })
  // Flat, built-in rows.
  const flat = await openOverflowing(app, 'dd-scroll', 11)
  expect(flat.height).toBeLessThan(full.height)
  await app.press('id:dd-scroll-opt-11')
  await app.waitFor('text:picked Option 12')
  await app.waitFor('id:dd-scroll-menu', { state: 'gone' })

  // Grouped custom rows.
  await openOverflowing(app, 'dd-grouped', 7)
  await app.press('id:dd-grouped-opt-7')
  await app.waitFor('text:picked Parsley')
  await app.waitFor('id:dd-grouped-menu', { state: 'gone' })
})

test('menu={{ scrollable: false }} opts out on FieldMenuBox and on the option field built on it: no scroll view holds the rows, overflowing or not', async () => {
  const app = await open(FIXTURE, { clock: {}, ...LANDSCAPE })
  // The same twelve options that overflow in the test above, with nothing to
  // bring the last rows in: they stay off-screen, and the step finds no scroll
  // view in or around the panel.
  await app.press('id:dd-noscroll')
  await app.waitFor('id:dd-noscroll-menu')
  await app.wait(100)
  expect(hasScrollAncestor(app.layoutTree(), 'dd-noscroll-opt-0')).toBe(false)
  expect(app.shows('id:dd-noscroll-opt-11')).toBe(false)
  await expect(app.scroll('id:dd-noscroll-menu', 100)).rejects.toMatchObject({ code: 'ERR_NSH_TEST_NOT_FOUND' })
  await app.press('id:dd-noscroll-opt-2')
  await app.waitFor('text:picked Option 03')
  await app.waitFor('id:dd-noscroll-menu', { state: 'gone' })

  await app.press('id:box-noscroll')
  await app.waitFor('id:box-noscroll-menu')
  await app.wait(100)
  expect(hasScrollAncestor(app.layoutTree(), 'box-noscroll-opt-0')).toBe(false)
  await expect(app.scroll('id:box-noscroll-menu', 100)).rejects.toMatchObject({ code: 'ERR_NSH_TEST_NOT_FOUND' })
  await app.press('id:box-noscroll-opt-1')
  await app.waitFor('text:picked Option 02')
  await app.waitFor('id:box-noscroll-menu', { state: 'gone' })
})

test('an anchored scrollable menu takes the Overlay\'s room on its side; maxHeight gives way to a smaller room and holds against a larger one', async () => {
  const app = await open(FIXTURE, { clock: {}, ...LANDSCAPE })
  // The control: what the Overlay itself reports as the room under an anchor
  // in the triggers' row — between the two caps the other menus carry.
  const room = Number(app.texts().find(text => text.startsWith('room '))?.slice(5))
  expect(room).toBeGreaterThan(MIN_HEIGHT)
  expect(room).toBeLessThan(MAX_HEIGHT)

  await app.press('id:dx-cap')
  await app.waitFor('id:mx-cap')
  await app.wait(100)
  const trigger = frame(app, 'id:dx-cap')
  const panel = frame(app, 'id:mx-cap')
  // Under its trigger, exactly as tall as the room there, so inside the window.
  expect(panel.y).toBeGreaterThanOrEqual(trigger.y + trigger.height)
  expect(Math.round(panel.height)).toBe(Math.round(room))
  expect(panel.y + panel.height).toBeLessThanOrEqual(LANDSCAPE.height)
  // The rows past the room are the Scroll's to bring in.
  expect(frame(app, 'id:mx-cap-19').clipped).toBe(true)
  await app.scroll('id:mx-cap', 800)
  await app.waitUntil(() => frame(app, 'id:mx-cap-19').clipped === false)
  await app.press('id:mx-cap-19')
  await app.waitFor('text:picked Item 20')
  await app.waitFor('id:mx-cap', { state: 'gone' })

  // Past the room, `maxHeight` gives way to it: the same trigger row, so the
  // same room as the menu above, and inside the window.
  await app.press('id:dx-cap-max')
  await app.waitFor('id:mx-cap-max')
  await app.wait(100)
  const capped = frame(app, 'id:mx-cap-max')
  expect(Math.round(capped.height)).toBe(Math.round(room))
  expect(capped.height).toBeLessThan(MAX_HEIGHT)
  expect(capped.y + capped.height).toBeLessThanOrEqual(LANDSCAPE.height)
  await app.keyboard.press('escape')
  await app.waitFor('id:mx-cap-max', { state: 'gone' })

  // Under the room, `maxHeight` is the height.
  await app.press('id:dx-cap-min')
  await app.waitFor('id:mx-cap-min')
  await app.wait(100)
  expect(frame(app, 'id:mx-cap-min').height).toBe(MIN_HEIGHT)
  await app.keyboard.press('escape')
  await app.waitFor('id:mx-cap-min', { state: 'gone' })

  // Where the room allows it, `maxHeight` is the height too.
  const tall = await open(FIXTURE, { clock: {}, ...TALL })
  await tall.press('id:dx-cap-max')
  await tall.waitFor('id:mx-cap-max')
  expect(frame(tall, 'id:mx-cap-max').height).toBe(MAX_HEIGHT)
})

test('keyboard: the first row takes the focus on open although the Scroll mounts after the first layout', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos', ...LANDSCAPE })
  await app.press('id:dx-cap')
  await app.waitFor('id:mx-cap')
  await app.wait(100)
  // The rows overflow, so the Scroll that holds them remounted them.
  expect(hasScrollAncestor(app.layoutTree(), 'mx-cap-0')).toBe(true)
  // Down moves OFF the first row — it held the focus — and Enter activates the second.
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:picked Item 02')
  await app.waitFor('id:mx-cap', { state: 'gone' })
})
