/**
 * Targeted validation for the token-stack Snackbar + SnackbarHost rebuild
 * (md.comp.snackbar): the dismissal paths on the real components
 * (action press that must NOT auto-dismiss the standalone, numeric and
 * preset durations, Escape, the close affordance), the host's controlled
 * queue (first-entry visibility, action auto-completion ordering, the
 * close affordance's report, parent-driven clears, timer→onDismiss→
 * removal), the custom-content slot (`children` replacing the default
 * body), the exiting overlay's PLACEMENT while consecutive entries overlap
 * (tests/fixtures/snackbar-host-exits.tsx), the resolver's inverse-family
 * colors INCLUDING the hub's
 * inverse-primary action state layers, theme-switch reactivity, token pins
 * and the web Alt+G shortcut on the actionable row.
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT
 * spans only — the pill is a View, the close icon a Canvas — so ALL color
 * assertions run through fixture probes bound to the component's own
 * `snackbarColors` RESOLVER (checkbox.test.tsx precedent). They verify the
 * resolver's values and reactivity, NOT that the real nodes visually
 * render those colors. Probes are queried as
 * `id:<probeID> >> text:<probeID>` and carry every resolved value as the
 * probe text's COLOR — the headless engine does not populate span
 * backgroundColor. Structure and durations are pinned FIELD-WISE on the
 * JSON data (pure, no theme read) — the COLOR rows are no longer in the JSON:
 * they are md.comp.snackbar.* definitions in ./tokens.ts, pinned by
 * shape (paths + default form) and resolved through the fixture's own
 * useCompTokens binding; behavior runs on the real components in
 * tests/fixtures/snackbar.tsx (surfaces are root-hosted).
 */

import { expect, open, test } from 'nsh/test'

import { snackbarDurationMs } from '../../../src/components/snackbar/index'
import { hasView } from '../../layout-query'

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
  const app = await open('../../fixtures/snackbar.tsx', { clock: {} })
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
  const app = await open('../../fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sh-action')
  await app.waitFor('text:Host uploaded')
  // The entry's controls are their own labelled buttons (no alert-label
  // leaf: see snackbar-standalone.test.tsx's a11y test).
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
  const app = await open('../../fixtures/snackbar.tsx', { clock: {} })
  await app.press('id:sh-newline')
  await app.waitFor('text:Host archived nine photos')
  expect(app.shows('id:sh-host-item-nl-action-row')).toBe(true)
  await app.press('id:sh-host-item-nl-action')
  await app.waitFor('text:A:1 D:1 last:nl')
})

test('host web Alt+G: the live actionable row binds the shortcut and activates', async () => {
  const app = await open('../../fixtures/snackbar.tsx', { platform: 'web', clock: {} })
  await app.press('id:sh-action')
  await app.waitFor('text:Host uploaded')
  await app.keyboard.press('alt+g')
  await app.wait(80)
  await app.keyboard.press('space')
  await app.waitFor('text:A:1 D:1 last:act')
})

test('host: clearing the queue while visible produces no late report (smoke)', async () => {
  const app = await open('../../fixtures/snackbar.tsx', { clock: {} })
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

/* ─── the exiting overlay's placement ─── */

/** The burst fixture's entry ids, oldest first. */
const BURST_IDS = [1, 2, 3, 4, 5, 6].map(n => `burst-${n}`)

test('host: an exit leaves the lane\'s flow, so consecutive entries never lift the live pill', async () => {
  const app = await open('../../fixtures/snackbar-host-exits.tsx', { clock: {} })

  // The resting box, read from the burst's head start: one live row, alone.
  let resting: { y: number, height: number } | null = null
  // How many rows shared the screen at once: an exit really overlapped a live
  // pill, so the samples below are of the state this contract is about.
  let overlapped = 0

  await app.waitUntil(() => {
    const lane = app.layout('id:sx-host')
    // No lane before the first entry and after the last exit.
    if (lane != null) {
      const mounted = BURST_IDS.filter(id => app.layout(`id:sx-host-item-${id}`) != null)
      overlapped = Math.max(overlapped, mounted.length)
      resting ??= { y: lane.y, height: lane.height }
      // A departing row is an overlay, not a lane child: the lane keeps the
      // resting row's box, so the live pill cannot ride up.
      expect({ y: lane.y, height: lane.height }).toEqual(resting)
    }
    // The burst is over once only the last entry is left.
    return app.shows(`id:sx-host-item-${BURST_IDS[BURST_IDS.length - 1]}`)
      && BURST_IDS.every((id, i) => i === BURST_IDS.length - 1 || !app.shows(`id:sx-host-item-${id}`))
  })

  expect(overlapped).toBeGreaterThan(1)
  expect(app.count('text:/^Burst [0-9]+$/')).toBe(1)
  // Settled: still the same box it rested in before the burst.
  expect(app.layout('id:sx-host')).toMatchObject(resting!)
})

/* ─── the exiting overlay's keyboard order ─── */

test('host: Tab during an exit skips the departing pill and reaches the live action', async () => {
  const app = await open('../../fixtures/snackbar-host-focus.tsx', { clock: {}, platform: 'web' })

  // The focus sits on the caller's control immediately before the host.
  await app.keyboard.press('tab')
  // A is shown; the fixture replaces it with B on a timer (a step would quiesce
  // past the exit), so waiting for B's row catches the two rows coexisting.
  // Both are checked in the layout tree: B enters translated below the window
  // and A exits there, so the drawn selectors cannot see either yet.
  await app.press('id:sf-show')
  await app.waitUntil(() => hasView(app, 'sf-host-item-b'), { timeout: 8000 })
  // The premise: B is live and A is still mounted, playing its exit.
  expect(hasView(app, 'sf-host-item-b')).toBe(true)
  expect(hasView(app, 'sf-host-item-a')).toBe(true)

  // One Tab from the caller's control: the live row's action. A departing row's
  // pills are not Tab stops (their handlers no-op while departing), and were
  // told so to assistive technologies too.
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  expect(app.texts()).toContain('report:action:b')
})

/* ─── resolver probes (evidence boundary — the RESOLVER, not the nodes) ─── */
