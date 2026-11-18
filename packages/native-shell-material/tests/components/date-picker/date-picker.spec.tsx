/**
 * DatePicker / DatePickerDialog / DatePickerInputDialog — what renders and
 * what a press or a typed buffer does.
 *
 * The day-cell colors, the header/typescale columns, the container geometry
 * and the scrim are DECLARED in `./tokens.ts`, and resolution is the token
 * core's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `token-node.spec.tsx`, `material-theme.spec.tsx`) while the row ADDRESSES
 * are guarded once by `tests/foundation/token-naming.spec.tsx` (it walks both
 * `comp.datePicker.*` and `comp.dateInput.*`). So nothing here replays
 * `comp.datePicker.* → md.sys.* → #hex`, a typescale column, a scheme flip or
 * a theme override. What is left is what a declaration cannot answer: which
 * slots render, the enabled/disabled gating, the typed-buffer matrices
 * (display and committable date never disagree), the validator error strings
 * and Escape/reopen. Painted pixels stay with `tools/catalog-visual.mts`.
 *
 * The family has NO dedicated demo fixture for the pickers — the shared
 * library.tsx hosts them (the same nodes the library picker suites' boundary
 * tests drive), and the date-INPUT dialog is driven through the catalog app's
 * own entry. Invalid values, rollover and the range machine stay with the
 * boundary suites. Enabled controls report BEFORE any disabled gating is
 * asserted (the checkbox false-pass precedent). All opens pin the manual
 * clock to 2025-06-15 12:00 local so `todayISO()` inside the app is
 * deterministic (the "today" cell is day 15).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

const JUNE_15_2025 = new Date(2025, 5, 15, 12) // local noon, pinned clock

test('docked: the today cell is an enabled press target that reports through onChange', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  // Today (June 15), unselected: a rendered cell and a live control.
  expect(app.shows('id:fx-datepicker-day-2025-06-15')).toBe(true)
  expect(app.enabled('id:fx-datepicker-day-2025-06-15')).toBe(true)
  // Positive control (checkbox false-pass precedent): an ENABLED day
  // reports through onChange — the caption moves (selection, not color, is
  // this suite's observable).
  await app.press('id:fx-datepicker-day-2025-06-15')
  await app.waitFor('text:Date: 2025-06-15 · June 15, 2025')
  // A plain neighbouring day stays enabled: the grid did not go inert.
  expect(app.enabled('id:fx-datepicker-day-2025-06-10')).toBe(true)
})

test('gating after the enabled proof: disabled days and outside-month labels are inert', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  // Enabled control first on THIS picker: the max day reports.
  await app.press('id:fx-datemin-day-2025-01-15')
  await app.waitFor('text:Picked: 2025-01-15')
  // A day past max is disabled and refuses the press (the caption never
  // moves).
  expect(app.enabled('id:fx-datemin-day-2025-01-20')).toBe(false)
  await expect(() => app.press('id:fx-datemin-day-2025-01-20')).rejects.toThrow()
  expect(app.texts()).toContain('Picked: 2025-01-15')
  // The docked grid renders the OUTSIDE-MONTH lead (the legacy build left
  // them blank): January 2025 leads with Dec 29–31 as plain, non-pressable
  // views (role none, no press machinery).
  expect(app.shows('id:fx-datemin-day-2024-12-29')).toBe(true)
})

test('a11y: a day cell and a weekday header name the complete date', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  // accessibility.md §Screen reader verbalizations: "labels are used to
  // enumerate the complete date … instead of just part of the date" — the cell
  // is a button whose name is the weekday + the date (2025-06-15 is a Sunday).
  expect(app.count('role:button[Sunday, June 15, 2025]')).toBeGreaterThan(0)
  // §Labeling elements table: "Days of the week | Column header" — and the
  // header names the day out, not just its letter.
  expect(app.count('role:columnheader[Sunday]')).toBeGreaterThan(0)
})

test('a11y: the modal calendar is a named dialog with the calendar inside', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-datedialog-open')
  await app.waitFor('id:fx-datedialog')
  // The card is a named dialog, and a container: the calendar inside stays
  // reachable. The scrim is a hidden sibling, not a wrapping labelled element.
  expect(app.count('role:dialog[Select date]')).toBe(1)
  expect(app.count('id:fx-datedialog >> role:grid')).toBe(1)
  expect(app.count('id:fx-datedialog >> role:button[Sunday, June 15, 2025]')).toBe(1)
  // The month navigation is named (the page's table: "Previous / next month
  // and year … Button").
  expect(app.count('id:fx-datedialog >> role:button[Previous month]')).toBe(1)
  // The scrim is a backdrop SIBLING: it still takes the outside press (the
  // dialog's dismissal path) and contributes no role or name of its own.
  expect(app.count('label:Select date')).toBe(1)
  await app.press('id:fx-datedialog-scrim')
  await app.waitFor('id:fx-datedialog', { state: 'gone' })
})

test('a11y: the modal date input is a named dialog and its field states the purpose', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-dateinput-open')
  await app.waitFor('id:fx-dateinput')
  expect(app.count('role:dialog[Select date]')).toBe(1)
  // accessibility.md §Labeling elements: "The text field's accessibility label
  // should clearly state the purpose of the input" — the caller's headline is
  // that purpose; the format stays in the name (the helper-text convention).
  expect(app.count('label:Select date, MM/DD/YYYY')).toBe(1)
})

test('modal anatomy: supporting text, headline draft, divider — and Escape dismisses', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-datedialog-open')
  await app.waitFor('id:fx-datedialog')
  // The legacy headline prop renders as the modal header's SUPPORTING slot,
  // above the draft display.
  expect(app.shows('id:fx-datedialog-supporting')).toBe(true)
  expect(app.texts()).toContain('Select date')
  // The draft IS the modal header's headline slot.
  expect(app.shows('id:fx-datedialog-draft')).toBe(true)
  expect(app.texts()).toContain('No date selected')
  // The modal anatomy's divider sits above the confirm action (additive).
  expect(app.shows('id:fx-datedialog-divider')).toBe(true)
  // Day presses update the draft (the boundary suite owns the commit
  // cycle; here it feeds the Escape path a live draft).
  await app.press('id:fx-datedialog-picker-day-2025-06-15')
  await app.waitFor('text:June 15, 2025')
  // Escape (additive dismissal — the Dialog's Escape rule) walks onDismiss.
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-datedialog', { state: 'gone' })
  // Reopen: the draft re-seeds from the committed value (none — the Escape
  // path never commits).
  await app.press('id:fx-datedialog-open')
  await app.waitFor('id:fx-datedialog')
  await app.waitFor('text:No date selected')
})

// ---------------------------------------------------------------------------
// DatePickerInputDialog (md.comp.date-input.modal applied) — the shared
// library.tsx fixture's fx-dateinput composition, constrained to 2024–2030
// with Jan 12 2026 disabled so every validator branch is reachable.
// ---------------------------------------------------------------------------

async function openDateInput() {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-dateinput-open')
  await app.waitFor('id:fx-dateinput')
  return app
}

test('date input: header slots, en-US seed, typed commit through the draft', async () => {
  const app = await openDateInput()
  // Seeded from the committed 2026-01-15 in the en-US display pattern; the
  // 120dp header shows the family slots (a supporting label above the
  // headline draft display).
  expect(app.value('id:fx-dateinput-field')).toBe('01/15/2026')
  expect(app.shows('id:fx-dateinput-supporting')).toBe(true)
  expect(app.texts()).toContain('Select date')
  expect(app.shows('id:fx-dateinput-draft')).toBe(true)
  expect(app.texts()).toContain('January 15, 2026')
  expect(app.shows('id:fx-dateinput-divider')).toBe(true)
  // Enabled control first: clearing commits the draft to the clear (the
  // headline shows exactly what confirm would commit), then typing re-derives
  // the draft live — the BUFFER keeps exactly what was typed (no mask), and
  // Enter writes the canonical display (date-pickers/accessibility.md
  // §Accessible date input: format after Enter, not while typing).
  await app.clear('id:fx-dateinput-field')
  expect(app.value('id:fx-dateinput-field')).toBe('')
  await app.waitFor('text:No date selected')
  await app.type('id:fx-dateinput-field', '06152025')
  expect(app.value('id:fx-dateinput-field')).toBe('06152025')
  await app.waitFor('text:June 15, 2025')
  await app.keyboard.press('enter')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15/2025')
  // Confirm commits the strict ISO date and closes.
  await app.press('id:fx-dateinput-confirm')
  await app.waitFor('text:Committed: 2025-06-15')
  await app.waitFor('id:fx-dateinput', { state: 'gone' })
})

test('date input: partial stays quiet but gates confirm; impossible dates show the pattern error', async () => {
  const app = await openDateInput()
  // Partial (4 digits): NO error (androidx evaluates at full length), the
  // draft resets, and confirm is gated + refuses (the family contract —
  // androidx's dialog would commit a clear here; we disable instead).
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', '0615')
  // The partial stays EXACTLY as typed while the user is working; Enter is
  // what puts it into the display shape (the digit run is unchanged — 4).
  expect(app.value('id:fx-dateinput-field')).toBe('0615')
  await app.waitFor('text:No date selected')
  expect(app.texts()).not.toContain('Enter a valid date: MM/DD/YYYY.')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  await expect(() => app.press('id:fx-dateinput-confirm')).rejects.toThrow()
  await app.keyboard.press('enter')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  // Impossible complete date (Feb 30): the pattern error appears as the
  // field's supporting text, confirm still gated.
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', '02302025')
  expect(app.value('id:fx-dateinput-field')).toBe('02302025')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  expect(app.texts()).toContain('Enter a valid date: MM/DD/YYYY.')
  // A complete buffer formats on Enter without becoming committable: the
  // error stays, the gate stays shut.
  await app.keyboard.press('enter')
  expect(app.value('id:fx-dateinput-field')).toBe('02/30/2025')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  expect(app.texts()).toContain('Enter a valid date: MM/DD/YYYY.')
})

test('date input: range and not-allowed errors name the constraint; Escape closes and reopen reseeds', async () => {
  const app = await openDateInput()
  // Out of the configured max (2030-12-31): the range error.
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', '01152035')
  expect(app.texts()).toContain('Date is outside the allowed range.')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  // A disabledDates hit names the date (the fixture disables 2026-01-12).
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', '01122026')
  expect(app.texts()).toContain('January 12, 2026 is not allowed.')
  // Escape closes without committing; reopening re-seeds from the
  // committed value (the draft rule).
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-dateinput', { state: 'gone' })
  expect(app.texts()).toContain('Committed: 2026-01-15')
  await app.press('id:fx-dateinput-open')
  await app.waitFor('id:fx-dateinput')
  expect(app.value('id:fx-dateinput-field')).toBe('01/15/2026')
})

// ---------------------------------------------------------------------------
// VISIBLE-BUFFER MATRIX (page contract): every case asserts the REAL input
// buffer via app.value. The one rule — date-pickers/accessibility.md:52-58
// §Accessible date input: "Automatically format the date after the user hits
// Enter or navigates out of the text field. Don't automatically format the
// date ... while the user is typing ... accept a range of formats including
// dashes, spaces, slashes, dots" — so the displayed string and the committable
// date must never disagree, before or after the format step.
// ---------------------------------------------------------------------------

test('matrix 1: the buffer keeps exactly what was typed; letters and a 9th digit are evicted; Enter formats and the commit matches', async () => {
  const app = await openDateInput()
  const field = 'id:fx-dateinput-field'
  await app.clear(field)
  // (1a) typing inserts NO delimiter: the eight digits stay literal, while
  // the draft derives live from them (the headline names the date) and
  // confirm is already enabled — display and semantics agree.
  await app.type(field, '06152025')
  expect(app.value(field)).toBe('06152025')
  await app.waitFor('text:June 15, 2025')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(true)
  // (1b) a 9th digit is EVICTED from the actual buffer, so no digit stays
  // visible that the commit would ignore.
  await app.type(field, '7')
  expect(app.value(field)).toBe('06152025')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(true)
  // (1c) letters are evicted too, the buffer untouched.
  await app.type(field, 'xy')
  expect(app.value(field)).toBe('06152025')
  // (1d) Enter writes the canonical MM/DD/YYYY display…
  await app.keyboard.press('enter')
  expect(app.value(field)).toBe('06/15/2025')
  // …and the commit is exactly the visible date.
  await app.press('id:fx-dateinput-confirm')
  await app.waitFor('text:Committed: 2025-06-15')
  await app.waitFor('id:fx-dateinput', { state: 'gone' })
})

test('matrix 2: pure letters on an empty field leave an empty buffer; the clear stays committable', async () => {
  const app = await openDateInput()
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', 'abcdef')
  // The letters never stick in the actual buffer: the visible empty field
  // and the committable clear agree, so confirm enables (valid-empty). Enter
  // has nothing to format and leaves it alone.
  expect(app.value('id:fx-dateinput-field')).toBe('')
  await app.keyboard.press('enter')
  expect(app.value('id:fx-dateinput-field')).toBe('')
  await app.waitFor('text:No date selected')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(true)
  await app.press('id:fx-dateinput-confirm')
  await app.waitFor('text:Committed: none')
  await app.waitFor('id:fx-dateinput', { state: 'gone' })
})

test('matrix 3: every accepted separator form is kept while typing and canonicalizes on Enter (mid-shape included)', async () => {
  const app = await openDateInput()
  const field = 'id:fx-dateinput-field'
  // The page's accepted forms — slashes, dashes, dots, spaces — each stays
  // EXACTLY as typed (no re-grouping) and formats only on Enter. Clearing
  // first makes every iteration a real transition (the draft returns to
  // "No date selected" before the new digits are typed).
  for (const typed of [
    '06/15/2025',
    '06-15-2025',
    '06.15.2025',
    '06 15 2025',
  ]) {
    await app.clear(field)
    await app.waitFor('text:No date selected')
    await app.type(field, typed)
    expect(app.value(field)).toBe(typed)
    await app.waitFor('text:June 15, 2025')
    expect(app.enabled('id:fx-dateinput-confirm')).toBe(true)
    await app.keyboard.press('enter')
    expect(app.value(field)).toBe('06/15/2025')
  }
  // A digit run with a misplaced separator stays literal and quiet (seven
  // digits is a partial); Enter re-groups exactly those digits into the
  // display shape, so the visible digits and the semantic ones stay one.
  await app.clear(field)
  await app.type(field, '061/2025')
  expect(app.value(field)).toBe('061/2025')
  await app.waitFor('text:No date selected')
  expect(app.texts()).not.toContain('Enter a valid date: MM/DD/YYYY.')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  await app.keyboard.press('enter')
  expect(app.value(field)).toBe('06/12/025')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  // Tail edits on a formatted buffer delete one character at a time and stay
  // honest: the remaining digits are a partial, quiet and gated.
  await app.clear(field)
  await app.type(field, '06152025')
  await app.keyboard.press('enter')
  expect(app.value(field)).toBe('06/15/2025')
  await app.keyboard.press('backspace')
  expect(app.value(field)).toBe('06/15/202')
  expect(app.texts()).not.toContain('Enter a valid date: MM/DD/YYYY.')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  // Retyping the digit restores the date; Enter formats it again.
  await app.type(field, '5')
  expect(app.value(field)).toBe('06/15/2025')
  await app.waitFor('text:June 15, 2025')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(true)
})

// ---------------------------------------------------------------------------
// R17: keyboard table, month/year dropdowns, modal mode switch, docked field.
// The dedicated fixture starts its Tab walk on the picker (month button first,
// year, previous, next, then the grid's single day stop).
// ---------------------------------------------------------------------------

async function openKeyboardFixture() {
  return open('./tests/fixtures/date-picker-keyboard.tsx', {
    clock: { time: JUNE_15_2025 },
    platform: 'macos',
  })
}

test('keyboard: arrows, Page Up/Down, Home/End and Shift+Page move the active day', async () => {
  const app = await openKeyboardFixture()
  expect(app.texts()).toContain('Picked: 2025-06-15 · June 15, 2025')
  // One Tab stop for the grid: month, year, previous, next, then the active
  // day (the fixture starts at the picker). The day is 2025-06-15.
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  // Page Down keeps the day but moves the shown month; navigation never
  // commits.
  await app.keyboard.press('pagedown')
  expect(app.texts()).toContain('July')
  expect(app.texts()).toContain('Picked: 2025-06-15 · June 15, 2025')
  // Enter on the new active day (July 15) selects it.
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2025-07-15 · July 15, 2025')
  // Home = the month's first day (July 1); Enter commits that focused day.
  await app.keyboard.press('home')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2025-07-01 · July 1, 2025')
  // Arrow moves one day; selection follows only when Enter is pressed.
  await app.keyboard.press('right')
  expect(app.texts()).toContain('Picked: 2025-07-01 · July 1, 2025')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2025-07-02 · July 2, 2025')
  // End = the month's last day.
  await app.keyboard.press('end')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2025-07-31 · July 31, 2025')
  // Shift+Page Up = the same date one year earlier.
  await app.keyboard.press('shift+pageup')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2024-07-31 · July 31, 2024')
  // Shift+Page Down returns a year forward; Page Up then clamps July 31 to
  // June's last day.
  await app.keyboard.press('shift+pagedown')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2025-07-31 · July 31, 2025')
  await app.keyboard.press('pageup')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2025-06-30 · June 30, 2025')
  // Arrow right from the month's last day crosses into July and keeps the
  // focus on the new cell.
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2025-07-01 · July 1, 2025')
  // Shift+M moves the keyboard focus to the month button; Enter opens its
  // menu (the native focused-press path).
  await app.keyboard.press('shift+m')
  await app.clock!.runFor(50)
  await app.keyboard.press('enter')
  await app.waitFor('id:fx-key-grid-month-menu')
})

test('keyboard: Shift+Y focuses the year dropdown, and Escape closes its menu', async () => {
  const app = await openKeyboardFixture()
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  await app.keyboard.press('shift+y')
  await app.clock!.runFor(50)
  await app.keyboard.press('enter')
  await app.waitFor('id:fx-key-grid-year-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-key-grid-year-menu', { state: 'gone' })
})

test('month/year menus navigate the shown month without committing a date', async () => {
  const app = await openKeyboardFixture()
  await app.press('id:fx-key-grid-month')
  await app.waitFor('id:fx-key-grid-month-menu')
  // The year control and the month arrows are disabled while the month
  // pane replaces the grid (specs.md "Year selection (disabled)").
  expect(app.enabled('id:fx-key-grid-year')).toBe(false)
  expect(app.enabled('id:fx-key-grid-prev')).toBe(false)
  expect(app.count('id:fx-key-grid-grid')).toBe(0)
  await app.press('id:fx-key-grid-month-item-7')
  await app.waitFor('id:fx-key-grid-month-menu', { state: 'gone' })
  expect(app.texts()).toContain('August')
  expect(app.texts()).toContain('Picked: 2025-06-15 · June 15, 2025')
  await app.press('id:fx-key-grid-year')
  await app.waitFor('id:fx-key-grid-year-menu')
  await app.press('id:fx-key-grid-year-item-2026')
  await app.waitFor('id:fx-key-grid-year-menu', { state: 'gone' })
  expect(app.texts()).toContain('2026')
  expect(app.texts()).toContain('Picked: 2025-06-15 · June 15, 2025')
  // Escape dismisses without changing the shown month.
  await app.press('id:fx-key-grid-month')
  await app.waitFor('id:fx-key-grid-month-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-key-grid-month-menu', { state: 'gone' })
  expect(app.texts()).toContain('August')
})

test('month menu disables months outside the min/max boundary', async () => {
  const app = await openKeyboardFixture()
  await app.press('id:fx-key-bounds-month')
  await app.waitFor('id:fx-key-bounds-month-menu')
  // Shown June (today clamped into March–September): February is before min,
  // October after max; the boundary months remain enabled.
  expect(app.enabled('id:fx-key-bounds-month-item-1')).toBe(false)
  expect(app.enabled('id:fx-key-bounds-month-item-2')).toBe(true)
  expect(app.enabled('id:fx-key-bounds-month-item-8')).toBe(true)
  expect(app.enabled('id:fx-key-bounds-month-item-9')).toBe(false)
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-key-bounds-month-menu', { state: 'gone' })
})

test('modal edit switch: the input shares the draft, and switching back keeps it', async () => {
  const app = await openKeyboardFixture()
  await app.press('id:fx-key-dialog-open')
  await app.waitFor('id:fx-key-dialog')
  expect(app.count('id:fx-key-dialog >> role:grid')).toBe(1)
  expect(app.count('role:button[Switch to date input]')).toBe(1)
  await app.press('id:fx-key-dialog-mode')
  await app.waitFor('id:fx-key-dialog-field-input')
  expect(app.count('role:button[Switch to calendar]')).toBe(1)
  expect(app.count('id:fx-key-dialog >> role:grid')).toBe(0)
  expect(app.value('id:fx-key-dialog-field-input')).toBe('06/15/2025')
  // A complete valid typed date updates the shared draft headline.
  await app.clear('id:fx-key-dialog-field-input')
  await app.type('id:fx-key-dialog-field-input', '07152025')
  await app.waitFor('text:July 15, 2025')
  // Back to the calendar: the draft survived the switch and confirm commits it.
  await app.press('id:fx-key-dialog-mode')
  await app.waitFor('id:fx-key-dialog >> role:grid')
  expect(app.texts()).toContain('July 15, 2025')
  await app.press('id:fx-key-dialog-confirm')
  await app.waitFor('text:Committed: 2025-07-15 · July 15, 2025')
  await app.waitFor('id:fx-key-dialog', { state: 'gone' })
})

test('modal edit switch: an invalid typed date still gates confirm', async () => {
  const app = await openKeyboardFixture()
  await app.press('id:fx-key-dialog-open')
  await app.waitFor('id:fx-key-dialog')
  await app.press('id:fx-key-dialog-mode')
  await app.waitFor('id:fx-key-dialog-field-input')
  await app.clear('id:fx-key-dialog-field-input')
  await app.type('id:fx-key-dialog-field-input', '02302025')
  expect(app.texts()).toContain('Enter a valid date: MM/DD/YYYY.')
  expect(app.enabled('id:fx-key-dialog-confirm')).toBe(false)
  await expect(() => app.press('id:fx-key-dialog-confirm')).rejects.toThrow()
  // Switching back does not launder the invalid text into the draft.
  await app.press('id:fx-key-dialog-mode')
  await app.waitFor('id:fx-key-dialog >> role:grid')
  expect(app.enabled('id:fx-key-dialog-confirm')).toBe(true)
})

test('docked field: Enter and blur commit only a complete valid date', async () => {
  const app = await openKeyboardFixture()
  // accessibility.md §Labeling elements: the field name states its purpose and
  // the default helper text names the format.
  expect(app.count('label:Event date, MM/DD/YYYY')).toBe(1)
  expect(app.texts()).toContain('MM/DD/YYYY')
  const field = 'id:fx-key-field-field-input'
  // Typing alone commits nothing, even when the digits already form a date;
  // the docked field also defers formatting (no input mask while typing).
  await app.clear(field)
  await app.type(field, '06152025')
  expect(app.value(field)).toBe('06152025')
  expect(app.texts()).toContain('Field: none')
  await app.keyboard.press('enter')
  await app.waitFor('text:Field: 2025-06-15 · June 15, 2025')
  expect(app.value(field)).toBe('06/15/2025')
  // The calendar is the other live entry: picking a day updates the field.
  await app.press('id:fx-key-field-day-2025-06-20')
  await app.waitFor('text:Field: 2025-06-20 · June 20, 2025')
  expect(app.value(field)).toBe('06/20/2025')
  // A partial is not committable on Enter or blur.
  await app.clear(field)
  await app.type(field, '0615')
  await app.keyboard.press('enter')
  await app.keyboard.press('tab')
  expect(app.texts()).toContain('Field: 2025-06-20 · June 20, 2025')
  // A complete date commits on blur.
  await app.clear(field)
  await app.type(field, '07042025')
  await app.keyboard.press('tab')
  await app.waitFor('text:Field: 2025-07-04 · July 4, 2025')
  expect(app.value(field)).toBe('07/04/2025')
  // An impossible date never commits.
  await app.clear(field)
  await app.type(field, '02302025')
  expect(app.texts()).toContain('Enter a valid date: MM/DD/YYYY.')
  await app.keyboard.press('tab')
  expect(app.texts()).toContain('Field: 2025-07-04 · July 4, 2025')
})
