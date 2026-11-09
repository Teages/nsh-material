/**
 * FAB menu — the accessibility-tree contract: the anchored column is a menu,
 * its rows are named items, the disabled row stays in the tree, and the FAB /
 * close button is a named toggle that reports the menu's state.
 *
 * fab-menu/accessibility.md §Labeling elements is platform-split: the Android
 * section asks for Button rows ("FAB menu items should be labeled: … Role:
 * Button"), the Web section defers to the menus contract (a menu item). The
 * component picks the role per platform, so the two suites below pin both
 * mappings; the shared panel role stays `menu`.
 *
 * The fixture mounts several independent FAB menus (one per color set, the
 * disabled anchors), so every row assertion is scoped to its own `fm-<id>`
 * wrapper — an unscoped `role:button[Toggle menu]` would match all anchors.
 *
 * EVIDENCE BOUNDARY: nsh's test API reads roles, labels and the enabled state,
 * not `accessibilityState` (`expanded` / `disabled` in the tree) and not the
 * `setAccessibilityFocus` command — the initial close-button focus, the Tab
 * order and the Escape return are verified in the live web DOM by
 * `tools/probe-menu-a11y.mts`. Nothing here replays a token row or a color.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('a11y: the column is a menu, each row a named menu item, the disabled row stays', async () => {
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
  // Closed: no column in the tree.
  expect(app.shows('role:menu')).toBe(false)
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  expect(app.count('role:menu')).toBe(1)
  // The labels ARE the visible row texts (accessibility.md §Labeling
  // elements: "Label: Match the item's UI text"). The overlay is its own
  // surface, so a wrapper scope cannot see the rows: only the open menu's
  // rows are in the tree, and the fixture keeps one menu open at a time.
  expect(app.shows('role:menuitem[New post]')).toBe(true)
  expect(app.shows('role:menuitem[New story]')).toBe(true)
  expect(app.count('role:menuitem')).toBe(3)
  // The disabled row is disabled, not removed (menus/accessibility.md
  // §Interactability: disabled items stay focusable in the menu). The gated
  // menu is the fixture's disabled-item one.
  await app.keyboard.press('escape')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  await app.press('id:fm-gated-fab')
  await app.waitFor('id:fm-gated-menu')
  expect(app.shows('role:menuitem[Go live]')).toBe(true)
  expect(app.enabled('id:fm-gated-item-live')).toBe(false)
})

test('a11y: the FAB / close button is one element named per state', async () => {
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
  // The default (Android close-button) label; the visible FAB and the open
  // close button are the SAME persistent element.
  expect(app.shows('id:fm-primary >> role:button[Toggle menu]')).toBe(true)
  expect(app.enabled('id:fm-primary >> role:button[Toggle menu]')).toBe(true)
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  expect(app.shows('id:fm-primary >> role:button[Toggle menu]')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  // A caller that names the menu (the web labeling rule) gets that name on
  // the closed FAB; opening turns the element into the close button, whose
  // label is "Toggle menu" with the expanded state.
  expect(app.shows('id:fm-icons >> role:button[Create]')).toBe(true)
  await app.press('id:fm-icons-fab')
  await app.waitFor('id:fm-icons-menu')
  expect(app.shows('id:fm-icons >> role:button[Toggle menu]')).toBe(true)
  expect(app.shows('id:fm-icons >> role:button[Create]')).toBe(false)
  await app.keyboard.press('escape')
  await app.waitFor('id:fm-icons-menu', { state: 'gone' })
  expect(app.shows('id:fm-icons >> role:button[Create]')).toBe(true)
  // A disabled anchor keeps its name and reports disabled, and a forced open
  // state renders no menu (the state itself is an accessibilityState, not
  // readable headlessly).
  await app.press('text:force open')
  await app.waitFor('text:forced open: true')
  expect(app.shows('id:fm-forced-menu')).toBe(false)
  expect(app.shows('id:fm-forced >> role:button[Toggle menu]')).toBe(true)
})

test('a11y (Android): the rows report as buttons, as the component page asks', async () => {
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {}, platform: 'android' })
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  expect(app.shows('role:menu')).toBe(true)
  // The rows are the platform's Button, and no longer the web's menuitem.
  expect(app.shows('role:button[New post]')).toBe(true)
  expect(app.shows('role:menuitem[New post]')).toBe(false)
  // The close button is the same named toggle on Android.
  expect(app.shows('id:fm-primary >> role:button[Toggle menu]')).toBe(true)
})
