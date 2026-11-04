/**
 * Cross-family integration: rich tooltip mid-show policy flips through the
 * shared library fixture (moved from the former monolithic library.spec.tsx).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

// --- Rich tooltip: mid-show policy flips ------------------------------------
//
// fx-rt-dynamic drives `action` and `autoHideMs` from fixture signals —
// the persistence policy must be read per effect run, not captured at
// component creation (the same bug class as the floating-toolbar direction
// fix): a body capture would freeze plain-or-persistent for the tooltip's
// lifetime, so mid-show flips would never respond. (The static plain /
// actionable / escape / explicit-timer behaviors are pinned by
// tests/components/tooltip/tooltip.spec.tsx; these two tests are the only coverage of the
// mid-show re-reads in BOTH directions.)

test('an explicit autoHideMs hides the rich tooltip even with an action', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  // Action first: the reveal is the persistent actionable tooltip.
  await app.press('fx-rt-dynamic-give-action')
  await app.longPress('id:fx-rt-dynamic')
  await app.waitFor('id:fx-rt-dynamic-action')
  // Persistent — no timer — so it is still up 700 ms in.
  await app.wait(700)
  expect(app.shows('id:fx-rt-dynamic-tooltip')).toBe(true)
  // The caller pins an explicit autoHideMs MID-SHOW: the caller's timing
  // beats persistence — the effect re-runs (action present but autoHideMs
  // no longer null) and hides at ~600 ms.
  await app.press('fx-rt-dynamic-autohide')
  await app.clock!.runFor(700)
  await app.waitFor('id:fx-rt-dynamic-tooltip', { state: 'gone' })
})

test('removing the action mid-show starts the plain auto-hide timer', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  await app.press('fx-rt-dynamic-give-action')
  await app.longPress('id:fx-rt-dynamic')
  await app.waitFor('id:fx-rt-dynamic-action')
  // Take the action away mid-show: the tooltip degrades to the plain
  // variant (the pill unmounts via its reactive binding) and the effect
  // re-run starts the plain 3 s default timer.
  await app.press('fx-rt-dynamic-give-action')
  await app.waitFor('id:fx-rt-dynamic-action', { state: 'gone' })
  // Still up well past any brief window (the plain default is 3 s)…
  await app.wait(1200)
  expect(app.shows('id:fx-rt-dynamic-tooltip')).toBe(true)
  // …and gone when that timer runs out.
  await app.waitFor('id:fx-rt-dynamic-tooltip', { state: 'gone', timeout: 3500 })
})
