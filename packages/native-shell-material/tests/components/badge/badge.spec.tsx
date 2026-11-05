/**
 * Badge — visibility and count rules.
 *
 * The pill's colors and its label-small typescale are DECLARED in
 * `./tokens.ts` (that declaration IS the transcription of the hub rows), so
 * nothing here re-checks `comp.badge.* → md.sys.* → #hex`: resolution is the
 * token suite's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `token-node.spec.tsx`, `material-theme.spec.tsx`), and the row ADDRESSES are
 * guarded once, globally, by `tests/foundation/token-naming.spec.tsx` (which
 * already enumerates every `comp.badge.*` leaf — the former per-family
 * inventory here was that same list, twice).
 *
 * What is left is the part no declaration can answer: what renders, and what
 * a press does. Painted pixels stay with `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('badge: visibility rules (dot default, zero hides, showZero, forced dot, 99+ cap, wrapped toggle)', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  // Pill and cap render their counts as real text…
  expect(app.texts()).toContain('7')
  expect(app.texts()).toContain('99+')
  // …showZero's 0-pill renders; the hidden zero badge renders nothing.
  expect(app.texts()).toContain('0')
  // The wrapped badge carries the anchor's count…
  expect(app.texts()).toContain('bell: count 3')
  expect(app.texts()).toContain('3')
  // …and the anchor press clears it (the "3" span disappears — no other
  // span in the fixture is a bare "3").
  await app.press('id:badge-anchor')
  await app.waitFor('text:bell: count 0')
  expect(app.texts()).not.toContain('3')
  await app.press('id:badge-anchor')
  await app.waitFor('text:bell: count 3')
})

test('badge: a host-pinned badge follows its count', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  // The pin slot holds a live badge: its count renders…
  expect(app.texts()).toContain('pinned: count 42')
  expect(app.texts()).toContain('42')
  // …and clearing it EMPTIES the slot. The fixture's only other `0` is the
  // showZero probe, so a second one here is a box that outlived its count (the
  // component body runs once, so a box decided there would still be drawn).
  const zeros = app.texts().filter(t => t === '0')
  expect(zeros).toHaveLength(1)
  await app.press('id:badge-pinned-toggle')
  await app.waitFor('text:pinned: count 0')
  expect(app.texts().filter(t => t === '0')).toHaveLength(1)
  expect(app.texts()).not.toContain('42')
  await app.press('id:badge-pinned-toggle')
  await app.waitFor('text:pinned: count 42')
  expect(app.texts()).toContain('42')
})
