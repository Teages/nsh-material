/**
 * FAB menu — the prop combinations, driven through the fab-menu playground.
 *
 * The playground's knobs are the FabMenu's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`view=items&items=six&open=true`) rather than a fixture row. What is
 * asserted is the component's: the anchor's open/close cycle, every preset's
 * row reporting its own id before closing the column, the item and anchor
 * gates, Escape, the re-entry during the leave stagger, and the platform role
 * mappings. The playground's own wiring is
 * `playgrounds/fab-menu/fab-menu.test.tsx`'s; the frame probes (the scroll cap,
 * the anchor sizes, the web panel's hug) stay on
 * `tests/fixtures/fab-menu.tsx` with `./fab-menu-backfill.test.tsx`.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

/**
 * The rows of each item preset in `playgrounds/fab-menu/playground.tsx`. The
 * disabled preset is the three-row one whose third row takes no press.
 */
const PRESETS: Record<string, string[]> = {
  'two': ['post', 'story'],
  'three': ['post', 'story', 'live'],
  'six': [
    'post',
    'story',
    'live',
    'photo',
    'file',
    'event',
  ],
  'with-disabled': ['post', 'story', 'live'],
}

function openFabMenu(
  params: Record<string, unknown> = {},
  options: {
    platform?: 'android' | 'web' | 'macos'
    width?: number
    height?: number
  } = {},
): Promise<App> {
  return openPlayground('fab-menu', params, options)
}

function details(app: App, name: string): unknown[] {
  return events(app, name).map(event => event.detail)
}

test('items: every preset\'s row reports its own id and closes the column', async () => {
  for (const [preset, rows] of Object.entries(PRESETS)) {
    const app = await openFabMenu({ items: preset, open: true })
    for (const id of rows) {
      const row = `id:subject-item-${id}`
      await app.waitFor(row)
      if (preset === 'with-disabled' && id === 'live') {
        // The gated row stays in the tree, announced disabled.
        expect(app.enabled(row)).toBe(false)
        await expect(() => app.press(row)).rejects.toThrow()
        continue
      }
      await app.press(row)
      expect(details(app, 'onAction')).toContain(id)
      await app.waitFor('id:subject-menu', { state: 'gone' })
      await app.press('id:subject-fab')
      await app.waitFor('id:subject-menu')
    }
    expect(details(app, 'onAction')).toEqual(rows.filter(id => !(preset === 'with-disabled' && id === 'live')))
  }
})

test('items example at 420px: the open panel stays inside the window and aligned to its anchor', async () => {
  const app = await openFabMenu({ view: 'items' }, { platform: 'web', width: 420, height: 900 })
  // The example shows one open column, so its trailing-aligned panel is never clipped by the
  // left window edge nor covered by another instance's panel.
  await app.waitUntil(() => {
    const panel = app.layout('id:subject-three-menu')
    const fab = app.layout('id:subject-three-fab')
    return panel != null && fab != null && Math.abs(panel.x + panel.width - (fab.x + fab.width)) < 1
  })
  const panel = app.layout('id:subject-three-menu')!
  expect(panel.x).toBeGreaterThanOrEqual(0)
  expect(panel.x + panel.width).toBeLessThanOrEqual(420)
  expect(app.count('role:menu')).toBe(1)
})

test('the anchor toggles the column, and an item press reports before closing it', async () => {
  const app = await openFabMenu()
  expect(app.shows('id:subject-menu')).toBe(false)
  const closedAnchor = app.layout('id:subject-fab')!
  await app.press('id:subject-fab')
  await app.waitFor('id:subject-menu')
  // The column rides an Overlay, so opening it must not move the anchor.
  const openAnchor = app.layout('id:subject-fab')!
  expect(openAnchor.x).toBe(closedAnchor.x)
  expect(openAnchor.y).toBe(closedAnchor.y)
  for (const label of ['New post', 'New story', 'Go live'])
    expect(app.texts()).toContain(label)
  await app.press('id:subject-item-post')
  expect(details(app, 'onAction')).toEqual(['post'])
  await app.waitFor('id:subject-menu', { state: 'gone' })
  expect(details(app, 'onChange')).toEqual([true, false])
  await app.press('id:subject-fab')
  await app.waitFor('id:subject-menu')
  await app.press('id:subject-fab')
  await app.waitFor('id:subject-menu', { state: 'gone' })
  expect(details(app, 'onChange')).toEqual([true, false, true, false])
  // No action fired on the bare toggles.
  expect(details(app, 'onAction')).toEqual(['post'])

  // The starting open state is the caller's: the example shows both anchors.
  const states = await openFabMenu({ view: 'open' })
  expect(states.shows('id:subject-off-menu')).toBe(false)
  expect(states.shows('id:subject-on-menu')).toBe(true)
})

test('escape closes the open menu', async () => {
  const app = await openFabMenu({ open: true })
  expect(app.shows('id:subject-menu')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-menu', { state: 'gone' })
  expect(details(app, 'onChange')).toEqual([false])
})

test('a re-open issued during the leave stagger re-enters at once', async () => {
  // The close request only starts the staggered leave: the anchor must stay
  // pressable through that window, and the next press re-opens immediately.
  const app = await openFabMenu()
  await app.press('id:subject-fab')
  await app.waitFor('id:subject-menu')
  await app.press('id:subject-fab')
  await app.press('id:subject-fab')
  await app.waitFor('id:subject-menu')
  expect(details(app, 'onChange')).toEqual([true, false, true])
  await app.press('id:subject-item-story')
  expect(details(app, 'onAction')).toEqual(['story'])
})

test('disabled: the anchor rejects presses, and an open flag it cannot use renders no menu', async () => {
  const app = await openFabMenu({ disabled: true })
  expect(app.enabled('id:subject-fab')).toBe(false)
  await expect(() => app.press('id:subject-fab')).rejects.toThrow()
  expect(app.shows('id:subject-menu')).toBe(false)

  // A controlled open state forced true on a disabled anchor renders nothing.
  const forced = await openFabMenu({ view: 'disabled', open: true })
  expect(forced.shows('id:subject-off-menu')).toBe(true)
  expect(forced.enabled('id:subject-off-fab')).toBe(true)
  expect(forced.shows('id:subject-on-menu')).toBe(false)
  expect(forced.shows('id:subject-on-item-post')).toBe(false)
  expect(forced.enabled('id:subject-on-fab')).toBe(false)
  await expect(() => forced.press('id:subject-on-fab')).rejects.toThrow()
})

test('a11y: each open column is one menu of named items, and the disabled row stays', async () => {
  for (const [preset, rows] of Object.entries(PRESETS)) {
    const app = await openFabMenu({ items: preset, open: true })
    expect(app.count('role:menu')).toBe(1)
    // The labels ARE the visible row texts; the disabled preset's third row is
    // disabled, not removed.
    expect(app.shows('role:menuitem[New post]')).toBe(true)
    if (rows.includes('live')) {
      expect(app.shows('role:menuitem[Go live]')).toBe(true)
      expect(app.enabled('id:subject-item-live')).toBe(preset !== 'with-disabled')
    }
    expect(app.count('role:menuitem')).toBe(rows.length)
  }
})

test('a11y (Android): the rows report as buttons, as the component page asks', async () => {
  const app = await openFabMenu({ view: 'items' }, { platform: 'android' })
  expect(app.shows('role:menu')).toBe(true)
  expect(app.shows('role:button[New post]')).toBe(true)
  expect(app.shows('role:menuitem[New post]')).toBe(false)
  // The anchor is the same named toggle on Android.
  expect(app.shows('id:subject-three >> role:button[Toggle menu]')).toBe(true)
})
