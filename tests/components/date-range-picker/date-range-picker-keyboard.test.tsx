/**
 * DateRangePicker — the keyboard table and its two dropdown triggers.
 *
 * The keyboard table is the one date-pickers/accessibility.md §Keyboard
 * navigation publishes (Page up/down = the same date the next/previous
 * month, Home/End = the month's first day, Shift + Page up/down = the same
 * date the next/previous year, Shift + M/Y = the month/year lists); the
 * movement math is shared with the date picker (components/date-picker/
 * keyboard.ts) and its own suite pins the same table, so this suite pins what
 * is RANGE-specific: one Tab stop for the grid, the endpoint activation
 * (Enter/Space through the range state machine) and the two dropdown
 * triggers. Every case walks from the first Tab stop, which the fixture puts
 * on the picker itself — the playground's bar takes those stops.
 *
 * What the range picker's other prop combinations do — the menu rows that only
 * navigate the shown window, their min/max gating, the header contract — is
 * `./date-range-picker-playground.test.tsx`'s, driven through the date-pickers
 * playground. The modal range dialog, which the playground does not carry, is
 * `./date-range-picker-modal.test.tsx`'s.
 *
 * The dropdown/header ROWS are declared in `./tokens.ts`; the row addresses
 * are guarded globally by tests/foundation/token-naming.test.tsx, so nothing
 * here reads a token value.
 */

import { expect, open, test } from 'nsh/test'

/** Local noon on June 15 2025 — todayISO() is deterministic in any timezone. */
const JUNE_15_2025 = new Date(2025, 5, 15, 12)

async function openFixture() {
  return open('../../fixtures/date-range-picker.tsx', {
    clock: { time: JUNE_15_2025 },
    platform: 'macos',
  })
}

test('keyboard: one Tab stop; arrows, Page, Home/End and Shift+Page move the active day; Enter/Space select endpoints', async () => {
  const app = await openFixture()
  // The inline picker is the fixture's first subtree, so its stops come
  // first: month, year, previous, next, then the grid's ONE day stop (the
  // active day — with no selection, June 1 2025).
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  // Enter selects the range START (the state machine's first step).
  await app.keyboard.press('enter')
  await app.waitFor('text:Inline: 2025-06-01 → none')
  // One arrow + Enter completes the range (the second step).
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Inline: 2025-06-01 → 2025-06-02')
  // Page Down moves the shown month and keeps the day; navigation alone does
  // not commit a date.
  await app.keyboard.press('pagedown')
  await app.waitFor('id:fx-range-inline-month >> text:July')
  expect(app.texts()).toContain('Inline: 2025-06-01 → 2025-06-02')
  // Enter on July 2 starts a fresh range (a complete range restarts).
  await app.keyboard.press('enter')
  await app.waitFor('text:Inline: 2025-07-02 → none')
  // Home = the month's first day; Enter on it restarts the range there
  // (an earlier day than the pending start).
  await app.keyboard.press('home')
  await app.keyboard.press('enter')
  await app.waitFor('text:Inline: 2025-07-01 → none')
  // End = the month's last day; Space — the standard button-activation key —
  // completes the range through the same state machine.
  await app.keyboard.press('end')
  await app.keyboard.press('space')
  await app.waitFor('text:Inline: 2025-07-01 → 2025-07-31')
  // Shift+Page Up = the same date a year earlier; Enter starts a new range.
  await app.keyboard.press('shift+pageup')
  await app.keyboard.press('enter')
  await app.waitFor('text:Inline: 2024-07-31 → none')
})

test('keyboard: Shift+M focuses the month dropdown trigger; Escape closes its menu', async () => {
  const app = await openFixture()
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  // Shift+M hands the focus to the month button; Enter opens its menu (the
  // native focused-press path).
  await app.keyboard.press('shift+m')
  await app.clock!.runFor(50)
  await app.keyboard.press('enter')
  await app.waitFor('id:fx-range-inline-month-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-range-inline-month-menu', { state: 'gone' })
})

test('keyboard: Shift+Y focuses the year dropdown trigger', async () => {
  const app = await openFixture()
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  await app.keyboard.press('shift+y')
  await app.clock!.runFor(50)
  await app.keyboard.press('enter')
  await app.waitFor('id:fx-range-inline-year-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-range-inline-year-menu', { state: 'gone' })
})

// The focus only exists on a real web page: a `focus()` on a ref whose cell the grid already replaced
// leaves the DOM focus on BODY there, which blurs the grid and unbinds the key table; headless nsh does
// not model that drop. Repro: `nsh test tests/components/date-range-picker/
// date-range-picker-keyboard.test.tsx --filter "keyboard: a visited month" --target web`.
test('keyboard: a visited month takes the focus back and keeps its keys', async () => {
  const app = await openFixture()
  // The inline grid's single day stop: month, year, previous, next, then the active day (June 1 2025).
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  // Two month-grids the picker had not rendered yet: the focus follows the active day.
  await app.keyboard.press('shift+pageup')
  await app.keyboard.press('shift+pageup')
  // Back to June 2024, which the first Shift+Page Up already rendered (2023 → 2024).
  await app.keyboard.press('shift+pagedown')
  expect(app.texts()).toContain('2024')
  // The keys still reach the calendar: Enter starts a range at the active day.
  await app.keyboard.press('enter')
  await app.waitFor('text:Inline: 2024-06-01 → none')
})
