/**
 * FloatingToolbar — the accessibility-tree contract: a NAMED role="toolbar"
 * container (a nsh container role, so the actions stay reachable), actions
 * named in both expansion states, the "More actions" trigger opening the
 * audited Menu, and the hub's Tab/Space/Enter walk. The prop combinations are
 * `./floating-toolbar-playground.test.tsx`'s; the measured frames, the caller
 * slots and the scroll behaviours stay in floating-toolbar.test.tsx.
 *
 * Fixture: tests/fixtures/floating-toolbar.tsx.
 */

import { expect, open, test } from 'nsh/test'

test('a11y: the toolbar is a named container; collapsed actions keep their names; the overflow opens the audited menu', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // accessibility.md §Labeling elements: "On web, the toolbar container
  // should have the toolbar role." `toolbar` is one of nsh's container roles,
  // so the named group keeps its actions in the tree — every pill in the
  // fixture (the main/vertical/icons/overflow/scroll rows plus the R22
  // FAB/slot/budget rows and the two collapse rows).
  expect(app.count('role:toolbar[Toolbar]')).toBe(13)
  // The paired FAB is NOT a toolbar item: it is a sibling of the toolbar
  // element, so the count above excludes it and only the pill carries the
  // container role.
  expect(app.count('id:ft-fab-group >> role:toolbar')).toBe(1)
  // Collapsed, the visible labels are gone but every action keeps its name —
  // the page's "maintain access ... when the content is scrolled or collapsed".
  expect(app.texts()).not.toContain('Share')
  expect(app.count('id:ft-main >> role:button[Share]')).toBe(1)
  expect(app.count('id:ft-main >> role:button[Save]')).toBe(1)
  // The vertical pill has the same container/name contract.
  expect(app.count('id:ft-v >> role:button[Like]')).toBe(1)
  // The overflow trigger is a named button and opens the audited menu (the
  // role="menu" / role="menuitemradio" contract is the menu family's; the
  // hidden rows carry the selectable `selected` state, so their menuitem
  // role is the radio variant).
  expect(app.count('id:ft-overflow-h-overflow >> role:button[More actions]')).toBe(1)
  await app.press('id:ft-overflow-h-overflow-button')
  await app.waitFor('id:ft-overflow-h-overflow-menu')
  expect(app.shows('role:menu')).toBe(true)
  expect(app.count('role:menuitemradio[Five]')).toBe(1)
  expect(app.count('role:menuitemradio[Four]')).toBe(1)
})

test('keyboard: Tab lands on the caller toggle then the toolbar actions; Enter activates', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {}, platform: 'macos' })
  // accessibility.md: initial focus lands on the first interactive element;
  // Tab or Arrows navigate; Space/Enter activate. The fixture's first stop is
  // the caller's expand toggle; the toolbar's first action is the next stop
  // (the toolbar root itself is a container, not a stop).
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Expanded: true')

  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Presses: 1')

  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: edit')

  // Arrows move inside the toolbar (the same table: "Tab or Arrows").
  // Focus is on Edit; Right reaches Save, the next action.
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: fav')
})
