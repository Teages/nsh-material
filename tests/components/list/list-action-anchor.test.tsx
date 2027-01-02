/**
 * List — a `ListItemAction` as a trigger: its `ref` hands the caller the action's own node (the
 * anchor a `<Menu>` hangs from) and its `expanded` reports whether the surface is open, on
 * tests/fixtures/list-action-anchor.tsx.
 *
 * What is asserted is what the two props add: the panel hangs from the action — on every open,
 * following the node the action hands over — while the action stays the flat keyboard run's stop
 * (the roving binding and the caller's anchor share the one node), and `accessibilityState.expanded`
 * tracks the open state for assistive technology.
 *
 * EVIDENCE BOUNDARY: the panel's frame is read through `app.layout` relative to the action's, the
 * technique of ../bottom-sheet/bottom-sheet-layout.test.tsx; the menu's own paint stays with
 * `tools/screenshots/`. The flat run itself (`./list-multi-action-keyboard.test.tsx`) is not repeated
 * beyond the one stop this fixture is about.
 */

import type { App, ViewLayout } from 'nsh/test'
import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/list-action-anchor.tsx'

/** A view's frame; a missing one fails the test naming the id. */
function frame(app: App, id: string): ViewLayout {
  const layout = app.layout(`id:${id}`)
  if (layout === null)
    throw new Error(`no view on screen matches id:${id}`)
  return layout
}

/** Whether the panel hangs from the action: below it, and across its width. */
function hangsFrom(panel: ViewLayout, action: ViewLayout): boolean {
  return panel.y >= action.y + action.height
    && panel.x <= action.x + action.width
    && panel.x + panel.width >= action.x
}

test('ref and expanded: the action\'s node anchors the Menu on every open, and expanded follows the open state', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  const expanded = () => app.accessibility('id:aa-more')?.expanded
  expect(expanded()).toBe(false)
  // The press opens the menu the action anchors: the panel hangs from the action itself, not
  // from the page or the list…
  await app.press('id:aa-more')
  await app.waitFor('id:aa-menu')
  expect(expanded()).toBe(true)
  expect(hangsFrom(frame(app, 'aa-menu'), frame(app, 'aa-more'))).toBe(true)
  // …Escape closes it, and the state returns.
  await app.keyboard.press('escape')
  await app.waitFor('id:aa-menu', { state: 'gone' })
  await app.waitFor('id:aa-more')
  expect(expanded()).toBe(false)
  // A dismissal through the caller closes it the same way…
  await app.press('id:aa-more')
  await app.waitFor('id:aa-menu')
  expect(expanded()).toBe(true)
  await app.press('id:dx-after')
  await app.waitFor('id:aa-menu', { state: 'gone' })
  await app.waitFor('id:aa-more')
  expect(expanded()).toBe(false)
  // …and opened again, the panel still hangs from the action.
  await app.press('id:aa-more')
  await app.waitFor('id:aa-menu')
  expect(hangsFrom(frame(app, 'aa-menu'), frame(app, 'aa-more'))).toBe(true)
  expect(app.texts()).toContain('picked:none chosen:after')
})

test('keyboard: the anchored action is still the flat run\'s stop — Tab, Right and Space open the menu it anchors', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  // One Tab reaches the row's primary; Right, the action that anchors the menu.
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:picked:primary chosen:none')
  await app.keyboard.press('right')
  await app.keyboard.press('space')
  await app.waitFor('id:aa-menu')
  expect(app.accessibility('id:aa-more')?.expanded).toBe(true)
  expect(hangsFrom(frame(app, 'aa-menu'), frame(app, 'aa-more'))).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:aa-menu', { state: 'gone' })
  await app.waitFor('id:aa-more')
  expect(app.accessibility('id:aa-more')?.expanded).toBe(false)
})
