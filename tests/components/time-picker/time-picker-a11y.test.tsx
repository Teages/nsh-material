/**
 * Time picker — the keyboard walk the hub's table names: Tab from the hour
 * field to the minute field to the dial's numbers, with Enter activating one.
 * Its first Tab stop is the fixture's own first row, which the playground's
 * bar buttons would take first.
 *
 * Fixture: tests/fixtures/time-picker.tsx.
 * The role/name contract of the surfaces (the dial face's phase group, the
 * AM/PM pair, the input fields' hub names, the dialog's named card) is
 * `./time-picker-playground.test.tsx`'s. Every assertion here is semantics;
 * no colour, type, geometry or token row is read.
 */

import { expect, open, test } from 'nsh/test'

test('keyboard: Tab walks the hour and minute toggles to the dial numbers, and Enter activates each', async () => {
  // accessibility.md §Keyboard navigation: "Tab | Focus lands on (non-disabled) time slot";
  // "Space or Enter | Activates the (non-disabled) time slot". §Labeling elements: "On dial
  // time pickers, the fields are toggles, not directly editable text fields" — so the first
  // Tab reaches the hour toggle and moves nothing, and the next one the minute toggle, whose
  // FOCUS alone leaves the phase on the hour too.
  const app = await open('../../fixtures/time-picker.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  expect(app.texts()).toContain('Value: 09:30 · Phase: hour')
  await app.keyboard.press('tab')
  expect(app.texts()).toContain('Value: 09:30 · Phase: hour')
  // §Dial navigation: "Enter on the hour or minute field will allow selection of specific
  // numbers. Once focus moves to the dial, it begins on minute 0 or hour 12."
  await app.keyboard.press('enter')
  await app.waitFor('text:Value: 09:30 · Phase: minute')
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Value: 09:00 · Phase: minute')
})
