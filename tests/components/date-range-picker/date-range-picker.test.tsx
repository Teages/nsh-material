/**
 * DateRangePicker — the a11y label contract and the pure math around it.
 *
 * The day-grid rows (the four cell states, the range band, the weekday and
 * subhead columns) are DECLARED in `./tokens.ts`, and resolution is the token
 * core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `material-theme.test.tsx`, `token-node.test.tsx`) while the row ADDRESSES
 * are guarded once by `tests/foundation/token-naming.test.tsx` (it walks
 * `comp.dateRangePicker.*`). So nothing here replays
 * `comp.dateRangePicker.* → md.sys.* → #hex`, a typescale column, a scheme
 * flip or a theme override. Painted pixels stay with
 * `tools/screenshots/`.
 *
 * What is left is what a declaration cannot answer: the label strings a
 * screen reader hears (full date + range role + `, today`, the weekday
 * columnheaders, proven positive-control-first — the checkbox false-pass
 * precedent) and the pure composite/hit-slop math, whose expectations are
 * derived by hand rather than read off a token leaf. The RANGE STATE MACHINE
 * and the constraint gating are pinned by the root boundary suite and NOT
 * duplicated here.
 */

import { expect, open, test } from 'nsh/test'

import { blend, hitSlopForTarget, withAlpha } from '../../../src/foundation/style'

/**
 * The root suite's pinned clock: local noon on June 15 2025 (todayISO()
 * then reads 2025-06-15 in any timezone).
 */
const JUNE_15_2025 = new Date(2025, 5, 15, 12)

test('pure math: the state-layer composites pin withAlpha/blend on baseline data (src/foundation/theme/tokens/color.ts) values', () => {
  // Band cell hover/focus: on-primary-container @8/10% over the opaque
  // secondary-container band (light scheme).
  expect(blend('#e8def8', '#4a4458', 0.08)).toBe('#dbd2eb')
  // Endpoint hover: on-primary @8% over primary — the same formula the
  // retired style probe recorded on the button (rgb(115,94,171)).
  expect(blend('#6750a4', '#ffffff', 0.08)).toBe('#735eab')
  // Plain cell hover: on-surface-variant @8% over the transparent cell.
  expect(withAlpha('#49454f', 0.08)).toBe('#49454f14')
  // Disabled labels: on-surface @0.38 (alpha byte 0x61, the menu test's
  // constant); disabled selected endpoint: primary circle + on-primary
  // label @0.38.
  expect(withAlpha('#1d1b20', 0.38)).toBe('#1d1b2061')
  expect(withAlpha('#6750a4', 0.38)).toBe('#6750a461')
  expect(withAlpha('#ffffff', 0.38)).toBe('#ffffff61')
})

test('pure math: the 48dp target lifts the 40dp cell vertically only', () => {
  // hitSlopForTarget(40, 40) = 4 → the DayCell slop is {top:4, bottom:4}
  // (a symmetric slop would steal the flush neighbors' 4px strips).
  expect(hitSlopForTarget(40, 40)).toBe(4)
})

test('a11y: day labels carry the full date, the range role hint and \', today\'; weekday headers are labeled', async () => {
  // The root fixture's fx-range mount, clock pinned to June 15 2025 so
  // todayISO() (the initial month + the today suffix) is deterministic.
  // The library fixture stacks every family; the range section sits far below the default window,
  // and a press only reaches what the window shows.
  const app = await open('../../fixtures/library.tsx', {
    clock: { time: JUNE_15_2025 },
    height: 3000,
  })
  expect(app.texts()).toContain('Range: none → none')
  // Weekday headers: the full weekday names label the columnheader cells.
  expect(app.shows('label:Sunday')).toBe(true)
  expect(app.shows('label:Thursday')).toBe(true)
  // The grid tree: grid → columnheader/row, and the day cells are buttons.
  expect(app.shows('role:grid')).toBe(true)
  expect(app.shows('role:columnheader[Sunday]')).toBe(true)
  expect(app.shows('role:columnheader[Thursday]')).toBe(true)
  expect(app.shows('role:button[June 15, 2025, today]')).toBe(true)
  // POSITIVE CONTROL first (checkbox false-pass precedent): the enabled
  // today reports — the press fires the machine and the caption moves.
  await app.press('id:fx-range-day-2025-06-15')
  await app.waitFor('text:Range: 2025-06-15 → none')
  // Today + start: androidx's description stack appends ', today'.
  expect(app.shows('label:June 15, 2025, start of selected range, today')).toBe(true)
  expect(app.shows('role:button[June 15, 2025, start of selected range, today]')).toBe(true)
  // Complete a range in November 2026 (the preset re-anchors December). The
  // month/year header is now the a11y table's two BUTTONS
  // (date-pickers/accessibility.md §Labeling elements "Month and year
  // dropdowns | “{label}” | Button"), so the shown month is read off the
  // month button's own text — a contract update for the new shape, not a
  // weakened assertion.
  await app.press('id:fx-range-preset')
  await app.waitFor('id:fx-range-month >> text:December')
  await app.press('id:fx-range-prev')
  await app.waitFor('id:fx-range-month >> text:November')
  await app.press('id:fx-range-day-2026-11-05')
  await app.waitFor('text:Range: 2026-11-05 → none')
  await app.press('id:fx-range-day-2026-11-20')
  await app.waitFor('text:Range: 2026-11-05 → 2026-11-20')
  // Endpoints and the in-between band carry their range roles (an
  // in-range day that is not today carries no today suffix).
  expect(app.shows('label:November 5, 2026, start of selected range')).toBe(true)
  expect(app.shows('label:November 20, 2026, end of selected range')).toBe(true)
  expect(app.shows('label:November 12, 2026, in selected range')).toBe(true)
})
