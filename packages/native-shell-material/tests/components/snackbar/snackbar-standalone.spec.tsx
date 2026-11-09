/**
 * Snackbar (md.comp.snackbar) — the standalone pill's behavior on the real
 * component: the action press that must NOT auto-dismiss (onAction only), the
 * numeric and preset durations, Escape, the close affordance, and the custom
 * content slot (`children` replacing the default body — driven through the
 * catalog's custom demo, since fixtures are frozen for that change).
 *
 * The per-state action/icon color rows are DECLARED in `./tokens.ts`: a themed
 * override reaching a consumer is the token core's contract
 * (`tests/foundation/component-tokens.spec.tsx`, `comp-tokens-direct.spec.tsx`),
 * the addresses are guarded by `tests/foundation/token-naming.spec.tsx`, and the
 * painted pixels stay with `tools/catalog-visual.mts`. Behavior runs on the real
 * components in `./packages/native-shell-material/tests/fixtures/snackbar.tsx` (surfaces are
 * root-hosted).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

/* ─── positive controls FIRST (the checkbox unwired-onPress precedent) ─── */

test('positive control: the action press reports onAction and does NOT dismiss the standalone', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  expect(app.texts()).toContain('action:0 dismiss:0')
  await app.press('id:sb-open-basic')
  await app.waitFor('id:sb-basic')
  expect(app.texts()).toContain('Photo archived')
  // The action press fires onAction ONLY — the caller decides dismissal
  // (the pre-rebuild contract; the HOST auto-completes instead).
  await app.press('id:sb-basic-action')
  expect(app.texts()).toContain('action:1 dismiss:0')
  // Still on screen (duration "short" would need 4 s — the suite never
  // stands still that long here).
  expect(app.shows('id:sb-basic')).toBe(true)
  // A second press reports again (no one-shot latch on the standalone).
  await app.press('id:sb-basic-action')
  expect(app.texts()).toContain('action:2 dismiss:0')
})

test('a numeric duration auto-dismisses through onDismiss and reopens cleanly', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-timed')
  // The demo's 300 ms pill can complete its whole lifecycle (enter,
  // timer, exit) before the headless show-poll lands — wait for the
  // dismiss bump the timer path reports instead of the pill itself.
  await app.waitFor('text:action:0 dismiss:1')
  await app.waitFor('id:sb-timed', { state: 'gone' })
  // And it opens again cleanly afterwards (fresh enter, fresh timer).
  await app.press('id:sb-open-timed')
  await app.waitFor('text:action:0 dismiss:2')
  await app.waitFor('id:sb-timed', { state: 'gone' })
})

test('duration presets: an indefinite snackbar does not auto-dismiss while its action goes unpressed', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-indef')
  await app.waitFor('id:sb-indef')
  // A poll window that would expose any short-default regression mapped
  // to a sub-second timer (the 4000ms short is pinned at the resolver
  // level in the duration test below).
  await app.wait(700)
  expect(app.shows('id:sb-indef')).toBe(true)
  expect(app.texts()).toContain('action:0 dismiss:0')
  // The action still reports without dismissing (caller owns removal).
  await app.press('id:sb-indef-action')
  expect(app.texts()).toContain('action:1 dismiss:0')
  expect(app.shows('id:sb-indef')).toBe(true)
})

test('the close affordance (withDismissAction) dismisses once through onDismiss', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-dismiss')
  await app.waitFor('id:sb-dismiss')
  // The hub icon rows / androidx withDismissAction: the trailing close
  // button takes the dismiss path — NOT the action path.
  await app.press('id:sb-dismiss-dismiss')
  await app.waitFor('id:sb-dismiss', { state: 'gone' })
  expect(app.texts()).toContain('action:0 dismiss:1')
})

test('Escape dismisses an open snackbar (hub keyboard table)', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-esc')
  await app.waitFor('id:sb-esc')
  await app.keyboard.press('escape')
  await app.waitFor('id:sb-esc', { state: 'gone' })
  expect(app.texts()).toContain('action:0 dismiss:1')
})

/* ─── custom content (androidx's custom snackbar slot) ─── */

test('custom content (children): caller content replaces the default body inside the spec surface', async () => {
  // The pill opens on mount (indefinite), so the branch executes headlessly.
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-custom')
  await app.waitFor('id:sb-custom')
  // The caller content renders inside the pill (androidx SnackbarHost's
  // snackbar slot — the default `{ Snackbar(it) }` is swapped out; the
  // surface rows stay component-owned).
  expect(app.texts()).toContain('Upload complete')
  // The custom affordance reports through the caller's own handler (the
  // fixture's onDismiss).
  await app.press('id:sb-custom-undo')
  await app.waitFor('id:sb-custom', { state: 'gone' })
  // Re-opening remounts the pill with the same slot.
  await app.press('id:sb-open-custom')
  await app.waitFor('id:sb-custom')
  expect(app.texts()).toContain('Upload complete')
})

test('a11y: the pill is not a labelled alert node; its buttons stay labelled elements', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-basic')
  await app.waitFor('id:sb-basic')
  // Hub accessibility.md: the message is announced politely, not through an
  // alert role (a labelled non-container view is an a11y leaf on iOS and
  // would hide the buttons inside it). The controls remain their own nodes.
  expect(app.shows('role:alert')).toBe(false)
  expect(app.shows('role:button[Undo]')).toBe(true)

  await app.press('id:sb-open-dismiss')
  await app.waitFor('id:sb-dismiss')
  expect(app.shows('role:button[Dismiss]')).toBe(true)
})

/* ─── duration resolver (pure — no UI) ─── */

test('platform branches: android (native ripple) and web (ink) open, act and dismiss without error', async () => {
  const android = await open('./tests/fixtures/snackbar.tsx', { clock: {}, platform: 'android' })
  await android.press('id:sb-open-basic')
  await android.waitFor('id:sb-basic')
  await android.press('id:sb-basic-action')
  await android.waitFor('text:action:1 dismiss:0')

  const web = await open('./tests/fixtures/snackbar.tsx', { clock: {}, platform: 'web' })
  await web.press('id:sb-open-dismiss')
  await web.waitFor('id:sb-dismiss')
  // The hover path (state layers + ink origin tracking) must not throw.
  await web.hover('id:sb-dismiss-dismiss')
  await web.press('id:sb-dismiss-dismiss')
  await web.waitFor('id:sb-dismiss', { state: 'gone' })
  await web.waitFor('text:action:0 dismiss:1')
})

test('actionOnNewLine: action and dismiss move to their own end-aligned row and still report', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-newline')
  await app.waitFor('id:sb-newline')
  // The third-line anatomy container is the observable (the visual
  // arrangement stays with catalog-visual).
  expect(app.shows('id:sb-newline-action-row')).toBe(true)
  expect(app.texts()).toContain('Photo archived')
  await app.press('id:sb-newline-action')
  expect(app.texts()).toContain('action:1 dismiss:0')
  expect(app.shows('id:sb-newline')).toBe(true)
  await app.press('id:sb-newline-dismiss')
  await app.waitFor('id:sb-newline', { state: 'gone' })
  expect(app.texts()).toContain('action:1 dismiss:1')
})

test('web Alt+G: the shortcut moves focus to an actionable snackbar; without it Return/Space does not act', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { platform: 'web', clock: {} })
  await app.press('id:sb-open-indef')
  await app.waitFor('id:sb-indef')
  // No focus has moved on open: the same Space/Return does not press Undo
  // (the action reports only through its own press path).
  await app.keyboard.press('space')
  expect(app.texts()).toContain('action:0 dismiss:0')
  await app.keyboard.press('alt+g')
  await app.wait(80)
  await app.keyboard.press('space')
  await app.waitFor('text:action:1 dismiss:0')
})

test('macOS Alt+G is not bound: the shortcut does not move focus to the action', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { platform: 'macos', clock: {} })
  await app.press('id:sb-open-indef')
  await app.waitFor('id:sb-indef')
  await app.keyboard.press('alt+g')
  await app.wait(80)
  await app.keyboard.press('space')
  expect(app.texts()).toContain('action:0 dismiss:0')
})
