/**
 * Badge — the content and visibility rules, driven through the badges
 * playground.
 *
 * A combination is an address (`count=1000`, `label=New`, `showZero=true`,
 * `pin=true`) rather than a fixture row, and each rule is swept over its
 * domain: the count across single, double and capped digits, a label over the
 * counts it wins against, the zero rule both ways and the dot with and without
 * a count. What is asserted is the badge's: what the pill draws, the
 * four-character cap's spoken mirror, the label's precedence and name, the
 * dot's default phrase and the pin slot's empty state. `./badge.test.tsx`
 * keeps what the playground cannot hold: `accessibilityLabel` (an
 * accessibility-only prop, so no knob) and a wrapped badge following a count
 * its caller toggles. The playground's own wiring is
 * `playgrounds/badges/badges.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { openPlayground } from '../../playground'

function openBadges(params: Record<string, unknown> = {}): Promise<App> {
  return openPlayground('badges', params)
}

test('the count: the pill draws it, and the four-character cap holds at 999 and 1000', async () => {
  for (const [count, drawn] of [
    [7, '7'],
    [150, '150'],
    [999, '999'],
    [1000, '999+'],
  ] as const) {
    const app = await openBadges({ count })
    expect(app.texts()).toContain(drawn)
    // The spoken text mirrors the drawn one (one renderer feeds both).
    expect(app.shows(`role:text[${drawn}]`)).toBe(true)
  }
  // The former three-character cap truncated 150 to "99+"; the pill holds four.
  const wide = await openBadges({ count: 150 })
  expect(wide.texts()).not.toContain('99+')
  // A capped count is never spoken as the number itself.
  const capped = await openBadges({ count: 1000 })
  expect(capped.shows('role:text[1000]')).toBe(false)
})

test('the zero rule: a zero count hides unless showZero asks for it', async () => {
  const hidden = await openBadges({ count: 0 })
  expect(hidden.texts()).not.toContain('0')
  expect(hidden.shows('role:text[0]')).toBe(false)
  const shown = await openBadges({ count: 0, showZero: true })
  expect(shown.texts()).toContain('0')
  expect(shown.shows('role:text[0]')).toBe(true)
})

test('the dot: it draws no text with or without a count, and speaks the default phrase', async () => {
  for (const count of [3, 5]) {
    const app = await openBadges({ count, dot: true })
    expect(app.texts()).toEqual(['Badges'])
    expect(app.shows('role:text[New notification]')).toBe(true)
  }
  // A label on a forced dot is not drawn — but it stays the badge's name.
  const labelled = await openBadges({ dot: true, label: 'New' })
  expect(labelled.texts()).toEqual(['Badges'])
  expect(labelled.shows('role:text[New]')).toBe(true)
})

test('a label: the large pill, winning over the count and its own name', async () => {
  for (const label of ['New', 'In review']) {
    const app = await openBadges({ label, count: 7 })
    expect(app.texts()).toContain(label)
    expect(app.texts()).not.toContain('7')
    expect(app.count(`role:text[${label}]`)).toBe(1)
  }
  // An empty label is no content: `label=""` with count 0 draws nothing.
  const empty = await openBadges({ label: '', count: 0 })
  expect(empty.texts()).toEqual(['Badges'])
  expect(empty.shows('role:text[0]')).toBe(false)
})

test('the pin slot: a pinned badge draws its count and draws nothing at zero', async () => {
  const pinned = await openBadges({ pin: true, count: 42 })
  expect(pinned.texts()).toContain('42')
  expect(pinned.shows('role:text[42]')).toBe(true)
  const empty = await openBadges({ pin: true, count: 0 })
  expect(empty.texts()).toEqual(['Badges'])
  expect(empty.shows('role:text')).toBe(false)
})
