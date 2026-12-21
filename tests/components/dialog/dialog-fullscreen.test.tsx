/**
 * The full-screen surface: the 56dp header's chrome (start close icon, the
 * divider under the header, the end-side text action), the content form taking
 * input, the header action committing — and the two dismissal paths the
 * surface has (close icon and Escape; there is no scrim to tap).
 *
 * The declared side — the container shape/elevation, the header height and its
 * on-scroll row, the title-large headline, the action label rows — IS the spec
 * in `src/components/dialog/tokens.ts`; resolution belongs to the token core
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`),
 * the row addresses to `tests/foundation/token-naming.test.tsx`, and painted
 * pixels to `tools/screenshots/`. The fixture-level interaction suite
 * (dialog-interactions.test.tsx) owns the same paths against its own event log.
 */

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/dialog.tsx'

test('full-screen: header chrome and the save action commits through the header action', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  // The header's chrome: start close icon (the only navigation), the
  // start-aligned title, the divider under the header, the end-side text
  // action.
  expect(app.shows('id:fx-header')).toBe(true)
  expect(app.shows('label:Close')).toBe(true)
  expect(app.shows('id:fx-divider')).toBe(true)
  expect(app.texts()).toContain('Edit profile')
  // Content: the form field takes input; Save (the header action) commits
  // and closes.
  await app.type('id:fx-field', 'Ada')
  await app.press('id:fx-confirm')
  await app.waitFor('text:Saved: Ada')
  await app.waitFor('id:fx', { state: 'gone' })
})

test('full-screen: the close icon and Escape both dismiss (no scrim to tap)', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // Close icon path.
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  await app.press('id:fx-close')
  await app.waitFor('id:fx', { state: 'gone' })
  // Escape path (when:"always" — the content form field holds the focus;
  // Escape-while-editing is exactly when the dialog must close). Escape
  // never commits: the committed caption stays untouched.
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  await app.type('id:fx-field', 'Bo')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx', { state: 'gone' })
  expect(app.texts()).toContain('Saved: none')
})

test('the open pass focuses the close button with no tooltip up: Enter dismisses through it, and the first Escape reaches the dialog', async () => {
  // The initial focus is the library's act, not a Tab: the tooltip a keyboard focus reveals stays
  // down, so no pill holds the newest Escape binding (issues/dialogs.md #1: the first Escape used
  // to only dismiss the pill).
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  await app.clock!.runFor(300)
  expect(app.shows('id:fx-close-tooltip-tooltip')).toBe(false)
  // The focus IS on the close button: Enter activates it.
  await app.keyboard.press('enter')
  await app.waitFor('id:fx', { state: 'gone' })
  expect(app.texts()).toContain('full-open|full-dismiss')
  // And the first Escape is the dialog's own.
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx', { state: 'gone' })
  expect(app.texts()).toContain('full-open|full-dismiss|full-open|full-dismiss')
})

test('the keyboard opener can reopen the full-screen dialog after Escape', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  for (let i = 0; i < 3; i++)
    await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('id:fx')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx', { state: 'gone' })
  await app.keyboard.press('enter')
  await app.waitFor('id:fx')
})
