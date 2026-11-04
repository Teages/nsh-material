/**
 * Cross-family integration: TimeInput / TimePickerDialog drafting, gating and
 * reseeding through the shared library fixture (moved from the former monolithic library.test.tsx).
 */

import { expect, open, test } from 'nsh/test'

// --- Time pickers (TimeInput / TimePickerDialog) -----------------------------
//
// The time input keeps free text buffers per field (digits only, normalized
// on blur), so the tests drive the CURRENT visible buffers: `app.type`
// appends and `app.clear` empties (both fire the component's onChange per
// keystroke), `app.value` reads a buffer back. Typing into the other field
// BLURS the first, and blur normalizes — the 12h test leans on that. A
// button press does not blur (the headless host only moves focus on
// keyboard steps), which the dialog tests rely on to keep an invalid
// buffer sitting in its field across a segment press.

test('time input steps exactly one minute with hostile minuteStep values', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {} })
  expect(app.texts()).toContain('Time: none · Valid: yes · Step: default')
  // NaN step: the clamp policy takes it to 1 — the stepper moves exactly
  // one minute and nothing formats a "NaN:NaN" draft.
  await app.press('id:fx-time-step-nan')
  await app.waitFor('text:Time: none · Valid: yes · Step: NaN')
  await app.press('id:fx-timeinput-step-up')
  await app.waitFor('text:Time: 00:01 · Valid: yes · Step: NaN')
  expect(app.value('id:fx-timeinput-hour')).toBe('00')
  expect(app.value('id:fx-timeinput-minute')).toBe('01')
  // Infinity step: same clamp — one minute back down.
  await app.press('id:fx-time-step-inf')
  await app.press('id:fx-timeinput-step-down')
  await app.waitFor('text:Time: 00:00 · Valid: yes · Step: Infinity')
  // No prop at all: the default step of 1.
  await app.press('id:fx-time-step-default')
  await app.press('id:fx-timeinput-step-up')
  await app.waitFor('text:Time: 00:01 · Valid: yes · Step: default')
  // No NaN ever reached a buffer, a draft or a caption.
  expect(app.texts().every(t => !t.includes('NaN:NaN'))).toBe(true)
})

test('time dialog: the 12h face gates confirm on the visible hour and revalidates', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {} })
  await app.press('id:fx-timedialog-open')
  await app.waitFor('id:fx-timedialog')
  await app.waitFor('text:No time selected')
  // Flip the dialog to the 12h clock while it is open (the floating knob);
  // the inner input re-seeds (still empty here) and its range hint swaps.
  await app.press('id:fx-timedialog-variant')
  // "13" parses on a 24h clock but not on the 12h face: invalid — confirm
  // disables and the 12h range hint explains why.
  await app.type('id:fx-timedialog-input-hour', '13')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(false)
  await app.waitFor('text:Enter a valid time: hour 1–12, minute 0–59.')
  // Clearing the hour back to empty is the VALID-EMPTY state: confirm
  // re-enables (a clear is a legitimate commit).
  await app.clear('id:fx-timedialog-input-hour')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(true)
  // "0" is out of the 12h face too (it means 12 only once blur normalizes).
  await app.type('id:fx-timedialog-input-hour', '0')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(false)
  // An AM/PM press must not leave a stale verdict: the buffers are
  // revalidated and confirm STAYS disabled (pressing does not blur, so the
  // invalid "0" buffer is still sitting in the hour field).
  await app.press('id:fx-timedialog-input-ampm-AM')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(false)
  // Finishing the pair revalidates — and typing into the minute blurs the
  // hour first, normalizing "0" into the face's 12: 12 + 30 AM is valid.
  await app.type('id:fx-timedialog-input-minute', '30')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(true)
  expect(app.value('id:fx-timedialog-input-hour')).toBe('12')
  // PM flips the half-day: the draft reads 12:30 and confirm commits it.
  await app.press('id:fx-timedialog-input-ampm-PM')
  await app.waitFor('text:12:30 · 12:30 PM')
  await app.press('id:fx-timedialog-confirm')
  await app.waitFor('text:Time committed: 12:30')
  // The close plays the exit animation out before the dialog unmounts.
  await app.waitFor('id:fx-timedialog', { state: 'gone' })
})

test('time dialog: an out-of-range minute disables confirm over the stale draft', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {} })
  // Seed the committed value while the dialog is closed; opening drafts it.
  await app.press('id:fx-timedialog-seed')
  await app.press('id:fx-timedialog-open')
  await app.waitFor('id:fx-timedialog')
  await app.waitFor('text:09:05 · 9:05 AM')
  // Clearing the minute is a half-filled pair — invalid, confirm disables
  // (and the clear semantics emptied the draft).
  await app.clear('id:fx-timedialog-input-minute')
  await app.waitFor('text:No time selected')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(false)
  // Typing "6" commits "09:06", then "0" turns the buffer into "60" —
  // garbage. The draft keeps showing 09:06 while confirm is disabled: the
  // stale text the user sees can never be what a confirm commits.
  await app.type('id:fx-timedialog-input-minute', '60')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(false)
  expect(app.texts()).toContain('09:06 · 9:06 AM')
  // Back to legal minutes: 59 and the zero-padded 05 both re-enable.
  await app.clear('id:fx-timedialog-input-minute')
  await app.type('id:fx-timedialog-input-minute', '59')
  await app.waitFor('text:09:59 · 9:59 AM')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(true)
  await app.clear('id:fx-timedialog-input-minute')
  await app.type('id:fx-timedialog-input-minute', '05')
  expect(app.value('id:fx-timedialog-input-minute')).toBe('05')
  await app.waitFor('text:09:05 · 9:05 AM')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(true)
  await app.press('id:fx-timedialog-confirm')
  await app.waitFor('text:Time committed: 09:05')
})

test('time dialog: a half-filled pair disables confirm until a quick pick reseeds', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {} })
  await app.press('id:fx-timedialog-open')
  await app.waitFor('id:fx-timedialog')
  // A parsing hour over an empty minute is HALF-FILLED — invalid even
  // though the hour itself is legal.
  await app.type('id:fx-timedialog-input-hour', '09')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(false)
  await app.waitFor('text:Enter a valid time: hour 0–23, minute 0–59.')
  // A quick pick changes the draft, so the buffers re-seed and revalidate:
  // confirm re-enables and commits exactly the picked time.
  await app.press('id:fx-timedialog-1200')
  await app.waitFor('text:12:00 · 12:00 PM')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(true)
  await app.press('id:fx-timedialog-confirm')
  await app.waitFor('text:Time committed: 12:00')
})

test('an external value change mid-edit reseeds the buffers and recomputes validity', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {} })
  // Half-filled hour: the clear semantics already emitted undefined, so
  // the echo reads none-and-invalid.
  await app.type('id:fx-timeinput-hour', '2')
  await app.waitFor('text:Time: none · Valid: no · Step: default')
  expect(app.value('id:fx-timeinput-hour')).toBe('2')
  // The parent sets a new controlled value behind the editing buffers:
  // they re-seed from it and validity recomputes to valid.
  await app.press('id:fx-time-preset')
  await app.waitFor('text:Time: 09:05 · Valid: yes · Step: default')
  expect(app.value('id:fx-timeinput-hour')).toBe('09')
  expect(app.value('id:fx-timeinput-minute')).toBe('05')
})

test('a disabled time input refuses typing and stepper presses', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {} })
  expect(app.texts()).toContain('Frozen time: 09:05 · 0')
  expect(app.enabled('id:fx-timedisabled-hour')).toBe(false)
  // The fields are not editable and the steppers refuse presses — nothing
  // can move the value or bump the change counter.
  await expect(() => app.type('id:fx-timedisabled-hour', '7')).rejects.toThrow()
  await expect(() => app.press('id:fx-timedisabled-step-up')).rejects.toThrow()
  expect(app.value('id:fx-timedisabled-hour')).toBe('09')
  expect(app.texts()).toContain('Frozen time: 09:05 · 0')
})

test('dismissing an invalid time dialog commits nothing; reopen reseeds the original', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {} })
  await app.press('id:fx-timedialog-open')
  await app.waitFor('id:fx-timedialog')
  // Sit on an invalid hour buffer ("25"): confirm is disabled, and Escape
  // (bound while:"always") dismisses without committing — the committed
  // caption never moves.
  await app.type('id:fx-timedialog-input-hour', '25')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(false)
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-timedialog', { state: 'gone' })
  expect(app.texts()).toContain('Time committed: none')
  // Reopen: the draft seeds from the ORIGINAL controlled value (none —
  // empty buffers, valid-empty), so confirm is enabled again.
  await app.press('id:fx-timedialog-open')
  await app.waitFor('id:fx-timedialog')
  await app.waitFor('text:No time selected')
  expect(app.value('id:fx-timedialog-input-hour')).toBe('')
  expect(app.enabled('id:fx-timedialog-confirm')).toBe(true)
})

test('time input override: the timeInput namespace reaches real spans and the field geometry', async () => {
  const app = await open('../../../playground/tests/fixtures/time-picker-override.tsx', { clock: {} })
  await app.clock.runFor(300)
  // The spec defaults: label-medium on-surface-variant headline, title-medium
  // tertiary-container segment, the 72dp field.
  expect(app.spanStyle('id:tpo-default >> text:Choose time').color).toBe('#49454fff')
  expect(app.spanStyle('id:tpo-default-ampm-AM >> text:AM').color).toBe('#633b48ff')
  expect(app.spanStyle('id:tpo-default-ampm-AM >> text:AM').fontSize).toBe(16)
  await app.waitFor('text:geometry default 216x137')
  // The overriding provider: BOTH the Text colors and the DERIVED type rows
  // follow the overridden leaves, and the REAL field width reaches layout
  // (the 24h row is 96+24+96 → 120+24+120). The height leaf is also
  // overridden to 88 (the probe reads it), but the headless row's measured
  // height is dominated by the display-large separator line box, so the
  // height is NOT asserted as a frame — only its token read is.
  expect(app.spanStyle('id:tpo-override >> text:Choose time').color).toBe('#00ff00ff')
  expect(app.spanStyle('id:tpo-override-ampm-AM >> text:AM').color).toBe('#ff00ffff')
  expect(app.spanStyle('id:tpo-override-ampm-AM >> text:AM').fontSize).toBe(19)
  expect(app.texts()).toContain('88')
  expect(app.texts()).toContain('19')
  // The focused field consumes a theme-assigned focus.indicator ring through
  // the shared helper (the pinned sys defaults are null = no ring).
  expect(app.texts()).toContain('3/#00ffffff/2')
  await app.waitFor('text:geometry override 264x137')
})
