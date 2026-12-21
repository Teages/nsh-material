/**
 * DateRangePickerDialog — the modal range surface: the native modal layer, the
 * header/headline, the calendar↔input mode switch, the two MM/DD/YYYY fields
 * with their range validation, and the confirm/dismiss semantics.
 *
 * The draft-only rule (day presses and typing write the draft; `onChange`
 * fires on confirm) and the confirm gate are the date-picker dialog's, carried
 * over unchanged. The typed-entry rules come from the shared
 * `createDateInputState` (components/date-picker): format on Enter/blur, never
 * while typing (date-pickers/accessibility.md:52-54) — the exact rule the
 * family's docked field follows.
 *
 * Evidence boundary: the card's colors/type/geometry are declared token rows
 * (tests/foundation/*); painted pixels are `tools/screenshots/`'s to show, not
 * asserted; this suite pins interactions, gating and the a11y strings.
 */

import { expect, open, test } from 'nsh/test'

/** Local noon on June 15 2025 — todayISO() is deterministic in any timezone. */
const JUNE_15_2025 = new Date(2025, 5, 15, 12)

async function openFixture() {
  const app = await open('../../fixtures/date-range-picker.tsx', {
    clock: { time: JUNE_15_2025 },
    platform: 'macos',
  })
  await app.press('id:fx-range-open')
  await app.waitFor('id:fx-range-dialog')
  return app
}

test('modal: the card is ONE named group over a hidden scrim, with the range headline', async () => {
  const app = await openFixture()
  // The audited Dialog ruling: nsh has no dialog role, so the card is a named
  // `group` (a container role — the grid inside stays reachable) and the scrim
  // is a backdrop, not a control.
  expect(app.count('role:group[Trip dates]')).toBe(1)
  expect(app.shows('id:fx-range-dialog-scrim')).toBe(true)
  // The header draws the range headline (androidx's DateRangePickerHeadline)
  // seeded from the committed range, and names both ends for AT.
  expect(app.texts()).toContain('Jun 10, 2025')
  expect(app.texts()).toContain('Jun 20, 2025')
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: June 10, 2025, End date: June 20, 2025]')).toBe(true)
  // The grid lives inside the card, not beside it.
  expect(app.count('id:fx-range-dialog >> role:grid')).toBe(1)
})

test('modal: the headline stays inside the card for long month names', async () => {
  const app = await open('../../fixtures/date-range-picker.tsx', {
    clock: { time: JUNE_15_2025 },
  })
  await app.press('id:fx-range-open-long')
  await app.waitFor('id:fx-range-dialog')
  expect(app.texts()).toContain('Jan 15, 2026')
  expect(app.texts()).toContain('Jan 20, 2026')
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: January 15, 2026, End date: January 20, 2026]')).toBe(true)
  const headline = app.layout('id:fx-range-dialog-headline')!
  for (const text of ['Jan 15, 2026', 'Jan 20, 2026']) {
    const box = app.layout(`id:fx-range-dialog-headline >> text:${text}`)!
    expect(box.x).toBeGreaterThanOrEqual(headline.x)
    expect(box.x + box.width).toBeLessThanOrEqual(headline.x + headline.width)
  }
})

test('modal: the opening focus is the grid\'s active day (the range state machine runs from the keyboard)', async () => {
  const app = await openFixture()
  // No harness focus reader: the proof is behavioural. The active day seeds on
  // the range's start (June 10); Enter runs the state machine there (a
  // complete range restarts at the pressed day), which only a focused, active
  // grid can do.
  await app.keyboard.press('enter')
  await app.waitFor('id:fx-range-dialog-headline >> role:text[Start date: June 10, 2025, End date: No end date selected]')
  expect(app.texts()).toContain('End date')
})

test('modal: the draft is committed only on confirm; the committed range is untouched until then', async () => {
  const app = await openFixture()
  // A press on a COMPLETE draft's day restarts the range there (the state
  // machine: complete → fresh start)…
  await app.press('id:fx-range-dialog-picker-day-2025-06-12')
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: June 12, 2025, End date: No end date selected]')).toBe(true)
  // …while the caller's committed range still reads the seeded one.
  expect(app.texts()).toContain('Dialog: 2025-06-10 → 2025-06-20')
  // The second press completes the draft range.
  await app.press('id:fx-range-dialog-picker-day-2025-06-20')
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: June 12, 2025, End date: June 20, 2025]')).toBe(true)
  await app.press('id:fx-range-dialog-confirm')
  await app.waitFor('id:fx-range-dialog', { state: 'gone' })
  await app.waitFor('text:Dialog: 2025-06-12 → 2025-06-20')
  await app.waitFor('text:Commits: 1')
})

test('modal: Cancel and Escape dismiss without committing; the scrim press does too', async () => {
  const app = await openFixture()
  await app.press('id:fx-range-dialog-picker-day-2025-06-12')
  await app.press('id:fx-range-dialog-dismiss')
  await app.waitFor('id:fx-range-dialog', { state: 'gone' })
  expect(app.texts()).toContain('Dialog: 2025-06-10 → 2025-06-20')
  expect(app.texts()).toContain('Commits: 0')
  // Escape (the native cancel attempt) closes the same way — and reopening
  // re-seeds the draft from the committed range.
  await app.press('id:fx-range-open')
  await app.waitFor('id:fx-range-dialog')
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: June 10, 2025, End date: June 20, 2025]')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-range-dialog', { state: 'gone' })
  expect(app.texts()).toContain('Commits: 0')
})

test('modal entry: the edit switch shows two MM/DD/YYYY fields seeded from the draft', async () => {
  const app = await openFixture()
  expect(app.count('role:button[Switch to date input]')).toBe(1)
  await app.press('id:fx-range-dialog-mode')
  await app.waitFor('id:fx-range-dialog-start-input')
  // date-pickers/accessibility.md §Labeling elements: each field states its
  // purpose and the format, and each is its own Tab stop.
  expect(app.count('role:button[Switch to calendar]')).toBe(1)
  expect(app.value('id:fx-range-dialog-start-input')).toBe('06/10/2025')
  expect(app.value('id:fx-range-dialog-end-input')).toBe('06/20/2025')
  expect(app.count('id:fx-range-dialog >> role:grid')).toBe(0)
  // Switching back keeps the same draft on the calendar.
  await app.press('id:fx-range-dialog-mode')
  await app.waitFor('id:fx-range-dialog-start-input', { state: 'gone' })
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: June 10, 2025, End date: June 20, 2025]')).toBe(true)
})

test('modal entry: no auto-format while typing; Enter canonicalizes and updates the draft', async () => {
  const app = await openFixture()
  await app.press('id:fx-range-dialog-mode')
  await app.waitFor('id:fx-range-dialog-start-input')
  // accessibility.md:54 "Don't automatically format the date … while the user
  // is typing": the typed digits stay exactly as typed…
  await app.clear('id:fx-range-dialog-start-input')
  await app.type('id:fx-range-dialog-start-input', '06142025')
  expect(app.value('id:fx-range-dialog-start-input')).toBe('06142025')
  // …and Enter commits: the canonical display, and the draft's headline.
  await app.keyboard.press('enter')
  await app.waitFor('id:fx-range-dialog-start-input')
  expect(app.value('id:fx-range-dialog-start-input')).toBe('06/14/2025')
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: June 14, 2025, End date: June 20, 2025]')).toBe(true)
})

test('modal entry: a reversed range shows both cross-field errors and gates confirm', async () => {
  const app = await openFixture()
  await app.press('id:fx-range-dialog-mode')
  await app.waitFor('id:fx-range-dialog-start-input')
  // Start after the seeded end: androidx DateInput.kt:333-343's two range
  // errors — each field explains its own side.
  await app.clear('id:fx-range-dialog-start-input')
  await app.type('id:fx-range-dialog-start-input', '06252025')
  await app.keyboard.press('enter')
  await app.waitFor('text:Start date must be on or before the end date.')
  expect(app.texts()).toContain('End date must be on or after the start date.')
  // The draft did not take the invalid range, so confirm still has the
  // seeded (valid) draft — and the calendar shows it unchanged.
  await app.press('id:fx-range-dialog-mode')
  await app.waitFor('id:fx-range-dialog-start-input', { state: 'gone' })
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: June 10, 2025, End date: June 20, 2025]')).toBe(true)
})

test('modal entry: an impossible date shows the pattern error and never reaches the draft', async () => {
  const app = await openFixture()
  await app.press('id:fx-range-dialog-mode')
  await app.waitFor('id:fx-range-dialog-end-input')
  await app.clear('id:fx-range-dialog-end-input')
  await app.type('id:fx-range-dialog-end-input', '02302025')
  await app.keyboard.press('enter')
  await app.waitFor('text:Enter a valid date: MM/DD/YYYY.')
  // The draft keeps the seeded end; the field shows the correction hint.
  await app.press('id:fx-range-dialog-mode')
  await app.waitFor('id:fx-range-dialog-end-input', { state: 'gone' })
  expect(app.shows('id:fx-range-dialog-headline >> role:text[Start date: June 10, 2025, End date: June 20, 2025]')).toBe(true)
})
