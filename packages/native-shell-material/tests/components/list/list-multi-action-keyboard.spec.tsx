/**
 * List — the FLAT keyboard run over a multi-action row
 * (lists/accessibility.md §Multi-action lists "Tab to the list item, which
 * focuses the first element"; "Move between between all focusable elements in
 * the list using the Up, Down, Left, and Right arrow keys"; "Activate a focused
 * element using Space or Enter").
 *
 * What is pinned: ONE Tab stop enters the list at its first element (the row's
 * primary action), the four arrows walk every focusable element in mount order
 * (primary → Archive → Delete), a disabled action is skipped, and the walk
 * wraps at both ends. nsh activates a focused pressable with Space/Enter
 * natively — the component binds no keymap, so a press cannot fire twice.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

async function openKeyboardFixture() {
  return open('./tests/fixtures/list-multi-action.tsx', {
    clock: {},
    platform: 'macos',
  })
}

test('multi-action keyboard: one Tab stop, the arrows walk primary → actions, a disabled action is skipped, the run wraps', async () => {
  const app = await openKeyboardFixture()
  // Tab reaches the list's ONE stop: the row's PRIMARY action (the first
  // element of the flat run).
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: primary')
  // Right = the next ELEMENT of the same row (Archive), not the next row.
  await app.keyboard.press('right')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: archive')
  // Down = the next element too (the hub's table: Down and right both go
  // forward); Delete is the third.
  await app.keyboard.press('down')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: delete')
  // Right from the last focusable element (Share is disabled, so it is not in
  // the run) wraps to the list's first element — the primary action again.
  await app.keyboard.press('right')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: primary')
  // Left from the first element wraps BACKWARD to the last focusable one.
  await app.keyboard.press('left')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: delete')
  // Up mirrors Left (the hub's backward keys).
  await app.keyboard.press('up')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: archive')
})

test('multi-action keyboard: the disabled action never reports and is never the stop', async () => {
  const app = await openKeyboardFixture()
  await app.keyboard.press('tab')
  // Walk the whole run forward twice (wrapping) and press each element: the
  // disabled Share action never reports (its counter stays on the actions that
  // ARE focusable).
  await app.keyboard.press('space')
  await app.waitFor('text:picked: primary')
  await app.keyboard.press('right')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: archive')
  await app.keyboard.press('right')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: delete')
  // The next Right must land on the primary (Share skipped), never on Share.
  await app.keyboard.press('right')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: primary')
  expect(app.texts()).toContain('picked: primary')
  // The disabled action's press path is refused by its own control too.
  await expect(() => app.press('id:fk-row-action-2')).rejects.toThrow()
})

test('multi-action keyboard: an ACTIONS-ONLY row joins the flat run (no primary press)', async () => {
  const app = await openKeyboardFixture()
  // The first list's run is one Tab stop; the SECOND Tab leaves it and lands
  // on the second list's single stop — the actions-only row's FIRST action.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:picked2: open')
  // The arrows keep walking that row's actions: Right reaches its second one.
  await app.keyboard.press('right')
  await app.keyboard.press('space')
  await app.waitFor('text:picked2: delete')
  // The first list's run was never touched by those presses.
  expect(app.texts()).toContain('picked: none')
})
