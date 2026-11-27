/**
 * FAB menu — the anchor's naming contract: the FAB and the close button are one
 * persistent element named per state, and the caller's `anchorLabel` is the
 * closed FAB's name (fab-menu/accessibility.md §Labeling elements: the Web
 * section asks the FAB's label to describe the menu it opens).
 *
 * `anchorLabel` is an accessibility-only prop, so no playground knob carries it
 * and the two names need a screen of their own. The column's and the rows'
 * roles (per platform), the item gate and the disabled anchor are
 * `./fab-menu-playground.test.tsx`'s.
 *
 * The fixture mounts several independent FAB menus (one per color set), so
 * every assertion is scoped to its own `fm-<id>` wrapper — an unscoped
 * `role:button[Toggle menu]` would match all anchors.
 *
 * EVIDENCE BOUNDARY: nsh's test API reads roles, labels and the enabled state,
 * not `accessibilityState` (`expanded` / `disabled` in the tree) and not the
 * `setAccessibilityFocus` command — the initial close-button focus, the Tab
 * order and the Escape return are verified in the live web DOM by
 * `tools/probe-menu-a11y.mts`. Nothing here replays a token row or a color.
 */

import { expect, open, test } from 'nsh/test'

test('a11y: the FAB / close button is one element named per state', async () => {
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {} })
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
})
