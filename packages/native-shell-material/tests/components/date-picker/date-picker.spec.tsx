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

test('a11y: the modal calendar is a named group with the calendar inside', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-datedialog-open')
  await app.waitFor('id:fx-datedialog')
  // nsh has no dialog role: the card is a named `group` (the audited Dialog
  // ruling) — a CONTAINER, so the calendar inside stays reachable instead of
  // collapsing into one element. The scrim is a hidden sibling, not a
  // wrapping labelled element.
  expect(app.count('role:group[Select date]')).toBe(1)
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

test('a11y: the modal date input is a named group and its field states the purpose', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-dateinput-open')
  await app.waitFor('id:fx-dateinput')
  expect(app.count('role:group[Select date]')).toBe(1)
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
  // headline shows exactly what confirm would commit), then typing the
  // en-US digits re-derives the display and the draft live.
  await app.clear('id:fx-dateinput-field')
  expect(app.value('id:fx-dateinput-field')).toBe('')
  await app.waitFor('text:No date selected')
  await app.type('id:fx-dateinput-field', '06152025')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15/2025')
  await app.waitFor('text:June 15, 2025')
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
  expect(app.value('id:fx-dateinput-field')).toBe('06/15')
  await app.waitFor('text:No date selected')
  expect(app.texts()).not.toContain('Enter a valid date: MM/DD/YYYY.')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  await expect(() => app.press('id:fx-dateinput-confirm')).rejects.toThrow()
  // Impossible complete date (Feb 30): the pattern error appears as the
  // field's supporting text, confirm still gated.
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', '02302025')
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
// VISIBLE-BUFFER MATRIX (supervisor review): every case asserts the REAL
// input buffer via app.value — the displayed string and the committable
// date must never disagree.
// ---------------------------------------------------------------------------

test('matrix 1: a 9th digit and letters are evicted from the real buffer; the commit matches the display', async () => {
  const app = await openDateInput()
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', '06152025')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15/2025')
  // (1a) a 9th digit: evicted from the ACTUAL buffer (the follow-up value
  // prop differs from the raw one and the engine resyncs), confirm stays
  // enabled — the display and the committable date agree.
  await app.type('id:fx-dateinput-field', '7')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15/2025')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(true)
  // (1b) letters: evicted too, buffer untouched.
  await app.type('id:fx-dateinput-field', 'xy')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15/2025')
  // And the commit reflects exactly the visible date.
  await app.press('id:fx-dateinput-confirm')
  await app.waitFor('text:Committed: 2025-06-15')
  await app.waitFor('id:fx-dateinput', { state: 'gone' })
})

test('matrix 2: pure letters on an empty field leave an empty buffer; the clear stays committable', async () => {
  const app = await openDateInput()
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', 'abcdef')
  // The letters never stick in the actual buffer: the visible empty field
  // and the committable clear agree, so confirm enables (valid-empty).
  expect(app.value('id:fx-dateinput-field')).toBe('')
  await app.waitFor('text:No date selected')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(true)
  await app.press('id:fx-dateinput-confirm')
  await app.waitFor('text:Committed: none')
  await app.waitFor('id:fx-dateinput', { state: 'gone' })
})

test('matrix 3: typed delimiters and mid-shape input canonicalize; tail edits stay consistent', async () => {
  const app = await openDateInput()
  // (3a) a redundant typed delimiter inside the digit run (the mid-buffer
  // state a cursor-positioned delete would leave): androidx reverts
  // non-digits, so the slash is evicted and the digits re-group into the
  // pattern's own reading — visible and semantic agree, partial stays
  // quiet, confirm gated.
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', '061/2025')
  expect(app.value('id:fx-dateinput-field')).toBe('06/12/025')
  await app.waitFor('text:No date selected')
  expect(app.texts()).not.toContain('Enter a valid date: MM/DD/YYYY.')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  // (3b) slash-adjacent tail edits (backspaces) stay canonical at every
  // step: quiet partials, no error, confirm gated — display digits ==
  // semantic digits throughout.
  await app.clear('id:fx-dateinput-field')
  await app.type('id:fx-dateinput-field', '06152025')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15/2025')
  await app.keyboard.press('backspace')
  await app.waitFor('text:No date selected')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15/202')
  expect(app.texts()).not.toContain('Enter a valid date: MM/DD/YYYY.')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(false)
  // Retyping the digit restores the full valid date and the commit.
  await app.type('id:fx-dateinput-field', '5')
  expect(app.value('id:fx-dateinput-field')).toBe('06/15/2025')
  await app.waitFor('text:June 15, 2025')
  expect(app.enabled('id:fx-dateinput-confirm')).toBe(true)
})
