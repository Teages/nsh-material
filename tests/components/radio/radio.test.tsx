/**
 * Radio — the roving-focus group's keyboard and the per-option disabled gate.
 *
 * The glyph/state-layer/label colors are DECLARED in `./tokens.ts`; their
 * resolution is the token suite's contract (`tests/foundation/
 * component-tokens.test.tsx`, `token-node.test.tsx`,
 * `material-theme.test.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.test.tsx`, and overrides belong to that
 * same core — so this suite does not replay `comp.radioButton.* → md.sys.*
 * → #hex` (the glyph and the state layers are View-drawn, so those probes
 * never proved more than the resolver).
 *
 * The prop combinations — the group's press → onChange(id) → value cycle with
 * its no-deselect rule, the all-options disabled gate, the bare radio's
 * report-every-press contract, the label as the row's target and the platform
 * press branches — are `./radio-playground.test.tsx`'s. What a playground
 * cannot hold stays here: the roving-focus keyboard (it starts from the first
 * Tab, which the playground's bar takes) and one disabled option among enabled
 * siblings in the same group.
 */

import { expect, open, test } from 'nsh/test'

/* ─── keyboard: the roving-focus group (foundation/roving-focus) ─── */

test('keyboard: arrows move focus AND selection, wrap, and skip the disabled row', async () => {
  // Tab traversal needs a desktop platform (the headless driver's Tab).
  const app = await open('../../fixtures/radio.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('main value: home')
  // Tab enters the group's one stop. Focus alone changes nothing.
  await app.keyboard.press('tab')
  expect(app.texts()).toContain('main value: home')
  // Down selects the next radio — the arrows move focus and select (hub
  // radio-button accessibility: "Arrows: Moves focus and selects the previous
  // or next radio button").
  await app.keyboard.press('down')
  await app.waitFor('text:main value: office')
  // The third row is disabled: the next Down wraps past it to the first radio.
  await app.keyboard.press('down')
  await app.waitFor('text:main value: home')
  // Up wraps backwards, skipping the disabled row again.
  await app.keyboard.press('up')
  await app.waitFor('text:main value: office')
  // The arrows are scoped to the FOCUSED group: the others never moved.
  expect(app.texts()).toContain('preset value: office')
  expect(app.texts()).toContain('gated value: home')
})

test('keyboard: the group is ONE Tab stop, entered at the selected radio', async () => {
  const app = await open('../../fixtures/radio.tsx', { clock: {}, platform: 'macos' })
  // First Tab: the first group's stop. Second Tab: the NEXT group — not the
  // first group's second row (the whole group is one stop).
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  // `preset` is selected at office; Down from office wraps onto home, so the
  // Tab entry was the SELECTED row (a stop on the first row would have moved
  // to office instead).
  await app.keyboard.press('down')
  await app.waitFor('text:preset value: home')
  expect(app.texts()).toContain('main value: home')
})

test('keyboard: Home and End reach the enabled ends of the group', async () => {
  const app = await open('../../fixtures/radio.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  // End skips the disabled last row: the last ENABLED radio is office.
  await app.keyboard.press('end')
  await app.waitFor('text:main value: office')
  await app.keyboard.press('home')
  await app.waitFor('text:main value: home')
})

test('disabled option: rejects presses, never enters the cycle (the counter cannot move)', async () => {
  const app = await open('../../fixtures/radio.tsx', { clock: {} })
  await expect(() => app.press('id:rg-main-off')).rejects.toThrow()
  expect(app.enabled('id:rg-main-off')).toBe(false)
  // The rejected press left the counter at its fresh-app value.
  expect(app.texts()).toContain('main picks: 0')
  // An enabled sibling in the same group still works.
  await app.press('id:rg-main-office')
  await app.waitFor('text:main value: office')
  await app.waitFor('text:main picks: 1')
})
