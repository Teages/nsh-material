/**
 * Cross-family integration: the child-driven tri-state parent recompute
 * through the shared library fixture (moved from the former monolithic library.spec.tsx).
 */

import { open } from 'nsh/test'
import { test } from 'vitest'

// --- Tri-state parent -------------------------------------------------------
//
// The family suite (checkbox.spec.tsx) pins the mixed→all parent press;
// what only THIS fixture pins is the derived recompute in the other
// direction: the parent follows CHILD changes back into mixed.

test('tri-state parent returns to mixed as children change', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  // Opens mixed (one pre-checked child); unchecking it leaves the parent off.
  await app.waitFor('text:Parent: mixed · Selected: 1/3')
  await app.press('id:fx-tristate-c2')
  await app.waitFor('text:Parent: off · Selected: 0/3')
  // Re-checking it: two presses round-trip off → on, and the parent is
  // back to mixed while only part of the children are on.
  await app.press('id:fx-tristate-c2')
  await app.waitFor('text:Parent: mixed · Selected: 1/3')
})
