/**
 * TimePicker's INPUT surface: the field-pair buffers, the 12h/24h face swap
 * and the dialog's dismissal rules.
 *
 * COLORS and typescales are not read here: the separator, the AM/PM
 * segments, the draft line and the error hint are DECLARED in the family's
 * `tokens.ts` (+ the dialog set), resolution is the token core's contract
 * (`tests/foundation/component-tokens.spec.tsx`, `material-theme.spec.tsx`),
 * the row ADDRESSES are guarded by `tests/foundation/token-naming.spec.tsx`,
 * and painted pixels stay with `tools/catalog-visual.mts`.
 *
 * What is left is what a declaration cannot answer: the buffer re-seed on a
 * 12h/24h flip, the stepper wrap across midnight, and the dialog surface's
 * press swallowing + scrim dismissal (nothing commits on a dismissal).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('12h face: a flip with a value re-seeds the buffers; the segments report through the draft', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  await app.press('id:fx-timedialog-seed')
  await app.press('id:fx-timedialog-open')
  await app.waitFor('id:fx-timedialog')
  await app.waitFor('text:09:05 · 9:05 AM')
  // Flip to the 12h clock while open: the buffers re-seed into the face
  // form ("9", not "09") with the value's own half-day.
  await app.press('id:fx-timedialog-variant')
  expect(app.value('id:fx-timedialog-input-hour')).toBe('9')
  expect(app.value('id:fx-timedialog-input-minute')).toBe('05')
  // Positive control (checkbox false-pass precedent): the PM segment
  // reports through the commit path — the draft moves to 21:05.
  await app.press('id:fx-timedialog-input-ampm-PM')
  await app.waitFor('text:21:05 · 9:05 PM')
  // Flipping back re-seeds the 24h buffers from the same draft.
  await app.press('id:fx-timedialog-variant')
  expect(app.value('id:fx-timedialog-input-hour')).toBe('21')
  expect(app.value('id:fx-timedialog-input-minute')).toBe('05')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-timedialog', { state: 'gone' })
})

test('steppers wrap across midnight: 00:01 → 00:00 → 23:59', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  // Seed one minute past midnight, then step back over the boundary.
  await app.press('id:fx-timeinput-step-up')
  await app.waitFor('text:Time: 00:01 · Valid: yes · Step: default')
  await app.press('id:fx-timeinput-step-down')
  await app.waitFor('text:Time: 00:00 · Valid: yes · Step: default')
  await app.press('id:fx-timeinput-step-down')
  await app.waitFor('text:Time: 23:59 · Valid: yes · Step: default')
  // The visible buffers followed the wrap, zero-padded on the 24h clock.
  expect(app.value('id:fx-timeinput-hour')).toBe('23')
  expect(app.value('id:fx-timeinput-minute')).toBe('59')
})

test('dialog surface: the card swallows presses; the scrim tap dismisses without committing', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  await app.press('id:fx-timedialog-open')
  await app.waitFor('id:fx-timedialog')
  // The card is a non-interactive container that swallows presses so they
  // never reach the scrim (the dialog.json ruling): the dialog stays open.
  await app.press('id:fx-timedialog')
  expect(app.shows('id:fx-timedialog')).toBe(true)
  expect(app.texts()).toContain('Time committed: none')
  // The scrim walks onDismiss (keyboard dismissed first) — nothing is
  // committed by a dismissal.
  await app.press('id:fx-timedialog-scrim')
  await app.waitFor('id:fx-timedialog', { state: 'gone' })
  expect(app.texts()).toContain('Time committed: none')
})
