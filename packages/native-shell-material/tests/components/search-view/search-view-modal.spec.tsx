/**
 * SearchView on the native modal layer (round 13 backfill): the focused
 * surface is a real modal (the background is outside the Tab order while it
 * is open — macOS), the divided layout's own Input takes the initial focus
 * and Escape/back close through the family's one close path, and the
 * family-owned `resultItems` rows are one Tab stop with the hub's arrow walk
 * ("Arrows | Navigate between search result items").
 *
 * Fixture: ./tests/fixtures/search-view.tsx. Behaviour only; the token rows
 * stay with the token core.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

const FIXTURE = './tests/fixtures/search-view.tsx'

test('modal: the divided search field has the focus on open; Escape and back close', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:dv-open')
  await app.waitFor('id:dv-bar')
  // The divided layout owns its Input: the initial focus effect focuses the
  // field (keyboard + screen reader), so the fixture's focus caption flips.
  await app.waitFor('text:dv field:yes')
  // Escape while the input holds focus: the family's focus-independent
  // binding closes through the one close path (the native layer's Escape is
  // swallowed by the editing input).
  await app.keyboard.press('escape')
  await app.waitFor('id:dv-bar', { state: 'gone' })
  await app.waitFor('text:dv open:no')

  // Reopen and close with the native back attempt.
  await app.press('id:dv-open')
  await app.waitFor('id:dv-bar')
  await app.waitFor('text:dv field:yes')
  await app.back()
  await app.waitFor('id:dv-bar', { state: 'gone' })
})

test('modal: the contained layout focuses the embedded bar input on open', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:fs-open')
  await app.waitFor('id:fs')
  // The contained layout embeds SearchBar; its input now takes the initial
  // focus through SearchBarProps.inputRef. The OLD behavior focused the
  // leading back affordance — this is the deliberate new contract (the hub's
  // "Initial focus lands on the first interactive element. This is often a
  // leading icon button or text field.").
  await app.waitFor('text:fs focused:yes')
})

test('modal: caller results built from List join the surface\'s focus walk — Tab, arrows, Enter', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:fs-open')
  await app.waitFor('id:fs')
  await app.waitFor('text:fs focused:yes')
  // The hub says search results use the list component (search/
  // accessibility.md:75); this `results` is a library List, whose rows are
  // ONE Tab stop with flat arrow roving. From the focused input: Tab reaches
  // that stop, Down walks to the next row, Enter presses it. ONE walk: the
  // list's own roving contract stays in the list suite.
  await app.keyboard.press('tab')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:fs picked:Mercury')
})

test('modal: the background is not a Tab stop while the surface is open (macOS)', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:fs-open')
  await app.waitFor('id:fs')
  expect(app.texts()).toContain('bg-focus:no')
  // The native dialog's focus scope: Tab cycles the modal's own stops and
  // never reaches the background probe (the fixture's focus caption).
  for (let i = 0; i < 8; i++)
    await app.keyboard.press('tab')
  expect(app.texts()).toContain('bg-focus:no')
})

test('resultItems: one Tab stop and the arrows move focus between the family rows', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:si-open')
  await app.waitFor('id:si')
  // The family-owned rows are a list of named buttons; exactly one is the
  // group's Tab stop (foundation/roving-focus).
  expect(app.shows('role:list')).toBe(true)
  expect(app.shows('role:button[Mars]')).toBe(true)

  await app.type('id:si-input', 'ma')
  expect(app.value('id:si-input')).toBe('ma')
  // From the input: the clear affordance, then the group's ONE stop (Mars).
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  // Down moves the keyboard focus to the next row (Mercury); Enter presses
  // the focused row.
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:si picked:Mercury')
})
