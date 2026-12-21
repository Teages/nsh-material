/**
 * DatePicker / DatePickerDialog / DatePickerInputDialog — what renders and
 * what a press or a typed buffer does.
 *
 * The day-cell colors, the header/typescale columns, the container geometry
 * and the scrim are DECLARED in `./tokens.ts`, and resolution is the token
 * core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `token-node.test.tsx`, `material-theme.test.tsx`) while the row ADDRESSES
 * are guarded once by `tests/foundation/token-naming.test.tsx` (it walks both
 * `comp.datePicker.*` and `comp.dateInput.*`). So nothing here replays
 * `comp.datePicker.* → md.sys.* → #hex`, a typescale column, a scheme flip or
 * a theme override. What is left is what a declaration cannot answer: which
 * slots render, the enabled/disabled gating, the typed-buffer matrices
 * (display and committable date never disagree), the validator error strings
 * and Escape/reopen. Painted pixels are `tools/screenshots/`'s to show, not asserted.
 *
 * The prop combinations — the month/year menus and their min/max gating, the
 * modal calendar↔input edit switch, the docked field's commit rules — are
 * `./date-picker-playground.test.tsx`'s, driven through the date-pickers
 * playground. What stays here is what that playground cannot hold: the shared
 * `library.tsx` mounts (the same nodes the library picker suites' boundary
 * tests drive, the date-INPUT dialog included; invalid values, rollover and
 * the range machine stay with the boundary suites) and the keyboard table
 * from `date-picker-keyboard.tsx`, whose Tab walk starts on the picker — the
 * playground's bar takes the first Tab stops. Enabled controls report BEFORE
 * any disabled gating is asserted (the checkbox false-pass precedent). All
 * opens pin the manual clock to 2025-06-15 12:00 local so `todayISO()` inside
 * the app is deterministic (the "today" cell is day 15).
 */

import { expect, open, test } from 'nsh/test'

const JUNE_15_2025 = new Date(2025, 5, 15, 12) // local noon, pinned clock

test('docked: the today cell is an enabled press target that reports through onChange', async () => {
  const app = await open('../../fixtures/library.tsx', {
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
  const app = await open('../../fixtures/library.tsx', {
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
  const app = await open('../../fixtures/library.tsx', {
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

test('a11y: weekday headers are column headers with hover tooltips, not a row of buttons', async () => {
  const app = await open('../../fixtures/date-picker-keyboard.tsx', {
    clock: { time: JUNE_15_2025 },
    platform: 'web',
  })
  // accessibility.md §Labeling elements: days of the week are column headers and not interactive.
  expect(app.count('role:button[Sunday]')).toBe(0)
  expect(app.count('role:columnheader[Sunday]')).toBe(1)
  // The tooltip still names the full weekday on pointer hover, and hides when the pointer leaves.
  await app.hover('role:columnheader[Sunday]')
  await app.waitFor('text:Sunday')
  await app.hover('id:fx-key-grid-caption')
  await app.waitFor('text:Sunday', { state: 'gone' })
})

test('a11y: the modal calendar is a named dialog with the calendar inside', async () => {
  const app = await open('../../fixtures/library.tsx', {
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
  await app.press('id:fx-datedialog-scrim', {
    position: { x: 12, y: 12 },
  })
  await app.waitFor('id:fx-datedialog', { state: 'gone' })
})

test('a11y: the modal date input is a named dialog and its field states the purpose', async () => {
  const app = await open('../../fixtures/library.tsx', {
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
  const app = await open('../../fixtures/library.tsx', {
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
  const app = await open('../../fixtures/library.tsx', {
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
// The keyboard table. Both cases walk from the first Tab stop, which the
// fixture puts on the picker itself (date-picker-keyboard.tsx): month button,
// year, previous, next, then the grid's single day stop.
// ---------------------------------------------------------------------------

async function openKeyboardFixture() {
  return open('../../fixtures/date-picker-keyboard.tsx', {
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

// The focus only exists on a real web page: there, a `focus()` on a ref whose cell the grid already
// replaced leaves the DOM focus on BODY, which blurs the grid and unbinds the key table; headless nsh
// does not model that drop. Repro: `nsh test tests/components/date-picker/date-picker.test.tsx --filter
// "keyboard: a month" --target web`.
test('keyboard: a month the grid already rendered takes the focus and keeps its keys', async () => {
  const app = await openKeyboardFixture()
  // The grid's single day stop: month, year, previous, next, then the day.
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  // Two month-grids the picker had not rendered yet: the focus follows the active day.
  await app.keyboard.press('shift+pageup')
  await app.keyboard.press('shift+pageup')
  // Back to June 2024, which the first Shift+Page Up already rendered (2023 → 2024).
  await app.keyboard.press('shift+pagedown')
  expect(app.texts()).toContain('2024')
  // The keys still reach the calendar: Enter commits the active day, then an
  // arrow and Enter commit the day before it.
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2024-06-15 · June 15, 2024')
  await app.keyboard.press('left')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: 2024-06-14 · June 14, 2024')
})
