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
 * What is left is the part no declaration can answer: what renders, what a
 * press does, and the badge's own spoken label (dot → "New notification",
 * count → its number, a caller label winning). Painted pixels stay with
 * `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('badge: visibility rules (dot default, zero hides, showZero, forced dot, four-character cap, wrapped toggle)', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  // Pill and cap render their counts as real text…
  expect(app.texts()).toContain('7')
  // The hub's content limit is four characters: 150 fits and prints as is
  // (the former three-character "99+" cap truncated it).
  expect(app.texts()).toContain('150')
  expect(app.texts()).not.toContain('99+')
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

test('badge: a11y labels (dot announces New notification, count reads its number, custom label wins)', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  // The badge is its own "text" element: the dot has no visible label, so
  // its default carries the hub's exact phrase; a count is read as its
  // number, and a caller label overrides both.
  expect(app.shows('role:text[New notification]')).toBe(true)
  expect(app.shows('role:text[7]')).toBe(true)
  expect(app.shows('role:text[5 unread alerts]')).toBe(true)
  // A hidden zero badge contributes nothing; showZero's pill reads 0.
  expect(app.shows('role:text[0]')).toBe(true)
})

test('badge: the four-character max-count pill (999 as is, 1000 caps to 999+)', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  // badges/overview.md: "Limit content to four characters, including a +" —
  // the 16×34dp max-character pill (specs.md §Measurements) is exactly wide
  // enough for four characters, so 999 is the last plain value.
  expect(app.texts()).toContain('999')
  expect(app.texts()).toContain('999+')
  // The spoken text mirrors the drawn one (one renderer feeds both).
  expect(app.shows('role:text[999]')).toBe(true)
  expect(app.shows('role:text[999+]')).toBe(true)
  expect(app.shows('role:text[1000]')).toBe(false)
})

test('badge: a text label makes the large pill, wins over the count, and is its own name', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  // badges/overview.md "Can contain labels or numbers" / guidelines.md
  // "Large badges with one to four characters": a label alone draws a large
  // pill (the same `role="text"` element the count pill is) whose name is the
  // label — no count needed.
  expect(app.texts()).toContain('New')
  expect(app.shows('role:text[New]')).toBe(true)
  // A label wins over a count: the pill draws (and speaks) the label, not 7.
  // Three elements carry the name "New": the label-only pill, the label+count
  // pill, and the forced dot that keeps its label as its name.
  expect(app.count('role:text[New]')).toBe(3)
  expect(app.shows('role:text[7]')).toBe(true)
  // An explicit accessibilityLabel wins over the label.
  expect(app.shows('role:text[3 new items]')).toBe(true)
  // A forced dot draws no text (the label is not rendered) but still names
  // the badge — the caller's own wording is not thrown away.
  expect(app.shows('role:text[New notification]')).toBe(true)
})

test('badge: an empty label is no content — label "" with count 0 stays hidden', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  // A zero count only draws with `showZero`, and that probe is the fixture's
  // ONE "0" span — so the empty-label badge (`label: ''`, `count: 0`) draws
  // nothing at all, exactly like the hidden zero badge beside it.
  expect(app.texts().filter(t => t === '0')).toHaveLength(1)
  // The labels that DO draw belong to the three large pills; the forced dot
  // draws no text and the empty label contributes none.
  expect(app.texts().filter(t => t === 'New')).toHaveLength(3)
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
