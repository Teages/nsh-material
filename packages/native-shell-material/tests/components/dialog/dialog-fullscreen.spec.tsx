/**
 * The full-screen surface: the 56dp header's chrome (start close icon, the
 * divider under the header, the end-side text action), the content form taking
 * input, the header action committing — and the two dismissal paths the
 * surface has (close icon and Escape; there is no scrim to tap).
 *
 * The declared side — the container shape/elevation, the header height and its
 * on-scroll row, the title-large headline, the action label rows — IS the spec
 * in `src/components/dialog/tokens.ts`; resolution belongs to the token core
 * (`tests/foundation/component-tokens.spec.tsx`, `material-theme.spec.tsx`),
 * the row addresses to `tests/foundation/token-naming.spec.tsx`, and painted
 * pixels to `tools/catalog-visual.mts`. The fixture-level interaction suite
 * (dialog-interactions.spec.tsx) owns the same paths against its own event log.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

const FIXTURE = './packages/native-shell-material/tests/fixtures/dialog.tsx'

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
