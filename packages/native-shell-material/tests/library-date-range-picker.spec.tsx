/**
 * Cross-family integration: DateRangePicker boundary state machine through
 * the shared library fixture (moved from the former monolithic library.spec.tsx).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

const JUNE_15_2025 = new Date(2025, 5, 15, 12) // local noon, pinned clock

// --- DateRangePicker ---------------------------------------------------------
//
// Same boundary notes as the single-date suite above; the range state
// machine under test is the one documented in ./date-range-picker's header.
// All range tests pin the manual clock to JUNE_15_2025 so todayISO() (the
// no-selection anchor month) is deterministic.

test('range selection completes across a month boundary', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  expect(app.texts()).toContain('Range: none → none')
  // Seed near the boundary: the preset is a CONTROLLED range — the caption
  // reflects it and the shown month jumps to its end's month.
  await app.press('id:fx-range-preset')
  await app.waitFor('text:Range: 2026-12-24 → 2026-12-31')
  await app.waitFor('id:fx-range-month >> text:December')
  // A press on a complete range starts a fresh selection: back one month,
  // start in November, then complete in December.
  await app.press('id:fx-range-prev')
  await app.waitFor('id:fx-range-month >> text:November')
  await app.press('id:fx-range-day-2026-11-05')
  await app.waitFor('text:Range: 2026-11-05 → none')
  await app.press('id:fx-range-next')
  await app.waitFor('id:fx-range-month >> text:December')
  await app.press('id:fx-range-day-2026-12-20')
  await app.waitFor('text:Range: 2026-11-05 → 2026-12-20')
})

test('range selection completes across the year boundary', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-range-preset')
  await app.waitFor('id:fx-range-month >> text:December')
  await app.waitFor('id:fx-range-year >> text:2026')
  // Start late in December 2026 (fresh selection; the preset is discarded).
  await app.press('id:fx-range-day-2026-12-28')
  await app.waitFor('text:Range: 2026-12-28 → none')
  // Next rolls December→January AND 2026→2027; completing there yields a
  // range whose endpoints live in different years.
  await app.press('id:fx-range-next')
  // The year boundary is asserted on BOTH dropdown triggers: the month moved
  // December → January and the year 2026 → 2027 (at least as strong as the
  // former single "January 2027" text).
  await app.waitFor('id:fx-range-month >> text:January')
  await app.waitFor('id:fx-range-year >> text:2027')
  await app.press('id:fx-range-day-2027-01-03')
  await app.waitFor('text:Range: 2026-12-28 → 2027-01-03')
})

test('same-day press clears; a completed range restarts fresh', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-range-preset')
  await app.waitFor('id:fx-range-month >> text:December')
  await app.waitFor('id:fx-range-year >> text:2026')
  await app.press('id:fx-range-prev')
  await app.waitFor('id:fx-range-month >> text:November')
  // Start, then the SAME day again (no end yet): clears the selection —
  // and with no range left the picker re-anchors on today (June 2025 on
  // the pinned clock), so November must be navigated back into afterwards.
  await app.press('id:fx-range-day-2026-11-05')
  await app.waitFor('text:Range: 2026-11-05 → none')
  await app.press('id:fx-range-day-2026-11-05')
  await app.waitFor('text:Range: none → none')
  // Complete a range… (the preset re-anchors onto December 2026 first)
  await app.press('id:fx-range-preset')
  await app.waitFor('text:Range: 2026-12-24 → 2026-12-31')
  await app.press('id:fx-range-prev')
  await app.waitFor('id:fx-range-month >> text:November')
  await app.press('id:fx-range-day-2026-11-05')
  await app.waitFor('text:Range: 2026-11-05 → none')
  await app.press('id:fx-range-day-2026-11-20')
  await app.waitFor('text:Range: 2026-11-05 → 2026-11-20')
  // …then press a NEW day: that starts a FRESH selection (not an end, not
  // a clear) — the old endpoints are gone from the caption.
  await app.press('id:fx-range-day-2026-11-08')
  await app.waitFor('text:Range: 2026-11-08 → none')
})

test('range min/max block new endpoint presses but keep the committed start', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-range-preset')
  await app.waitFor('id:fx-range-month >> text:December')
  await app.waitFor('id:fx-range-year >> text:2026')
  await app.press('id:fx-range-prev')
  await app.waitFor('id:fx-range-month >> text:November')
  // Candidate start, chosen while unconstrained.
  await app.press('id:fx-range-day-2026-11-05')
  await app.waitFor('text:Range: 2026-11-05 → none')
  // min AFTER the candidate start: the committed start stays reported…
  await app.press('id:fx-range-min')
  expect(app.texts()).toContain('Range: 2026-11-05 → none')
  // …but a day before min is inert as a new endpoint (a restart would be).
  expect(app.enabled('id:fx-range-day-2026-11-04')).toBe(false)
  await expect(() => app.press('id:fx-range-day-2026-11-04')).rejects.toThrow()
  // max BEFORE the candidate end: pressing past max changes nothing —
  // the selection is still just the start.
  await app.press('id:fx-range-max')
  expect(app.enabled('id:fx-range-day-2026-11-25')).toBe(false)
  await expect(() => app.press('id:fx-range-day-2026-11-25')).rejects.toThrow()
  expect(app.texts()).toContain('Range: 2026-11-05 → none')
  // A day inside [min, max] still completes the range — constraints gate
  // new presses, not the committed start (./date-range-picker DECISION).
  await app.press('id:fx-range-day-2026-11-18')
  await app.waitFor('text:Range: 2026-11-05 → 2026-11-18')
})

test('an externally controlled range update re-anchors the picker', async () => {
  const app = await open('./tests/fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  expect(app.texts()).toContain('Range: none → none')
  // The parent sets BOTH endpoints from outside: the caption reflects the
  // new controlled range, and the shown month jumps from today's (June
  // 2025 on the pinned clock) to the new range's end month.
  await app.press('id:fx-range-preset')
  await app.waitFor('text:Range: 2026-12-24 → 2026-12-31')
  await app.waitFor('id:fx-range-month >> text:December')
  await app.waitFor('id:fx-range-year >> text:2026')
})
