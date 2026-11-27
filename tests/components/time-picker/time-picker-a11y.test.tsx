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

test('keyboard: Tab walks hour -> minute -> the dial numbers and Enter activates', async () => {
  // accessibility.md §Keyboard navigation: "Tab | Focus lands on
  // (non-disabled) time slot", "Space or Enter | Activates the (non-disabled)
  // time slot". The display fields are REAL text fields (the inline-entry
  // rule): focusing one selects its phase (the hub's two-way typing rule),
  // the next Tab reaches the other, and the Tab after that lands on the
  // first minute number (00) — Enter activates it.
  const app = await open('../../fixtures/time-picker.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  expect(app.texts()).toContain('Value: 09:30 · Phase: hour')

  await app.keyboard.press('tab')
  await app.waitFor('text:Value: 09:30 · Phase: minute')

  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Value: 09:00 · Phase: minute')
})
