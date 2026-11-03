/**
 * Cross-family integration: the snackbar host's controlled queue and the
 * Escape-closes-only-the-top-overlay rule, through the shared library fixture
 * (moved from the former monolithic library.test.tsx).
 */

import { expect, open, test } from 'nsh/test'

// --- SnackbarHost (controlled queue) ------------------------------------------
//
// These run on the SYSTEM clock (no `clock` option — the default): the
// fixture's host entries carry short real durations. The timing test's
// margins assume ordinary timer scheduling (well under a second of jitter);
// the smoke-labeled tests assert CALLBACK SILENCE over a poll window on
// that clock — not internal timer handles, which the harness does not
// expose.

test('a queued entry\'s timer starts when it becomes visible', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx')
  // TIMING ASSUMPTION (system clock): A (0.9 s) auto-dismisses ≈0.9 s after
  // it becomes visible; B (2.6 s) only becomes visible at A's dismissal and
  // its timer must start THERE. Had B's timer started when it was queued
  // (t≈0), B would vanish ≈2.6 s in. The visibility assertion below stands
  // at (A's dismissal + 2.2 s) ≥ 3.1 s from the queue press — ≥0.5 s past
  // the wrong-behavior mark — while B's correct dismissal (its visibility +
  // 2.6 s) is always a fixed 0.4 s later than that point. Both sides of the
  // discrimination keep slack under ordinary scheduling jitter; a slower
  // machine only widens the wrong-behavior side.
  await app.press('id:fx-snackhost-queue2')
  await app.waitFor('text:Alpha toast')
  // A auto-dismisses ≈0.9 s after ITS visibility; the fixture removes it.
  await app.waitFor('text:Alpha toast', { state: 'gone', timeout: 8000 })
  expect(app.texts()).toContain('Host: on · A:0 D:1 · Last: a')
  // B is visible from here and its clock starts NOW. Stand well past the
  // 2.6 s mark, where a queue-time timer would already have killed it.
  await app.waitFor('text:Beta toast')
  await app.wait(2200)
  expect(app.shows('text:Beta toast')).toBe(true)
  // B then auto-dismisses ≈2.6 s after ITS visibility — reported as b.
  await app.waitFor('text:Beta toast', { state: 'gone', timeout: 8000 })
  expect(app.texts()).toContain('Host: on · A:0 D:2 · Last: b')
})

test('an action press reports action and dismissal once, for the pressed entry', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx')
  await app.press('id:fx-snackhost-queue-action')
  await app.waitFor('text:Uploaded')
  // The fixture's onAction REPLACES the queue synchronously (the realistic
  // "react to the action" path): the host must still report the dismissal
  // of the PRESSED entry (id capture, snackbar-host header guarantee),
  // exactly once each, in that order.
  await app.press('id:fx-snackhost-item-act-action')
  await app.waitFor('text:Host: on · A:1 D:1 · Last: act')
  // The action auto-completed the entry: it slides/fades out (the host's
  // exit) and then unmounts — the follow-up that the onAction swap queued
  // is what is visible now — so further presses are impossible.
  await app.waitFor('id:fx-snackhost-item-act', { state: 'gone' })
  expect(app.shows('text:Follow-up toast')).toBe(true)
  // A short silence window: no late duplicate report lands.
  await app.wait(200)
  expect(app.texts()).toContain('Host: on · A:1 D:1 · Last: act')
})

// Lifecycle SMOKE — callback silence, not timer-handle inspection. The
// harness exposes no timer handles, so "no late onDismiss after the parent
// clears the queue" can only be observed as: the spy counts stay flat
// across a poll window (2 s) that outlasts the entry's whole 1.2 s duration.

test('clearing the queue while visible produces no late onDismiss', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx')
  await app.press('id:fx-snackhost-queue-short')
  await app.waitFor('text:Short toast')
  // Parent clears while the entry is visible (its 1.2 s timer is running):
  // the row unmounts and its timer must never report.
  await app.press('id:fx-snackhost-clear')
  await app.waitFor('text:Short toast', { state: 'gone' })
  // Poll window: 2 s > the entry's full 1.2 s duration.
  await app.wait(2000)
  expect(app.texts()).toContain('Host: on · A:0 D:0 · Last: none')
})

// Lifecycle SMOKE — same boundary as above: unmounting the host subtree
// while an entry is visible must silence its timer, observed as flat spy
// counts across a poll window that outlasts the entry's duration.

test('unmounting the host produces no further callbacks', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx')
  await app.press('id:fx-snackhost-queue-short')
  await app.waitFor('text:Short toast')
  // Toggle the whole host subtree off mid-flight.
  await app.press('id:fx-snackhost-toggle')
  await app.waitFor('text:Short toast', { state: 'gone' })
  expect(app.texts()).toContain('Host: off · A:0 D:0 · Last: none')
  // Poll window: 2 s > the entry's 1.2 s duration — a timer that survived
  // the unmount would have fired and bumped D by now.
  await app.wait(2000)
  expect(app.texts()).toContain('Host: off · A:0 D:0 · Last: none')
})
