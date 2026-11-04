/**
 * Cross-family integration: the Escape-closes-only-the-top-overlay rule — two
 * stacked dialogs, one binding each — through the shared library fixture
 * (moved from the former monolithic library.spec.tsx). The snackbar host's
 * queue lives in library-snackbar.spec.tsx; library-keyboard.spec.tsx owns the
 * tabs arrow walk.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

// The Escape-closes-only-the-topmost rule, on the shared library fixture.
// The app opens on the manual clock (`clock: {}`), as every suite does:
// dialog and sheet transitions finish as their frames render instead of at
// real time, so each step costs the driver's quiet window rather than an
// animation's duration.

test('escape closes only the topmost of two stacked dialogs', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  await app.press('id:fx-nested-open')
  await app.waitFor('id:fx-nested-outer')
  // The outer dialog's confirm opens a second dialog WITHOUT closing the
  // first — two "escape" keymap bindings now exist. The inner mounted
  // later, so ITS binding is the newest, and nsh runs only that one per
  // press (Keymap docs: "the newest that may fire runs").
  await app.press('id:fx-nested-outer-confirm')
  await app.waitFor('id:fx-nested-inner')
  expect(app.shows('id:fx-nested-outer')).toBe(true)
  // First Escape: only the inner dialog closes (Dismissed counts
  // outer/inner onDismiss calls, in that order).
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-nested-inner', { state: 'gone' })
  expect(app.shows('id:fx-nested-outer')).toBe(true)
  await app.waitFor('text:Nested: outer open · inner closed · Dismissed: 0/1')
  // Second Escape: the outer's (now only) binding closes it.
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-nested-outer', { state: 'gone' })
  await app.waitFor('text:Nested: outer closed · inner closed · Dismissed: 1/1')
})
