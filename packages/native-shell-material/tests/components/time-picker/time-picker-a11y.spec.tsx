/**
 * Time picker — the accessibility-tree CONTRACT: the dial's named face group
 * over its per-number buttons, the named AM/PM group over the radio halves,
 * the hub's Hour/Minute input names, the mode toggle's target label, and the
 * dialog's named group over a hidden backdrop. The existing dial spec's a11y
 * test keeps the number labels and the disabled gate; this file adds the
 * containers (a label on a non-container would collapse its children on iOS)
 * and the keyboard walk the hub's table names.
 *
 * Fixture: packages/native-shell-material/tests/fixtures/time-picker.tsx.
 * Every assertion is semantics: roles, names, values, the Tab/Enter walk. No
 * colour, type, geometry or token row is read here.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('a11y: the dial face is a named group; its number buttons and the AM/PM radios stay exposed', async () => {
  const app = await open('./tests/fixtures/time-picker.tsx', { clock: {} })
  // The face's live-selection label names a role="group" (one of nsh's
  // container roles): a bare labelled wrapper would be ONE iOS element and
  // hide the number buttons inside it.
  expect(app.count('id:tp >> role:group[Time — hour 9 of 24]')).toBe(1)
  expect(app.count('id:tp >> role:button[Hour 7 of 24]')).toBe(1)
  expect(app.count('id:tp >> role:button[Hour 19 of 24]')).toBe(1)
  // The 12h face and the controlled minute phase each name their own group.
  expect(app.count('role:group[Time — hour 9 of 12]')).toBe(1)
  expect(app.count('role:group[Time — minute 0 of 60]')).toBe(1)
  // Each 12h pair is a named group (accessibility.md's "AM or PM") with two
  // radio halves; the dial and the input are both 12h here.
  expect(app.count('role:group[AM or PM]')).toBe(2)
  expect(app.count('role:radio[AM]')).toBe(2)
  expect(app.count('role:radio[PM]')).toBe(2)
})

test('a11y: the input fields carry the hub names Hour/Minute; the steppers read one minute', async () => {
  const app = await open('./tests/fixtures/time-picker.tsx', { clock: {} })
  // accessibility.md input selector: "Hour input (input picker) | Hour |
  // Text input", "Minutes input | Minute". A caller accessibilityLabel is the
  // optional prefix; the visible headline does not rename them.
  expect(app.count('label:Hour')).toBe(1)
  expect(app.count('label:Minute')).toBe(1)
  expect(app.value('id:tpvinput-hour')).toBe('7')
  expect(app.value('id:tpvinput-minute')).toBe('15')
  // The legacy steppers are outside the M3 table; their spoken step is still
  // grammatical at one (the old string said "1 minutes").
  expect(app.count('label:Decrease Time by 1 minute')).toBe(1)
  expect(app.count('label:Increase Time by 1 minute')).toBe(1)
  expect(app.count('label:Decrease Time by 1 minutes')).toBe(0)
})

test('a11y: the mode toggle names its target; the dialog is a named group over a hidden backdrop', async () => {
  const app = await open('./tests/fixtures/time-picker.tsx', { clock: {} })
  // accessibility.md: "Keyboard button | Toggle input picker | Button";
  // "Clock button | Toggle dial picker | Button".
  expect(app.count('label:Toggle input picker')).toBe(1)
  await app.press('id:tps-toggle')
  await app.waitFor('label:Toggle dial picker')
  expect(app.count('label:Toggle dial picker')).toBe(1)

  await app.press('id:tpdialog-open')
  await app.waitFor('id:tpdialog')
  // The card is the named group (the audited dialog pattern); the scrim is a
  // backdrop with no role/name of its own, so the card's controls stay in
  // the tree. The old scrim's role="alert" is gone.
  expect(app.count('role:group[Select time]')).toBe(1)
  expect(app.count('label:Select time')).toBe(1)
  expect(app.count('role:alert')).toBe(0)
  expect(app.count('role:button[OK]')).toBe(1)
  expect(app.count('id:tpdialog >> role:button[Hour 10 of 24]')).toBe(1)
})

test('keyboard: Tab walks hour -> minute -> the dial numbers and Enter activates', async () => {
  // accessibility.md §Keyboard navigation: "Tab | Focus lands on
  // (non-disabled) time slot", "Space or Enter | Activates the (non-disabled)
  // time slot". The fixture's first focusable is the first dial's hour
  // display field; its Enter keeps the hour phase, the minute field's Enter
  // selects the minute phase, and the next Tab lands on the first minute
  // number (00).
  const app = await open('./tests/fixtures/time-picker.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  expect(app.texts()).toContain('Value: 09:30 · Phase: hour')

  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Value: 09:30 · Phase: minute')

  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Value: 09:00 · Phase: minute')
})
