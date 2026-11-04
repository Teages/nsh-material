/**
 * The full-screen surface through the CATALOG APP: opening it from the dialogs
 * page, the 56dp header's chrome (start close icon, the divider under the
 * header, the end-side text action), the content form taking input, the header
 * action committing — and the two dismissal paths the surface has (close icon
 * and Escape; there is no scrim to tap).
 *
 * The declared side — the container shape/elevation, the header height and its
 * on-scroll row, the title-large headline, the action label rows — IS the spec
 * in `src/components/dialog/tokens.ts`; resolution belongs to the token core
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`),
 * the row addresses to `tests/foundation/token-naming.test.tsx`, and painted
 * pixels to `tools/catalog-visual.mts`. The fixture-level interaction suite
 * (dialog-interactions.test.tsx) owns the same paths against its own event log.
 */

import { expect, open, test } from 'nsh/test'

test('full-screen: header chrome and the save action commits through the header action', async () => {
  const app = await open('../../../../../playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-dialogs')
  await app.waitFor('id:detail-page')
  await app.press('id:demo-dialog-fullscreen-open')
  await app.waitFor('id:demo-dialog-fullscreen')
  // The header's chrome: start close icon (the only navigation), the
  // start-aligned title, the divider under the header, the end-side text
  // action.
  expect(app.shows('id:demo-dialog-fullscreen-header')).toBe(true)
  expect(app.shows('label:Close')).toBe(true)
  expect(app.shows('id:demo-dialog-fullscreen-divider')).toBe(true)
  expect(app.texts()).toContain('Edit profile')
  // Content: the form field takes input; Save (the header action) commits
  // and closes.
  await app.type('id:demo-dialog-fullscreen-field', 'Ada')
  await app.press('id:demo-dialog-fullscreen-confirm')
  await app.waitFor('text:Saved “Ada”')
  await app.waitFor('id:demo-dialog-fullscreen', { state: 'gone' })
})

test('full-screen: the close icon and Escape both dismiss (no scrim to tap)', async () => {
  const app = await open('../../../../../playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-dialogs')
  await app.waitFor('id:detail-page')
  // Close icon path.
  await app.press('id:demo-dialog-fullscreen-open')
  await app.waitFor('id:demo-dialog-fullscreen')
  await app.press('id:demo-dialog-fullscreen-close')
  await app.waitFor('id:demo-dialog-fullscreen', { state: 'gone' })
  // Escape path (when:"always" — the content form field holds the focus;
  // Escape-while-editing is exactly when the dialog must close). Escape
  // never commits: the result text stays untouched.
  await app.press('id:demo-dialog-fullscreen-open')
  await app.waitFor('id:demo-dialog-fullscreen')
  await app.type('id:demo-dialog-fullscreen-field', 'Bo')
  await app.keyboard.press('escape')
  await app.waitFor('id:demo-dialog-fullscreen', { state: 'gone' })
  expect(app.texts()).toContain('No profile saved')
})
