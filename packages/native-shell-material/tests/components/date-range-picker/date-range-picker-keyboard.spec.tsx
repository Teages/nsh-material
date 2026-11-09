/**
 * DateRangePicker — the keyboard table, the month/year dropdowns and the
 * range header.
 *
 * The keyboard table is the one date-pickers/accessibility.md §Keyboard
 * navigation publishes (Page up/down = the same date the next/previous
 * month, Home/End = the month's first day, Shift + Page up/down = the same
 * date the next/previous year, Shift + M/Y = the month/year lists); the
 * movement math is shared with the date picker (components/date-picker/
 * keyboard.ts) and its own suite pins the same table, so this suite pins what
 * is RANGE-specific: one Tab stop for the grid, the endpoint activation
 * (Enter/Space through the range state machine) and the two dropdown
 * triggers.
 *
 * The dropdown/header ROWS are declared in `./tokens.ts`; the row addresses
 * are guarded globally by tests/foundation/token-naming.spec.tsx, so nothing
 * here reads a token value.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

/** Local noon on June 15 2025 — todayISO() is deterministic in any timezone. */
const JUNE_15_2025 = new Date(2025, 5, 15, 12)

async function openFixture() {
  return open('./tests/fixtures/date-range-picker.tsx', {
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

test('dropdowns: choosing a row only navigates the shown window; the selection is untouched', async () => {
  const app = await openFixture()
  await app.press('id:fx-range-inline-month')
  await app.waitFor('id:fx-range-inline-month-menu')
  // April (row 5) sits inside the panel's 320dp scroll window; the harness
  // presses by geometry, so a row scrolled out of the window is not a target.
  await app.press('id:fx-range-inline-month-item-3')
  await app.waitFor('id:fx-range-inline-month-menu', { state: 'gone' })
  await app.waitFor('id:fx-range-inline-month >> text:April')
  expect(app.texts()).toContain('Inline: none → none')
  await app.press('id:fx-range-inline-year')
  await app.waitFor('id:fx-range-inline-year-menu')
  await app.press('id:fx-range-inline-year-item-2026')
  await app.waitFor('id:fx-range-inline-year-menu', { state: 'gone' })
  await app.waitFor('id:fx-range-inline-year >> text:2026')
  expect(app.texts()).toContain('Inline: none → none')
})

test('dropdowns: the month list disables the months outside the min/max window', async () => {
  const app = await openFixture()
  await app.press('id:fx-range-bounds-month')
  await app.waitFor('id:fx-range-bounds-month-menu')
  // Shown June 2025 (today, the grid has no selection); min 2025-04-10,
  // max 2025-08-20 — March clamps out, September clamps out, the boundary
  // months stay reachable.
  expect(app.enabled('id:fx-range-bounds-month-item-2')).toBe(false)
  expect(app.enabled('id:fx-range-bounds-month-item-3')).toBe(true)
  expect(app.enabled('id:fx-range-bounds-month-item-7')).toBe(true)
  expect(app.enabled('id:fx-range-bounds-month-item-8')).toBe(false)
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-range-bounds-month-menu', { state: 'gone' })
})

test('headline: the start–end header is ONE element naming both ends and follows the selection', async () => {
  const app = await openFixture()
  // androidx DateRangePickerHeadline: `contentDescription = "$start: $verbose,
  // $end: $verbose"` (DateRangePicker.kt:497-518) — the visible texts are
  // hidden from assistive technologies, the row carries the composed name.
  expect(app.texts()).toContain('Trip dates')
  expect(app.shows('role:text[Start date: No start date selected, End date: No end date selected]')).toBe(true)
  // The visible placeholders draw (androidx's Start date / End date texts).
  expect(app.texts()).toContain('Start date')
  expect(app.texts()).toContain('End date')
  await app.press('id:fx-range-inline-day-2025-06-15')
  await app.waitFor('text:Inline: 2025-06-15 → none')
  expect(app.shows('role:text[Start date: June 15, 2025, End date: No end date selected]')).toBe(true)
  await app.press('id:fx-range-inline-day-2025-06-18')
  await app.waitFor('text:Inline: 2025-06-15 → 2025-06-18')
  expect(app.shows('role:text[Start date: June 15, 2025, End date: June 18, 2025]')).toBe(true)
})
