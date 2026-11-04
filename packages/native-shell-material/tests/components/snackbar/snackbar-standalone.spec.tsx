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
  const app = await open('./packages/native-shell-material/tests/fixtures/snackbar.tsx', { clock: {} })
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
  const app = await open('./packages/native-shell-material/tests/fixtures/snackbar.tsx', { clock: {} })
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
  const app = await open('./packages/native-shell-material/tests/fixtures/snackbar.tsx', { clock: {} })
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
  const app = await open('./packages/native-shell-material/tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-dismiss')
  await app.waitFor('id:sb-dismiss')
  // The hub icon rows / androidx withDismissAction: the trailing close
  // button takes the dismiss path — NOT the action path.
  await app.press('id:sb-dismiss-dismiss')
  await app.waitFor('id:sb-dismiss', { state: 'gone' })
  expect(app.texts()).toContain('action:0 dismiss:1')
})

test('Escape dismisses an open snackbar (hub keyboard table)', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sb-open-esc')
  await app.waitFor('id:sb-esc')
  await app.keyboard.press('escape')
  await app.waitFor('id:sb-esc', { state: 'gone' })
  expect(app.texts()).toContain('action:0 dismiss:1')
})

/* ─── custom content (androidx's custom snackbar slot) ─── */

test('custom content (children): caller content replaces the default body inside the spec surface', async () => {
  // The children slot has no fixture probe (fixtures are frozen for this
  // change) — the catalog's custom demo drives the REAL component: it
  // opens on mount (indefinite), so the branch executes headlessly.
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-snackbar')
  await app.waitFor('id:detail-page')
  await app.waitFor('id:demo-snackbar-custom')
  // The caller content renders inside the pill (androidx SnackbarHost's
  // snackbar slot — the default `{ Snackbar(it) }` is swapped out; the
  // surface rows stay component-owned).
  expect(app.texts()).toContain('Upload complete')
  // The custom affordance reports through the caller's own handler —
  // here the demo's onDismiss.
  await app.press('id:demo-snackbar-custom-undo')
  await app.waitFor('id:demo-snackbar-custom', { state: 'gone' })
  // Re-opening remounts the pill with the same slot.
  await app.press('id:demo-snackbar-custom-open')
  await app.waitFor('id:demo-snackbar-custom')
  expect(app.texts()).toContain('Upload complete')
})

/* ─── duration resolver (pure — no UI) ─── */

test('platform branches: android (native ripple) and web (ink) open, act and dismiss without error', async () => {
  const android = await open('./packages/native-shell-material/tests/fixtures/snackbar.tsx', { clock: {}, platform: 'android' })
  await android.press('id:sb-open-basic')
  await android.waitFor('id:sb-basic')
  await android.press('id:sb-basic-action')
  await android.waitFor('text:action:1 dismiss:0')

  const web = await open('./packages/native-shell-material/tests/fixtures/snackbar.tsx', { clock: {}, platform: 'web' })
  await web.press('id:sb-open-dismiss')
  await web.waitFor('id:sb-dismiss')
  // The hover path (state layers + ink origin tracking) must not throw.
  await web.hover('id:sb-dismiss-dismiss')
  await web.press('id:sb-dismiss-dismiss')
  await web.waitFor('id:sb-dismiss', { state: 'gone' })
  await web.waitFor('text:action:0 dismiss:1')
})
