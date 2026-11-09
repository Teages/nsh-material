/**
 * Targeted validation for the token-stack Snackbar + SnackbarHost rebuild
 * (md.comp.snackbar): the dismissal paths on the real components
 * (action press that must NOT auto-dismiss the standalone, numeric and
 * preset durations, Escape, the close affordance), the host's controlled
 * queue (first-entry visibility, action auto-completion ordering, the
 * close affordance's report, parent-driven clears, timer→onDismiss→
 * removal), the custom-content slot (`children` replacing the default
 * body — driven through the catalog's custom demo, since fixtures are
 * frozen for that change), the resolver's inverse-family colors INCLUDING the hub's
 * inverse-primary action state layers, theme-switch reactivity, token pins
 * and the platform press-feedback branches (android ripple vs ink).
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT
 * spans only — the pill is a View, the close icon a Canvas — so ALL color
 * assertions run through fixture probes bound to the component's own
 * `snackbarColors` RESOLVER (checkbox.spec.tsx precedent). They verify the
 * resolver's values and reactivity, NOT that the real nodes visually
 * render those colors. Probes are queried as
 * `id:<probeID> >> text:<probeID>` and carry every resolved value as the
 * probe text's COLOR — the headless engine does not populate span
 * backgroundColor. Structure and durations are pinned FIELD-WISE on the
 * JSON data (pure, no theme read) — the COLOR rows are no longer in the JSON:
 * they are md.comp.snackbar.* definitions in ./tokens.ts, pinned by
 * shape (paths + default form) and resolved through the fixture's own
 * useCompTokens binding; behavior runs on the real components in
 * ./packages/native-shell-material/tests/fixtures/snackbar.tsx (surfaces are root-hosted).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { snackbarDurationMs } from '../../../src/components/snackbar/index'

/**
 * baseline data (src/foundation/theme/tokens/color.ts) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes): the snackbar renders the INVERSE family exclusively.
 */
/**
 * Independent flat source-over composite (the resolver's state-layer
 * blend semantics: layer at `a` over the opaque container) — written out
 * here so the probes verify the VALUES, not the implementation.
 */
/** Layer color at the pressed state-layer alpha (0.1 → `1a` on ff). */
/** Every leaf path of a component-token definition (the override keys). */
/* ─── positive controls FIRST (the checkbox unwired-onPress precedent) ─── */

test('duration resolver: presets, explicit numbers and the androidx default rule', () => {
  // androidx SnackbarDuration.toMillis (SnackbarHost.kt:298-306).
  expect(snackbarDurationMs('short', false)).toBe(4000)
  expect(snackbarDurationMs('long', true)).toBe(10000)
  expect(snackbarDurationMs('indefinite', false)).toBe(null)
  // Explicit numbers always win (the pre-rebuild contract).
  expect(snackbarDurationMs(300, true)).toBe(300)
  expect(snackbarDurationMs(250, false)).toBe(250)
  // The showSnackbar default rule: actionless → Short, actioned →
  // Indefinite (SnackbarHost.kt:104-105; the pre-rebuild defaulted BOTH
  // to 4000 — spec-forced change, JSON apiMapping).
  expect(snackbarDurationMs(undefined, false)).toBe(4000)
  expect(snackbarDurationMs(undefined, true)).toBe(null)
})

/* ─── the host's controlled queue ─── */

test('host: the first entry shows, the action auto-completes it, then the second appears', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  expect(app.texts()).toContain('A:0 D:0 last:none')
  await app.press('id:sh-two')
  await app.waitFor('text:First host toast')
  // maxVisible default 1 (the hub's one-at-a-time): only the FIRST entry.
  expect(app.shows('text:Second host toast')).toBe(false)
  // The action press reports onAction(id) then onDismiss(id) — exactly
  // once, for the pressed entry (the id-capture guarantee).
  await app.press('id:sh-host-item-a-action')
  expect(app.texts()).toContain('A:1 D:1 last:a')
  // The entry exits (slide down + fade) before its row unmounts…
  await app.waitFor('text:First host toast', { state: 'gone' })
  // …and the parent's removal surfaces the second entry in turn.
  await app.waitFor('text:Second host toast')
})

test('host: the close affordance reports onDismiss alone; a clearable entry times out through onDismiss', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sh-action')
  await app.waitFor('text:Host uploaded')
  // The entry's controls are their own labelled buttons (no alert-label
  // leaf: see snackbar-standalone.spec.tsx's a11y test).
  expect(app.shows('role:alert')).toBe(false)
  expect(app.shows('role:button[Undo]')).toBe(true)
  expect(app.shows('role:button[Dismiss]')).toBe(true)
  // The entry's close affordance (withDismissAction): onDismiss(id) once,
  // onAction never (androidx dismiss() → Dismissed).
  await app.press('id:sh-host-item-act-dismiss')
  expect(app.texts()).toContain('A:0 D:1 last:act')
  await app.waitFor('text:Host uploaded', { state: 'gone' })
  // Then a 1200 ms entry (fixture parity): its timer starts when it
  // becomes VISIBLE and reports onDismiss → the parent removes it → the
  // row exits.
  await app.press('id:sh-clearable')
  await app.waitFor('text:Clearable toast')
  await app.clock!.runFor(1300)
  await app.waitFor('text:Clearable toast', { state: 'gone' })
  expect(app.texts()).toContain('A:0 D:2 last:clr')
})

test('host: actionOnNewLine propagates to the entry pill', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sh-newline')
  await app.waitFor('text:Host archived nine photos')
  expect(app.shows('id:sh-host-item-nl-action-row')).toBe(true)
  await app.press('id:sh-host-item-nl-action')
  await app.waitFor('text:A:1 D:1 last:nl')
})

test('host web Alt+G: the live actionable row binds the shortcut and activates', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { platform: 'web', clock: {} })
  await app.press('id:sh-action')
  await app.waitFor('text:Host uploaded')
  await app.keyboard.press('alt+g')
  await app.wait(80)
  await app.keyboard.press('space')
  await app.waitFor('text:A:1 D:1 last:act')
})

test('host: clearing the queue while visible produces no late report (smoke)', async () => {
  const app = await open('./tests/fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sh-clearable')
  await app.waitFor('text:Clearable toast')
  // Parent clears while the 1200 ms timer runs: the row unmounts and its
  // timer must never report.
  await app.press('id:sh-clear')
  await app.waitFor('text:Clearable toast', { state: 'gone' })
  // Poll window past the entry's full duration (1200 ms): flat counts.
  await app.wait(1600)
  expect(app.texts()).toContain('A:0 D:0 last:none')
})

/* ─── resolver probes (evidence boundary — the RESOLVER, not the nodes) ─── */
