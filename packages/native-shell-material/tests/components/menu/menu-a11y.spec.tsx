/**
 * Menu — the accessibility-tree half of the suite: the roles and names the
 * headless `role:` selector can read (menus/accessibility.md §Labeling
 * elements: "The accessibility label should be the same as the menu item
 * text."), the disabled row's presence, and the row role a single- vs
 * multi-select menu reports (guidelines §"Single- and multi-select menus").
 *
 * EVIDENCE BOUNDARY: nsh's test API reads roles and labels, not
 * `accessibilityState` (checked / expanded / disabled) and not the
 * `setAccessibilityFocus` command — the open-focus pass cannot be observed
 * headlessly (the section says why), and the state leaves by the component
 * declarations. No assertion here replays a token row or a rendered color:
 * this file owns the tree shape only.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('a11y: the surface is a menu, action rows are menu items and selection rows are radios', async () => {
  const app = await open('./tests/fixtures/menu.tsx', { clock: {} })
  // Nothing of the panel is in the tree while it is closed.
  expect(app.shows('role:menu')).toBe(false)
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  expect(app.shows('role:menu')).toBe(true)
  // A row that carries `selected` (true OR false) is one radio of the
  // single-select menu; a plain action row stays a menuitem (the menuitem
  // role carries no checked state — ARIA).
  expect(app.shows('role:menuitemradio[List view]')).toBe(true)
  expect(app.shows('role:menuitemradio[Grid view]')).toBe(true)
  expect(app.shows('role:menuitem[Rename]')).toBe(true)
  expect(app.count('role:menuitemradio')).toBe(2)
  // The disabled row stays in the tree and reports disabled — the hub asks
  // for a disabled row, never a removed one (guidelines §"Menu items").
  expect(app.shows('role:menuitem[Delete]')).toBe(true)
  expect(app.enabled('role:menuitem[Delete]')).toBe(false)
  // The divider is no row: rows only (accessibility.md §Interactability:
  // "Dividers and gaps can't receive focus.").
  expect(app.count('role:menuitem')).toBe(2)
})

test('a11y: a submenu is its own menu surface and its rows join the tree as menu items', async () => {
  const app = await open('./tests/fixtures/menu-gaps.tsx', { clock: {} })
  await app.press('id:dx-cascade-open')
  await app.waitFor('id:mx-cascade')
  // The panel's own name (MenuProps panelLabel) names the role="menu"
  // landmark; a menu with no label falls back to the texts inside it.
  expect(app.shows('role:menu[Cascading]')).toBe(true)
  expect(app.count('role:menu')).toBe(1)
  await app.press('id:mx-cascade-spacing')
  await app.waitFor('id:mx-cascade-sub')
  // The side panel is a second menu (guidelines §Focus: "focus follows the
  // current hovered or focused submenu") and its rows are menu items.
  expect(app.count('role:menu')).toBe(2)
  expect(app.shows('role:menuitem[1.2]')).toBe(true)
  expect(app.shows('role:menuitemradio[1.2]')).toBe(false)
  // The trigger row itself stays a plain row with a submenu (its expanded
  // state is an accessibilityState, unreadable headlessly).
  expect(app.shows('role:menuitem[Line spacing]')).toBe(true)
})

test('a11y: field triggers are comboboxes; the option list reports the menu rows', async () => {
  const app = await open('./tests/fixtures/menu-gaps.tsx', { clock: {} })
  // The three field forms name their combobox with the field's label (nsh
  // has no label-for association; the label rides `accessibilityLabel`).
  expect(app.shows('role:combobox[Fruit]')).toBe(true)
  expect(app.shows('role:combobox[Search fruit]')).toBe(true)
  expect(app.shows('role:combobox[Places]')).toBe(true)
  // The exposed dropdown is a single-select menu: every option one radio.
  await app.press('id:dx-exposed')
  await app.waitFor('id:dx-exposed-menu')
  expect(app.shows('role:menu')).toBe(true)
  expect(app.count('role:menuitemradio')).toBe(5)
  expect(app.shows('role:menuitemradio[Banana]')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:dx-exposed-menu', { state: 'gone' })
  // The multi-autocomplete is a multi-select menu: the same shapes report as
  // checkboxes (guidelines §"Single- and multi-select menus").
  await app.press('id:dx-multi')
  await app.waitFor('id:dx-multi-menu')
  expect(app.count('role:menuitemcheckbox')).toBe(6)
  expect(app.shows('role:menuitemcheckbox[Lisbon]')).toBe(true)
  expect(app.count('role:menuitemradio')).toBe(0)
})

test('a11y: the autocomplete reports the caller\'s committed value as the selected radio row', async () => {
  const app = await open('./tests/fixtures/menu-gaps.tsx', { clock: {} })
  await app.press('id:dx-auto')
  await app.waitFor('id:dx-auto-menu')
  // Nothing committed yet: the rows are radios of the single-select menu,
  // none of them checked (the query alone is not a choice).
  expect(app.count('role:menuitemradio')).toBe(5)
  await app.type('id:dx-auto-field', 'Banana')
  await app.waitUntil(() => app.count('role:menuitemradio') === 1)
  await app.press('id:dx-auto-opt-0')
  await app.waitFor('text:Query: Banana · Selected: Banana')
  await app.waitFor('id:dx-auto-menu', { state: 'gone' })
  // Re-opened, the caller's committed value is the menu's one checked radio
  // (guidelines §"Single- and multi-select menus": "Single-select menus can
  // have one item selected at a time").
  await app.press('id:dx-auto')
  await app.waitFor('id:dx-auto-menu')
  expect(app.count('role:menuitemradio')).toBe(1)
  expect(app.shows('role:menuitemradio[Banana]')).toBe(true)
})

test('a11y: the Expressive vertical variant keeps one named row with supporting/badge text and a section label', async () => {
  const app = await open('./tests/fixtures/menu-vertical.tsx', { clock: {} })
  await app.press('id:dx-rich-open')
  await app.waitFor('id:mx-rich')
  // One accessible element per row: the supporting and badge text are
  // composed into the row's name, not separate stops.
  expect(app.shows('role:menuitemradio[Rich, With formatting, 2]')).toBe(true)
  expect(app.shows('role:menuitem[Plain, Without formatting]')).toBe(true)
  expect(app.count('role:menuitemradio')).toBe(1)
  expect(app.count('role:menuitem')).toBe(1)
  // The section label/supporting text and the free slots render; the gap is
  // a non-focusable group row.
  expect(app.texts()).toContain('Formats')
  expect(app.texts()).toContain('Choose a format')
  expect(app.texts()).toContain('L')
  expect(app.texts()).toContain('T')
  expect(app.texts()).toContain('2')
  expect(app.shows('id:mx-rich-gap')).toBe(true)
  await app.press('id:mx-rich-item')
  await app.waitFor('text:Picked: rich')
  await app.waitFor('id:mx-rich', { state: 'gone' })
})
