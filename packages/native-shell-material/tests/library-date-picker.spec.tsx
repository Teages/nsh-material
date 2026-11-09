import { open } from 'nsh/test'
import { expect, test } from 'vitest'

// --- Date pickers (DatePicker / DatePickerDialog) --------------------------
//
// Every date test pins the manual clock to 2025-06-15 12:00 local, so
// `todayISO()` inside the app is deterministic: pickers A and C open on
// June 2025 and the "today" outline lands on day 15.
//
// BOUNDARY — what these tests prove and do not:
// - PROVEN (public surface): captions, month headers and draft texts
//   (`texts`), day/chevron enablement (`enabled`), press outcomes (a press
//   on a disabled day is refused and changes nothing), dialog presence
//   (`shows`), and the committed/draft echo captions the fixture derives
//   through the library's own `parseISODate` (the demo contract).
// - NOT PROVEN here, on purpose: layout geometry. The weekday header row's
//   `flex-row` (7 letters side by side, fix for the vertical-stacking bug)
//   is invisible to the headless harness — there is no in-app layout
//   reader — so it is verified visually (CDP screenshot) outside this
//   suite. Likewise "no day is marked selected" has no direct reader
//   (`accessibilityState` is not exposed to tests); for garbage values it
//   is covered indirectly by the caption contract and by the shown-month
//   fallback asserted below.

const JUNE_15_2025 = new Date(2025, 5, 15, 12) // local noon, pinned clock

test('invalid value strings render as no selection without crashing', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  expect(app.texts()).toContain('Date: none')
  // "2023-02-29" (impossible day — JS would auto-roll it to March 1st):
  // the caption, normalized through the library's parseISODate, reads none,
  // and the shown month falls back to today's (June 2025) — NOT to the
  // garbage's February 2023. The wait itself proves the re-render with a
  // garbage value did not crash.
  await app.press('id:fx-datepicker-invalid')
  // The header is two labelled dropdown buttons (accessibility.md
  // §Labeling elements: "Month and year dropdowns | '{label}' | Button"), so
  // the shown month is asserted through each button's own text.
  await app.waitFor('id:fx-datepicker-month >> text:June')
  expect(app.shows('id:fx-datepicker-year >> text:2025')).toBe(true)
  expect(app.texts()).toContain('Date: none')
  expect(app.shows('id:fx-datepicker-month >> text:February')).toBe(false)
  // "2024-13-01" (impossible month — JS would roll it into 2025): same
  // contract — garbage in, no selection out.
  await app.press('id:fx-datepicker-badmonth')
  expect(app.texts()).toContain('Date: none')
  // The picker keeps working after the garbage: a real day press selects.
  await app.press('id:fx-datepicker-day-2025-06-15')
  await app.waitFor('text:Date: 2025-06-15 · June 15, 2025')
})

test('month navigation rolls over the year and preserves the selection', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  // June 2025 → next ×6 → December 2025 → next → January 2026 (rollover).
  for (let i = 0; i < 6; i++) await app.press('id:fx-datepicker-next')
  await app.waitFor('id:fx-datepicker-month >> text:December')
  expect(app.shows('id:fx-datepicker-year >> text:2025')).toBe(true)
  await app.press('id:fx-datepicker-next')
  await app.waitFor('id:fx-datepicker-month >> text:January')
  expect(app.shows('id:fx-datepicker-year >> text:2026')).toBe(true)
  // …and back across the boundary.
  await app.press('id:fx-datepicker-prev')
  await app.waitFor('id:fx-datepicker-month >> text:December')
  expect(app.shows('id:fx-datepicker-year >> text:2025')).toBe(true)
  // Navigation never touches the selection: none was made, none reported.
  expect(app.texts()).toContain('Date: none')
  // A selection made in December survives navigating away and back.
  await app.press('id:fx-datepicker-day-2025-12-15')
  await app.waitFor('text:Date: 2025-12-15 · December 15, 2025')
  await app.press('id:fx-datepicker-next')
  await app.waitFor('id:fx-datepicker-month >> text:January')
  expect(app.shows('id:fx-datepicker-year >> text:2026')).toBe(true)
  await app.press('id:fx-datepicker-prev')
  await app.waitFor('id:fx-datepicker-month >> text:December')
  expect(app.shows('id:fx-datepicker-year >> text:2025')).toBe(true)
  expect(app.texts()).toContain('Date: 2025-12-15 · December 15, 2025')
})

test('a tightened min clamps the shown month and gates its days', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-datepicker-day-2025-06-15')
  await app.waitFor('text:Date: 2025-06-15 · June 15, 2025')
  // Tighten min to 2025-08-01 mid-session: the shown month must jump from
  // June to August (the same clamp the initial month gets), and the stale
  // June day leaves the grid. The CONTROLLED value keeps being reported —
  // the picker owns the shown month and day gating, never the value; the
  // caller decides what to do with an out-of-range selection.
  await app.press('id:fx-datepicker-tighten')
  await app.waitFor('id:fx-datepicker-month >> text:August')
  expect(app.shows('id:fx-datepicker-year >> text:2025')).toBe(true)
  expect(app.texts()).toContain('Date: 2025-06-15 · June 15, 2025')
  expect(app.shows('id:fx-datepicker-day-2025-06-15')).toBe(false)
  // At the min month the prev chevron is disabled.
  expect(app.enabled('id:fx-datepicker-prev')).toBe(false)
  // Days of the clamped month select normally.
  await app.press('id:fx-datepicker-day-2025-08-15')
  await app.waitFor('text:Date: 2025-08-15 · August 15, 2025')
})

test('min/max boundary days are inert; navigation clamps at both ends', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  // Picker B (min 2024-12-15, max 2025-01-15) opens CLAMPED: today (June
  // 2025) lies past its max, so the initial shown month is the MAX month —
  // the initial month honors the boundaries from both sides.
  await app.waitFor('id:fx-datemin-month >> text:January')
  expect(app.shows('id:fx-datemin-year >> text:2025')).toBe(true)
  // At the max month next is disabled, and the day after max is inert.
  expect(app.enabled('id:fx-datemin-next')).toBe(false)
  expect(app.enabled('id:fx-datemin-day-2025-01-20')).toBe(false)
  await expect(() => app.press('id:fx-datemin-day-2025-01-20')).rejects.toThrow()
  expect(app.texts()).toContain('Picked: none')
  // The max day itself selects.
  await app.press('id:fx-datemin-day-2025-01-15')
  await app.waitFor('text:Picked: 2025-01-15')
  // Prev reaches the min month and stops there: prev disables and the
  // month stays put.
  await app.press('id:fx-datemin-prev')
  await app.waitFor('id:fx-datemin-month >> text:December')
  expect(app.shows('id:fx-datemin-year >> text:2024')).toBe(true)
  expect(app.enabled('id:fx-datemin-prev')).toBe(false)
  await expect(() => app.press('id:fx-datemin-prev')).rejects.toThrow()
  expect(app.shows('id:fx-datemin-month >> text:December')).toBe(true)
  expect(app.shows('id:fx-datemin-year >> text:2024')).toBe(true)
  // The day before min cannot be picked; the min day itself can.
  expect(app.enabled('id:fx-datemin-day-2024-12-14')).toBe(false)
  await expect(() => app.press('id:fx-datemin-day-2024-12-14')).rejects.toThrow()
  expect(app.texts()).toContain('Picked: 2025-01-15')
  await app.press('id:fx-datemin-day-2024-12-15')
  await app.waitFor('text:Picked: 2024-12-15')
  // A disabledDates entry is inert as well.
  expect(app.enabled('id:fx-datemin-day-2024-12-25')).toBe(false)
  await expect(() => app.press('id:fx-datemin-day-2024-12-25')).rejects.toThrow()
  expect(app.texts()).toContain('Picked: 2024-12-15')
})

test('dialog confirm commits the draft and reopening re-seeds it', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-datedialog-open')
  await app.waitFor('id:fx-datedialog')
  await app.waitFor('text:No date selected')
  // Draft-only: picking updates the draft, not the committed caption.
  await app.press('id:fx-datedialog-picker-day-2025-06-15')
  await app.waitFor('text:June 15, 2025')
  expect(app.texts()).toContain('Committed: none')
  // Confirm commits via onChange and closes (the fixture closes there).
  await app.press('id:fx-datedialog-confirm')
  await app.waitFor('text:Committed: 2025-06-15')
  // The close plays the exit animation out before the dialog unmounts.
  await app.waitFor('id:fx-datedialog', { state: 'gone' })
  // Reopen: the draft re-seeds from the committed value.
  await app.press('id:fx-datedialog-open')
  await app.waitFor('id:fx-datedialog')
  await app.waitFor('text:June 15, 2025')
  await app.press('id:fx-datedialog-picker-day-2025-06-20')
  await app.waitFor('text:June 20, 2025')
  await app.press('id:fx-datedialog-confirm')
  await app.waitFor('text:Committed: 2025-06-20')
})

test('dialog: garbage value seeds no draft; confirm then commits a clear', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  // Feed the committed value garbage while the dialog is closed.
  await app.press('id:fx-datedialog-invalid')
  await app.press('id:fx-datedialog-open')
  await app.waitFor('id:fx-datedialog')
  // Seeding normalized "2023-02-29" to undefined — there is no draft.
  await app.waitFor('text:No date selected')
  // An undefined draft is a legitimate CLEAR, not an invalid one: confirm
  // stays enabled and its press runs the whole commit path (which closes
  // the dialog here) — the caption was already none, so closing IS the
  // observable proof the commit ran.
  expect(app.enabled('id:fx-datedialog-confirm')).toBe(true)
  await app.press('id:fx-datedialog-confirm')
  await app.waitFor('text:Committed: none')
  // The close plays the exit animation out before the dialog unmounts.
  await app.waitFor('id:fx-datedialog', { state: 'gone' })
})

test('dialog: a boundary update that invalidates the draft disables confirm', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-datedialog-open')
  await app.waitFor('id:fx-datedialog')
  await app.press('id:fx-datedialog-picker-day-2025-06-15')
  await app.waitFor('text:June 15, 2025')
  // Tighten min to 2025-08-01 while the dialog is open (the knob floats
  // above the z-50 scrim): the dialog grid clamps to August 2025 and the
  // June draft is now out of range.
  await app.press('id:fx-datedialog-tighten')
  await app.waitFor('id:fx-datedialog-picker-month >> text:August')
  expect(app.shows('id:fx-datedialog-picker-year >> text:2025')).toBe(true)
  // The draft is kept (still shown, NOT committed).
  expect(app.texts()).toContain('June 15, 2025')
  // Confirm disables and cannot be pressed: nothing commits, the dialog
  // stays open for a re-pick or a dismiss. (The in-commit guard behind
  // this button is defense in depth — not reachable through the UI once
  // the button disables.)
  expect(app.enabled('id:fx-datedialog-confirm')).toBe(false)
  await expect(() => app.press('id:fx-datedialog-confirm')).rejects.toThrow()
  expect(app.texts()).toContain('Committed: none')
  expect(app.shows('id:fx-datedialog')).toBe(true)
})
