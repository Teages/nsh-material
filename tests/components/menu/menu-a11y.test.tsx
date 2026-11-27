/**
 * Menu — the accessibility-tree half of the suite, for the two tree facts a
 * playground cannot hold: the `panelLabel` prop's named `role="menu"` landmark
 * (an accessibility-only prop, so no knob carries it) and the Expressive
 * vertical variant's JSX slots (a leading and trailing element, a badge) read
 * as one named row. Every other role and name a prop leaves — the selected
 * row's `menuitemradio`, the action rows' `menuitem`, the field triggers'
 * combobox names and the single- vs multi-select option roles — is
 * `./menu-playground.test.tsx`'s, driven through the menus playground.
 *
 * EVIDENCE BOUNDARY: nsh's test API reads roles and labels, not
 * `accessibilityState` (checked / expanded / disabled) and not the
 * `setAccessibilityFocus` command — the open-focus pass cannot be observed
 * headlessly (the section says why), and the state leaves by the component
 * declarations. No assertion here replays a token row or a rendered color:
 * this file owns the tree shape only.
 */

import { expect, open, test } from 'nsh/test'

test('a11y: the panel label names the menu landmark (panelLabel has no knob)', async () => {
  const app = await open('../../fixtures/menu-gaps.tsx', { clock: {} })
  await app.press('id:dx-cascade-open')
  await app.waitFor('id:mx-cascade')
  // A menu with a label is a named landmark; the panel's own name is
  // `MenuProps.panelLabel`, an accessibility-only prop the playground leaves
  // out (its knob list carries no a11y-only prop). The submenu's second
  // surface and its rows are `./menu-playground.test.tsx`'s.
  expect(app.shows('role:menu[Cascading]')).toBe(true)
  expect(app.count('role:menu')).toBe(1)
  await app.press('id:mx-cascade-spacing')
  await app.waitFor('id:mx-cascade-sub')
  expect(app.count('role:menu')).toBe(2)
})

test('a11y: the Expressive vertical variant keeps one named row with supporting/badge text and a section label', async () => {
  const app = await open('../../fixtures/menu-vertical.tsx', { clock: {} })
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
