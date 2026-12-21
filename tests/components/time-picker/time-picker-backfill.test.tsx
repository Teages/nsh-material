/**
 * Time picker — the modal layer over the app root: the background is covered,
 * and Escape, back and the scrim each dismiss through the family path. The
 * scrim press needs the fixture's test-only card offset (a headless press
 * targets the middle of the window, which the centred card covers), and the
 * page it covers is the fixture's — so this stays off the playground.
 *
 * Fixture: tests/fixtures/time-picker.tsx.
 * The rest of the dialog's contract (the named card, the confirm/cancel
 * actions, the constrained-viewport fallback) is
 * `./time-picker-playground.test.tsx`'s.
 *
 * Every assertion is semantic — ids/roles and dismissal paths. Colours,
 * typography, geometry rows and motion are the token core's contract
 * (tests/foundation/*; pixels: `tools/screenshots/`).
 */

import { expect, open, test } from 'nsh/test'

test('modal: the background is covered; Escape, back and the scrim dismiss through the family path', async () => {
  const app = await open('../../fixtures/time-picker.tsx', { clock: {} })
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
