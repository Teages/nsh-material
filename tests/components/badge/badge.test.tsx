/**
 * Badge — the caller's own labels, and a badge whose count the caller toggles.
 *
 * The pill's colors and its label-small typescale are DECLARED in
 * `./tokens.ts` (that declaration IS the transcription of the hub rows), so
 * nothing here re-checks `comp.badge.* → md.sys.* → #hex`: resolution is the
 * token suite's contract (`tests/foundation/component-tokens.test.tsx`,
 * `token-node.test.tsx`, `material-theme.test.tsx`), and the row ADDRESSES are
 * guarded once, globally, by `tests/foundation/token-naming.test.tsx` (which
 * already enumerates every `comp.badge.*` leaf). Painted pixels stay with
 * `tools/screenshots/`.
 *
 * What is left is what the playground cannot hold: `accessibilityLabel` is an
 * accessibility-only prop (no knob carries it, by the playground rules), and
 * the two caller-owned toggles a wrapped and a host-pinned badge follow. The
 * content and visibility rules (the count, the four-character cap, the zero
 * rule, the dot, the label's precedence, the pin slot) are
 * `./badge-playground.test.tsx`'s.
 */

import { expect, open, test } from 'nsh/test'

test('badge: a caller accessibilityLabel wins over the dot\'s phrase and over the content', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {} })
  // A forced dot would speak "New notification"; the caller's phrase wins.
  expect(app.shows('role:text[5 unread alerts]')).toBe(true)
  expect(app.shows('role:text[New notification]')).toBe(false)
  // A label pill would speak its label; the caller's phrase wins there too.
  expect(app.shows('role:text[3 new items]')).toBe(true)
  expect(app.count('role:text[New]')).toBe(0)
})

test('badge: a wrapped badge follows the count its host clears and restores', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {} })
  // The wrapped badge carries the anchor's count…
  expect(app.texts()).toContain('bell: count 3')
  expect(app.texts()).toContain('3')
  // …and the anchor press clears it (the "3" span disappears — no other span
  // in the fixture is a bare "3").
  await app.press('id:badge-anchor')
  await app.waitFor('text:bell: count 0')
  expect(app.texts()).not.toContain('3')
  await app.press('id:badge-anchor')
  await app.waitFor('text:bell: count 3')
})

test('badge: a host-pinned badge follows the count its host clears', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {} })
  // The pin slot holds a live badge: its count renders…
  expect(app.texts()).toContain('pinned: count 42')
  expect(app.texts()).toContain('42')
  // …and clearing it EMPTIES the slot (the component body runs once, so a box
  // decided there would still be drawn).
  await app.press('id:badge-pinned-toggle')
  await app.waitFor('text:pinned: count 0')
  expect(app.texts()).not.toContain('42')
  // A box outlived its count would draw a stale "0" pill (the fixture has no
  // other bare "0").
  expect(app.texts().filter(text => text === '0')).toHaveLength(0)
  await app.press('id:badge-pinned-toggle')
  await app.waitFor('text:pinned: count 42')
  expect(app.texts()).toContain('42')
})
