/**
 * DockedToolbar — the keyboard table (toolbars/accessibility.md:66 "Tab or
 * Arrows | Navigate between interactive elements"): the actions are ONE Tab
 * stop (foundation/roving-focus), the arrows walk them, disabled actions are
 * skipped, the run does not wrap (the page says nothing about wrapping) and
 * the overflow trigger is the run's last item.
 *
 * The dedicated fixture holds one bar and nothing else pressable, so the first
 * Tab reaches the run's stop; every assertion is behavioural (a focused
 * action's Enter reports through the toolbar's own onChange/onItemPress).
 */

import { expect, open, test } from 'nsh/test'

async function openKeyboardFixture(width = 390, platform: 'macos' | 'web' = 'macos') {
  return open('../../fixtures/docked-toolbar-keyboard.tsx', {
    clock: {},
    platform,
    width,
  })
}

test('keyboard: one Tab stop, arrows walk the actions, a disabled action and the divider are skipped', async () => {
  const app = await openKeyboardFixture()
  // Tab reaches the run's single stop (the first enabled action).
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: one · presses 1')
  // Right moves across the DIVIDER to the next action; Enter activates the one
  // the focus is on (the divider is decoration, so it is not a roving item and
  // cannot be pressed).
  await expect(() => app.press('id:dtk-gap')).rejects.toThrow()
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: two · presses 2')
  // 'three' is disabled: one more Right skips it straight to the last visible
  // action — the disabled cell never receives the focus.
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: four · presses 3')
  // And walking back skips the disabled action again (two, not three).
  await app.keyboard.press('left')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: two · presses 4')
})

test('keyboard: an emphasized action is a roving item too — mixed runs stay one Tab stop', async () => {
  const app = await openKeyboardFixture()
  // Tab reaches the run's single stop (the first action)…
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: one · presses 1')
  // …the arrows cross the divider to the EMPHASIZED action (the button
  // family's IconButton) and Enter reports through the toolbar's own press
  // channel — no extra stop was inserted by the emphasis…
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: two · presses 2')
  // …and the walk continues to the next standard cell after it.
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: four · presses 3')
  // A Tab leaves the run (the bar is the fixture's only pressable subtree):
  // the native host returns to the run's single stop ('four'), while web's Tab
  // leaves the document first and the next one comes back in at the reseated
  // first stop ('one'). Either way Enter must not report 'two': an emphasized
  // action with a Tab stop of its own would be the next stop in document
  // order, so it is the one the walk would land on.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitUntil(() => app.texts().some(text => text.includes('presses 4')))
  expect(app.texts()).not.toContain('Selected: two · presses 4')
})

test('keyboard: no wrap at the ends; Home/End reach the first/last enabled action', async () => {
  const app = await openKeyboardFixture()
  await app.keyboard.press('tab')
  // Left at the first action clamps (no wrap after the run's start)…
  await app.keyboard.press('left')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: one · presses 1')
  // End = the run's last enabled action…
  await app.keyboard.press('end')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: four · presses 2')
  // …and Right at the end clamps too (the page says nothing about wrapping).
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: four · presses 3')
  await app.keyboard.press('home')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: one · presses 4')
})

test('keyboard: a narrow bar overflows, and the trigger is the run\'s last roving item', async () => {
  // One visible action at this width, then the trigger: Right reaches the
  // trigger, Enter opens its menu, and its rows keep the hidden actions.
  const app = await openKeyboardFixture(220)
  await app.keyboard.press('tab')
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('id:dtk-overflow-menu')
  expect(app.texts()).toContain('Selected: — · presses 0')
  await app.press('id:dtk-overflow-menu-four')
  await app.waitFor('text:Selected: four · presses 1')
})

test('keyboard: on web, the arrows hand the DOM focus to the item they land on', async () => {
  const app = await openKeyboardFixture(390, 'web')
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: one · presses 1')
  // A view's `focusable` lands one commit after the stop moved (nsh-web), so a
  // bare focus() is a no-op and the host drops the focus onto the body: Enter
  // would then activate nothing and the selection would stay 'one'.
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: two · presses 2')
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: four · presses 3')
  // Left hands the focus back the same way.
  await app.keyboard.press('left')
  await app.keyboard.press('enter')
  await app.waitFor('text:Selected: two · presses 4')
})

test('keyboard: on web, the overflow trigger keeps the focus the arrows hand it', async () => {
  const app = await openKeyboardFixture(220, 'web')
  await app.keyboard.press('tab')
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('id:dtk-overflow-menu')
  expect(app.texts()).toContain('Selected: — · presses 0')
})
