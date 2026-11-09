/**
 * Time picker backfill (R17): the landscape/horizontal layout and the
 * dialog's constrained-viewport fallback (#2), the dial display fields'
 * inline text entry (#3), the visible Cancel action (#4), and the native
 * modal layer (#5). Fixture: ./tests/fixtures/time-picker.tsx.
 *
 * Every assertion is semantic — ids/roles/values/captions and dismissal
 * paths. Colours, typography, geometry rows and motion are the token core's
 * contract (tests/foundation/*, tools/catalog-visual.mts).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('layout: a landscape window renders the horizontal form; a portrait one the vertical; an explicit layout wins', async () => {
  const landscape = await open('./tests/fixtures/time-picker.tsx', {
    clock: {},
    width: 900,
    height: 420,
  })
  // The dial's `auto` layout follows the window: display column beside the
  // face (guidelines.md §Landscape orientation), both still present.
  expect(landscape.shows('id:tp-layout-horizontal')).toBe(true)
  expect(landscape.shows('id:tp-layout-vertical')).toBe(false)
  expect(landscape.shows('id:tp-hour-field')).toBe(true)
  expect(landscape.shows('id:tp-dial-hour-7')).toBe(true)
  // The 12h period selector uses the published horizontal rows (216×38)
  // under the fields, its two radio halves intact.
  expect(landscape.shows('id:tp12-ampm-horizontal')).toBe(true)
  expect(landscape.count('id:tp12-ampm-horizontal >> role:radio[AM]')).toBe(1)
  // An explicit layout overrides the window rule.
  expect(landscape.shows('id:tpf-layout-vertical')).toBe(true)
  expect(landscape.shows('id:tpf-layout-horizontal')).toBe(false)

  const portrait = await open('./tests/fixtures/time-picker.tsx', { clock: {} })
  expect(portrait.shows('id:tp-layout-vertical')).toBe(true)
  expect(portrait.shows('id:tp-layout-horizontal')).toBe(false)
  // The vertical 12h period selector is the column beside the fields.
  expect(portrait.shows('id:tp12-ampm')).toBe(true)
  expect(portrait.shows('id:tp12-ampm-horizontal')).toBe(false)
})

test('dialog: a constrained viewport falls back to the input picker instead of clipping the dial', async () => {
  // The default window fits the dial chrome: the dial mode renders the face.
  const tall = await open('./tests/fixtures/time-picker.tsx', { clock: {} })
  await tall.press('id:tpdialog-open')
  await tall.waitFor('id:tpdialog')
  await tall.waitFor('id:tpdialog-clock-dial-hour-10')
  expect(tall.shows('id:tpdialog-input-hour')).toBe(false)

  // A 500pt-tall window cannot fit the 256dp face + the card chrome: the
  // dialog falls back to the input picker (guidelines.md §Adaptive design /
  // §Density: "use an input picker"), never a clipped/scrolling dial.
  const short = await open('./tests/fixtures/time-picker.tsx', {
    clock: {},
    width: 390,
    height: 500,
  })
  await short.press('id:tpdialog-open')
  await short.waitFor('id:tpdialog')
  await short.waitFor('id:tpdialog-input-hour')
  expect(short.shows('id:tpdialog-clock-dial-hour-10')).toBe(false)
  expect(short.shows('id:tpdialog-clock-dial')).toBe(false)
  // The fallback keeps the input path's validity gating and both actions.
  expect(short.shows('id:tpdialog-cancel')).toBe(true)
  expect(short.shows('id:tpdialog-confirm')).toBe(true)
})

test('dial fields: typed digits move the value and the dial live; blur normalizes; invalid buffers revert', async () => {
  const app = await open('./tests/fixtures/time-picker.tsx', { clock: {} })
  expect(app.texts()).toContain('Value: 09:30 · Phase: hour')
  // A legal hour follows live, with no mask while typing (the raw "7")…
  await app.clear('id:tp-hour-field')
  await app.type('id:tp-hour-field', '7')
  await app.waitFor('text:Value: 07:30 · Phase: hour')
  expect(app.value('id:tp-hour-field')).toBe('7')
  // …and the dial's live selection label follows the typed value.
  expect(app.count('id:tp >> role:group[Time — hour 7 of 24]')).toBe(1)
  // Return commits and normalizes (zero-padded display form); it also walks
  // the focus hour → minute (the TimeInput's return chain).
  await app.keyboard.press('enter')
  expect(app.value('id:tp-hour-field')).toBe('07')

  // The minute field: typing selects its phase and moves the dial too.
  await app.clear('id:tp-minute-field')
  await app.type('id:tp-minute-field', '5')
  await app.waitFor('text:Value: 07:05 · Phase: minute')
  expect(app.count('id:tp >> role:group[Time — minute 5 of 60]')).toBe(1)
  // (The minute buffer stays "5" until its commit; Enter below normalizes.)

  // An out-of-range buffer never reaches the value: "6" is legal and moves
  // the minute, "60" is not and is reverted on commit to the last legal
  // value (androidx's TimeInputTransformation revert-all rule).
  await app.clear('id:tp-minute-field')
  await app.type('id:tp-minute-field', '60')
  expect(app.value('id:tp-minute-field')).toBe('60')
  await app.waitFor('text:Value: 07:06 · Phase: minute')
  await app.keyboard.press('enter')
  expect(app.value('id:tp-minute-field')).toBe('06')
  expect(app.texts()).toContain('Value: 07:06 · Phase: minute')
})

test('Cancel: visible by default and dismisses without committing; cancel={false} hides it; confirm commits', async () => {
  const app = await open('./tests/fixtures/time-picker.tsx', { clock: {} })
  await app.press('id:tpdialog-open')
  await app.waitFor('id:tpdialog')
  // The hub's Cancel text button sits in the action row with OK.
  expect(app.count('id:tpdialog >> role:button[Cancel]')).toBe(1)
  expect(app.count('id:tpdialog >> role:button[OK]')).toBe(1)
  // A cancel exits through the family path; the draft never commits.
  await app.press('id:tpdialog-cancel')
  await app.waitFor('id:tpdialog', { state: 'gone' })
  expect(app.texts()).toContain('Committed: none')
  // Confirm still commits the draft.
  await app.press('id:tpdialog-open')
  await app.waitFor('id:tpdialog')
  await app.press('id:tpdialog-clock-dial-hour-10')
  await app.waitFor('text:10:00 · 10:00 AM')
  await app.press('id:tpdialog-confirm')
  await app.waitFor('id:tpdialog', { state: 'gone' })
  expect(app.texts()).toContain('Committed: 10:00')
  // `cancel={false}` renders no Cancel action at all.
  await app.press('id:tpnc-open')
  await app.waitFor('id:tpnc')
  expect(app.shows('id:tpnc-cancel')).toBe(false)
  expect(app.count('id:tpnc >> role:button[Cancel]')).toBe(0)
})

test('modal: the background is covered; Escape, back and the scrim dismiss through the family path', async () => {
  const app = await open('./tests/fixtures/time-picker.tsx', { clock: {} })
  await app.press('id:tpdialog-open')
  await app.waitFor('id:tpdialog')
  // The native layer covers the page: a press on a background control is
  // refused while the modal is up (the R13 lesson — here the page's first
  // dial field, behind the modal, is the covered target), and the card's
  // controls stay in the tree.
  await expect(() => app.press('id:tp-hour-field')).rejects.toThrow()
  expect(app.shows('id:tpdialog')).toBe(true)
  expect(app.count('role:group[Select time]')).toBe(1)
  expect(app.count('id:tpdialog >> role:button[OK]')).toBe(1)
  // Escape goes through the family's ONE always-on binding (a focused form
  // field swallows the native keydown).
  await app.keyboard.press('escape')
  await app.waitFor('id:tpdialog', { state: 'gone' })
  // Back is the native layer's attempt.
  await app.press('id:tpdialog-open')
  await app.waitFor('id:tpdialog')
  await app.back()
  await app.waitFor('id:tpdialog', { state: 'gone' })
  // The scrim reports the backdrop attempt through the same channel (the
  // probe opens the dialog with the test-only card offset so the headless
  // press point is the scrim, not the centred card).
  await app.press('id:tpdialog-scrim-open')
  await app.waitFor('id:tpdialog')
  await app.press('id:tpdialog-scrim')
  await app.waitFor('id:tpdialog', { state: 'gone' })
})
