/**
 * Headless tests for the MD3 Expressive interactive components.
 *
 * Each test opens `../playground/fixtures/library.tsx` (relative to this
 * file — `open` resolves entries against the test file, so `nsh test`
 * works from the repo root), drives one component with `fx-*` test IDs
 * and asserts the controlled state the fixture echoes into caption
 * texts.
 *
 * SCOPE — this suite keeps only coverage the per-family suites do not
 * duplicate: the date/time picker boundaries, the snackbar host's queue
 * timing and unmount silence, the Escape-closes-only-the-top-overlay
 * stacking rule, the slider gesture-direction/keyboard/non-zero-min
 * behaviors, the child-driven tri-state recompute, and the rich tooltip's
 * mid-show policy flips. Plain toggles, echoes and open/close round-trips
 * live with their families (src/*.test.tsx).
 */

import { expect, open, test } from "nsh/test";

// --- Slider -----------------------------------------------------------------
//
// The family suite (tests/components/slider/slider.test.tsx) pins tap-seek, clamp-drag
// reporting, step-grid snapping on a divisible range, disabled gating and
// range-crossing. What only THIS fixture has: a non-zero min with a step
// grid that overruns the max, the gesture-claim direction rules, and the
// keyboard walk (the headless API cannot SET focus, so the keyboard tests
// need this fixture's tab order; see the Keyboard section below).

//
// `app.drag` lands the finger at the view's middle (the track is 358pt
// wide in the fixture: 390 − 2×16 padding), so a drag's grant seeks to the
// middle first and the moves continue from there. The captions echo the
// controlled value after every seek.

const TRACK = 358; // fixture track width in points
const HALF = TRACK / 2; // the drag's landing point, and 50% of every range

const pointsFor = (fraction: number) => Math.round(fraction * TRACK) - HALF;

test("slider with a non-zero min snaps to the last in-range step", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  expect(app.texts()).toContain("Offset: 20");
  // 20–80 by 7: 20, 27, … 76 are in range; the step grid's next value (83)
  // is not, so a seek to the very end reports 76 — the nearest step to 80
  // within the range — and never 80 or 83.
  await app.drag("id:fx-slider-offset", { x: pointsFor(1) });
  await app.waitFor("text:Offset: 76");
  // And a drag to the start edge reports the min itself.
  await app.drag("id:fx-slider-offset", { x: -TRACK });
  await app.waitFor("text:Offset: 20");
});

test("a mostly vertical drag starting on the slider never seeks", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  expect(app.texts()).toContain("Drag: 0");
  // 4pt across is under the 6pt claim threshold and 160pt down is far from
  // horizontal intent: the slider must not claim, so nothing seeks — the
  // surrounding Scroll scrolls the page instead.
  await app.drag("id:fx-slider-drag", { x: 4, y: 160 });
  expect(app.texts()).toContain("Drag: 0");
  // 8pt across clears the threshold but is still vertically dominated:
  // dominance decides, not the threshold alone.
  await app.drag("id:fx-slider-drag", { x: 8, y: 160 });
  expect(app.texts()).toContain("Drag: 0");
});

test("a drag with horizontal intent claims and follows", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  expect(app.texts()).toContain("Drag: 0");
  // 40pt right vs 8pt down: horizontal intent dominates, the slider claims
  // and keeps the touch. The grant (the first claim) seeks to where the
  // finger then is — the view's middle, 50 — and the moves continue from
  // there: 50 + 40/358·100 = 61.2 → the nearest step of 5 is 60.
  await app.drag("id:fx-slider-drag", { x: 40, y: 8 });
  await app.waitFor("text:Drag: 60");
});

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

const JUNE_15_2025 = new Date(2025, 5, 15, 12); // local noon, pinned clock

test("invalid value strings render as no selection without crashing", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  expect(app.texts()).toContain("Date: none");
  // "2023-02-29" (impossible day — JS would auto-roll it to March 1st):
  // the caption, normalized through the library's parseISODate, reads none,
  // and the shown month falls back to today's (June 2025) — NOT to the
  // garbage's February 2023. The wait itself proves the re-render with a
  // garbage value did not crash.
  await app.press("id:fx-datepicker-invalid");
  await app.waitFor("text:June 2025");
  expect(app.texts()).toContain("Date: none");
  expect(app.texts()).not.toContain("February 2023");
  // "2024-13-01" (impossible month — JS would roll it into 2025): same
  // contract — garbage in, no selection out.
  await app.press("id:fx-datepicker-badmonth");
  expect(app.texts()).toContain("Date: none");
  // The picker keeps working after the garbage: a real day press selects.
  await app.press("id:fx-datepicker-day-2025-06-15");
  await app.waitFor("text:Date: 2025-06-15 · June 15, 2025");
});

test("month navigation rolls over the year and preserves the selection", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  // June 2025 → next ×6 → December 2025 → next → January 2026 (rollover).
  for (let i = 0; i < 6; i++) await app.press("id:fx-datepicker-next");
  await app.waitFor("text:December 2025");
  await app.press("id:fx-datepicker-next");
  await app.waitFor("text:January 2026");
  // …and back across the boundary.
  await app.press("id:fx-datepicker-prev");
  await app.waitFor("text:December 2025");
  // Navigation never touches the selection: none was made, none reported.
  expect(app.texts()).toContain("Date: none");
  // A selection made in December survives navigating away and back.
  await app.press("id:fx-datepicker-day-2025-12-15");
  await app.waitFor("text:Date: 2025-12-15 · December 15, 2025");
  await app.press("id:fx-datepicker-next");
  await app.waitFor("text:January 2026");
  await app.press("id:fx-datepicker-prev");
  await app.waitFor("text:December 2025");
  expect(app.texts()).toContain("Date: 2025-12-15 · December 15, 2025");
});

test("a tightened min clamps the shown month and gates its days", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  await app.press("id:fx-datepicker-day-2025-06-15");
  await app.waitFor("text:Date: 2025-06-15 · June 15, 2025");
  // Tighten min to 2025-08-01 mid-session: the shown month must jump from
  // June to August (the same clamp the initial month gets), and the stale
  // June day leaves the grid. The CONTROLLED value keeps being reported —
  // the picker owns the shown month and day gating, never the value; the
  // caller decides what to do with an out-of-range selection.
  await app.press("id:fx-datepicker-tighten");
  await app.waitFor("text:August 2025");
  expect(app.texts()).toContain("Date: 2025-06-15 · June 15, 2025");
  expect(app.shows("id:fx-datepicker-day-2025-06-15")).toBe(false);
  // At the min month the prev chevron is disabled.
  expect(app.enabled("id:fx-datepicker-prev")).toBe(false);
  // Days of the clamped month select normally.
  await app.press("id:fx-datepicker-day-2025-08-15");
  await app.waitFor("text:Date: 2025-08-15 · August 15, 2025");
});

test("min/max boundary days are inert; navigation clamps at both ends", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  // Picker B (min 2024-12-15, max 2025-01-15) opens CLAMPED: today (June
  // 2025) lies past its max, so the initial shown month is the MAX month —
  // the initial month honors the boundaries from both sides.
  await app.waitFor("text:January 2025");
  // At the max month next is disabled, and the day after max is inert.
  expect(app.enabled("id:fx-datemin-next")).toBe(false);
  expect(app.enabled("id:fx-datemin-day-2025-01-20")).toBe(false);
  await expect(() => app.press("id:fx-datemin-day-2025-01-20")).rejects.toThrow();
  expect(app.texts()).toContain("Picked: none");
  // The max day itself selects.
  await app.press("id:fx-datemin-day-2025-01-15");
  await app.waitFor("text:Picked: 2025-01-15");
  // Prev reaches the min month and stops there: prev disables and the
  // month stays put.
  await app.press("id:fx-datemin-prev");
  await app.waitFor("text:December 2024");
  expect(app.enabled("id:fx-datemin-prev")).toBe(false);
  await expect(() => app.press("id:fx-datemin-prev")).rejects.toThrow();
  expect(app.texts()).toContain("December 2024");
  // The day before min cannot be picked; the min day itself can.
  expect(app.enabled("id:fx-datemin-day-2024-12-14")).toBe(false);
  await expect(() => app.press("id:fx-datemin-day-2024-12-14")).rejects.toThrow();
  expect(app.texts()).toContain("Picked: 2025-01-15");
  await app.press("id:fx-datemin-day-2024-12-15");
  await app.waitFor("text:Picked: 2024-12-15");
  // A disabledDates entry is inert as well.
  expect(app.enabled("id:fx-datemin-day-2024-12-25")).toBe(false);
  await expect(() => app.press("id:fx-datemin-day-2024-12-25")).rejects.toThrow();
  expect(app.texts()).toContain("Picked: 2024-12-15");
});

test("dialog confirm commits the draft and reopening re-seeds it", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  await app.press("id:fx-datedialog-open");
  await app.waitFor("id:fx-datedialog");
  await app.waitFor("text:No date selected");
  // Draft-only: picking updates the draft, not the committed caption.
  await app.press("id:fx-datedialog-picker-day-2025-06-15");
  await app.waitFor("text:June 15, 2025");
  expect(app.texts()).toContain("Committed: none");
  // Confirm commits via onChange and closes (the fixture closes there).
  await app.press("id:fx-datedialog-confirm");
  await app.waitFor("text:Committed: 2025-06-15");
  // The close plays the exit animation out before the dialog unmounts.
  await app.waitFor("id:fx-datedialog", { state: "gone" });
  // Reopen: the draft re-seeds from the committed value.
  await app.press("id:fx-datedialog-open");
  await app.waitFor("id:fx-datedialog");
  await app.waitFor("text:June 15, 2025");
  await app.press("id:fx-datedialog-picker-day-2025-06-20");
  await app.waitFor("text:June 20, 2025");
  await app.press("id:fx-datedialog-confirm");
  await app.waitFor("text:Committed: 2025-06-20");
});

test("dialog: garbage value seeds no draft; confirm then commits a clear", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  // Feed the committed value garbage while the dialog is closed.
  await app.press("id:fx-datedialog-invalid");
  await app.press("id:fx-datedialog-open");
  await app.waitFor("id:fx-datedialog");
  // Seeding normalized "2023-02-29" to undefined — there is no draft.
  await app.waitFor("text:No date selected");
  // An undefined draft is a legitimate CLEAR, not an invalid one: confirm
  // stays enabled and its press runs the whole commit path (which closes
  // the dialog here) — the caption was already none, so closing IS the
  // observable proof the commit ran.
  expect(app.enabled("id:fx-datedialog-confirm")).toBe(true);
  await app.press("id:fx-datedialog-confirm");
  await app.waitFor("text:Committed: none");
  // The close plays the exit animation out before the dialog unmounts.
  await app.waitFor("id:fx-datedialog", { state: "gone" });
});

test("dialog: a boundary update that invalidates the draft disables confirm", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  await app.press("id:fx-datedialog-open");
  await app.waitFor("id:fx-datedialog");
  await app.press("id:fx-datedialog-picker-day-2025-06-15");
  await app.waitFor("text:June 15, 2025");
  // Tighten min to 2025-08-01 while the dialog is open (the knob floats
  // above the z-50 scrim): the dialog grid clamps to August 2025 and the
  // June draft is now out of range.
  await app.press("id:fx-datedialog-tighten");
  await app.waitFor("text:August 2025");
  // The draft is kept (still shown, NOT committed).
  expect(app.texts()).toContain("June 15, 2025");
  // Confirm disables and cannot be pressed: nothing commits, the dialog
  // stays open for a re-pick or a dismiss. (The in-commit guard behind
  // this button is defense in depth — not reachable through the UI once
  // the button disables.)
  expect(app.enabled("id:fx-datedialog-confirm")).toBe(false);
  await expect(() => app.press("id:fx-datedialog-confirm")).rejects.toThrow();
  expect(app.texts()).toContain("Committed: none");
  expect(app.shows("id:fx-datedialog")).toBe(true);
});

// --- DateRangePicker ---------------------------------------------------------
//
// Same boundary notes as the single-date suite above; the range state
// machine under test is the one documented in ./date-range-picker's header.
// All range tests pin the manual clock to JUNE_15_2025 so todayISO() (the
// no-selection anchor month) is deterministic.

test("range selection completes across a month boundary", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  expect(app.texts()).toContain("Range: none → none");
  // Seed near the boundary: the preset is a CONTROLLED range — the caption
  // reflects it and the shown month jumps to its end's month.
  await app.press("id:fx-range-preset");
  await app.waitFor("text:Range: 2026-12-24 → 2026-12-31");
  await app.waitFor("text:December 2026");
  // A press on a complete range starts a fresh selection: back one month,
  // start in November, then complete in December.
  await app.press("id:fx-range-prev");
  await app.waitFor("text:November 2026");
  await app.press("id:fx-range-day-2026-11-05");
  await app.waitFor("text:Range: 2026-11-05 → none");
  await app.press("id:fx-range-next");
  await app.waitFor("text:December 2026");
  await app.press("id:fx-range-day-2026-12-20");
  await app.waitFor("text:Range: 2026-11-05 → 2026-12-20");
});

test("range selection completes across the year boundary", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  await app.press("id:fx-range-preset");
  await app.waitFor("text:December 2026");
  // Start late in December 2026 (fresh selection; the preset is discarded).
  await app.press("id:fx-range-day-2026-12-28");
  await app.waitFor("text:Range: 2026-12-28 → none");
  // Next rolls December→January AND 2026→2027; completing there yields a
  // range whose endpoints live in different years.
  await app.press("id:fx-range-next");
  await app.waitFor("text:January 2027");
  await app.press("id:fx-range-day-2027-01-03");
  await app.waitFor("text:Range: 2026-12-28 → 2027-01-03");
});

test("same-day press clears; a completed range restarts fresh", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  await app.press("id:fx-range-preset");
  await app.waitFor("text:December 2026");
  await app.press("id:fx-range-prev");
  await app.waitFor("text:November 2026");
  // Start, then the SAME day again (no end yet): clears the selection —
  // and with no range left the picker re-anchors on today (June 2025 on
  // the pinned clock), so November must be navigated back into afterwards.
  await app.press("id:fx-range-day-2026-11-05");
  await app.waitFor("text:Range: 2026-11-05 → none");
  await app.press("id:fx-range-day-2026-11-05");
  await app.waitFor("text:Range: none → none");
  // Complete a range… (the preset re-anchors onto December 2026 first)
  await app.press("id:fx-range-preset");
  await app.waitFor("text:Range: 2026-12-24 → 2026-12-31");
  await app.press("id:fx-range-prev");
  await app.waitFor("text:November 2026");
  await app.press("id:fx-range-day-2026-11-05");
  await app.waitFor("text:Range: 2026-11-05 → none");
  await app.press("id:fx-range-day-2026-11-20");
  await app.waitFor("text:Range: 2026-11-05 → 2026-11-20");
  // …then press a NEW day: that starts a FRESH selection (not an end, not
  // a clear) — the old endpoints are gone from the caption.
  await app.press("id:fx-range-day-2026-11-08");
  await app.waitFor("text:Range: 2026-11-08 → none");
});

test("range min/max block new endpoint presses but keep the committed start", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  await app.press("id:fx-range-preset");
  await app.waitFor("text:December 2026");
  await app.press("id:fx-range-prev");
  await app.waitFor("text:November 2026");
  // Candidate start, chosen while unconstrained.
  await app.press("id:fx-range-day-2026-11-05");
  await app.waitFor("text:Range: 2026-11-05 → none");
  // min AFTER the candidate start: the committed start stays reported…
  await app.press("id:fx-range-min");
  expect(app.texts()).toContain("Range: 2026-11-05 → none");
  // …but a day before min is inert as a new endpoint (a restart would be).
  expect(app.enabled("id:fx-range-day-2026-11-04")).toBe(false);
  await expect(() => app.press("id:fx-range-day-2026-11-04")).rejects.toThrow();
  // max BEFORE the candidate end: pressing past max changes nothing —
  // the selection is still just the start.
  await app.press("id:fx-range-max");
  expect(app.enabled("id:fx-range-day-2026-11-25")).toBe(false);
  await expect(() => app.press("id:fx-range-day-2026-11-25")).rejects.toThrow();
  expect(app.texts()).toContain("Range: 2026-11-05 → none");
  // A day inside [min, max] still completes the range — constraints gate
  // new presses, not the committed start (./date-range-picker DECISION).
  await app.press("id:fx-range-day-2026-11-18");
  await app.waitFor("text:Range: 2026-11-05 → 2026-11-18");
});

test("an externally controlled range update re-anchors the picker", async () => {
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  expect(app.texts()).toContain("Range: none → none");
  // The parent sets BOTH endpoints from outside: the caption reflects the
  // new controlled range, and the shown month jumps from today's (June
  // 2025 on the pinned clock) to the new range's end month.
  await app.press("id:fx-range-preset");
  await app.waitFor("text:Range: 2026-12-24 → 2026-12-31");
  await app.waitFor("text:December 2026");
});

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

test("time input steps exactly one minute with hostile minuteStep values", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  expect(app.texts()).toContain("Time: none · Valid: yes · Step: default");
  // NaN step: the clamp policy takes it to 1 — the stepper moves exactly
  // one minute and nothing formats a "NaN:NaN" draft.
  await app.press("id:fx-time-step-nan");
  await app.waitFor("text:Time: none · Valid: yes · Step: NaN");
  await app.press("id:fx-timeinput-step-up");
  await app.waitFor("text:Time: 00:01 · Valid: yes · Step: NaN");
  expect(app.value("id:fx-timeinput-hour")).toBe("00");
  expect(app.value("id:fx-timeinput-minute")).toBe("01");
  // Infinity step: same clamp — one minute back down.
  await app.press("id:fx-time-step-inf");
  await app.press("id:fx-timeinput-step-down");
  await app.waitFor("text:Time: 00:00 · Valid: yes · Step: Infinity");
  // No prop at all: the default step of 1.
  await app.press("id:fx-time-step-default");
  await app.press("id:fx-timeinput-step-up");
  await app.waitFor("text:Time: 00:01 · Valid: yes · Step: default");
  // No NaN ever reached a buffer, a draft or a caption.
  expect(app.texts().every((t) => !t.includes("NaN:NaN"))).toBe(true);
});

test("time dialog: the 12h face gates confirm on the visible hour and revalidates", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  await app.waitFor("text:No time selected");
  // Flip the dialog to the 12h clock while it is open (the floating knob);
  // the inner input re-seeds (still empty here) and its range hint swaps.
  await app.press("id:fx-timedialog-variant");
  // "13" parses on a 24h clock but not on the 12h face: invalid — confirm
  // disables and the 12h range hint explains why.
  await app.type("id:fx-timedialog-input-hour", "13");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(false);
  await app.waitFor("text:Enter a valid time: hour 1–12, minute 0–59.");
  // Clearing the hour back to empty is the VALID-EMPTY state: confirm
  // re-enables (a clear is a legitimate commit).
  await app.clear("id:fx-timedialog-input-hour");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(true);
  // "0" is out of the 12h face too (it means 12 only once blur normalizes).
  await app.type("id:fx-timedialog-input-hour", "0");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(false);
  // An AM/PM press must not leave a stale verdict: the buffers are
  // revalidated and confirm STAYS disabled (pressing does not blur, so the
  // invalid "0" buffer is still sitting in the hour field).
  await app.press("id:fx-timedialog-input-ampm-AM");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(false);
  // Finishing the pair revalidates — and typing into the minute blurs the
  // hour first, normalizing "0" into the face's 12: 12 + 30 AM is valid.
  await app.type("id:fx-timedialog-input-minute", "30");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(true);
  expect(app.value("id:fx-timedialog-input-hour")).toBe("12");
  // PM flips the half-day: the draft reads 12:30 and confirm commits it.
  await app.press("id:fx-timedialog-input-ampm-PM");
  await app.waitFor("text:12:30 · 12:30 PM");
  await app.press("id:fx-timedialog-confirm");
  await app.waitFor("text:Time committed: 12:30");
  // The close plays the exit animation out before the dialog unmounts.
  await app.waitFor("id:fx-timedialog", { state: "gone" });
});

test("time dialog: an out-of-range minute disables confirm over the stale draft", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  // Seed the committed value while the dialog is closed; opening drafts it.
  await app.press("id:fx-timedialog-seed");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  await app.waitFor("text:09:05 · 9:05 AM");
  // Clearing the minute is a half-filled pair — invalid, confirm disables
  // (and the clear semantics emptied the draft).
  await app.clear("id:fx-timedialog-input-minute");
  await app.waitFor("text:No time selected");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(false);
  // Typing "6" commits "09:06", then "0" turns the buffer into "60" —
  // garbage. The draft keeps showing 09:06 while confirm is disabled: the
  // stale text the user sees can never be what a confirm commits.
  await app.type("id:fx-timedialog-input-minute", "60");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(false);
  expect(app.texts()).toContain("09:06 · 9:06 AM");
  // Back to legal minutes: 59 and the zero-padded 05 both re-enable.
  await app.clear("id:fx-timedialog-input-minute");
  await app.type("id:fx-timedialog-input-minute", "59");
  await app.waitFor("text:09:59 · 9:59 AM");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(true);
  await app.clear("id:fx-timedialog-input-minute");
  await app.type("id:fx-timedialog-input-minute", "05");
  expect(app.value("id:fx-timedialog-input-minute")).toBe("05");
  await app.waitFor("text:09:05 · 9:05 AM");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(true);
  await app.press("id:fx-timedialog-confirm");
  await app.waitFor("text:Time committed: 09:05");
});

test("time dialog: a half-filled pair disables confirm until a quick pick reseeds", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  // A parsing hour over an empty minute is HALF-FILLED — invalid even
  // though the hour itself is legal.
  await app.type("id:fx-timedialog-input-hour", "09");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(false);
  await app.waitFor("text:Enter a valid time: hour 0–23, minute 0–59.");
  // A quick pick changes the draft, so the buffers re-seed and revalidate:
  // confirm re-enables and commits exactly the picked time.
  await app.press("id:fx-timedialog-1200");
  await app.waitFor("text:12:00 · 12:00 PM");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(true);
  await app.press("id:fx-timedialog-confirm");
  await app.waitFor("text:Time committed: 12:00");
});

test("an external value change mid-edit reseeds the buffers and recomputes validity", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  // Half-filled hour: the clear semantics already emitted undefined, so
  // the echo reads none-and-invalid.
  await app.type("id:fx-timeinput-hour", "2");
  await app.waitFor("text:Time: none · Valid: no · Step: default");
  expect(app.value("id:fx-timeinput-hour")).toBe("2");
  // The parent sets a new controlled value behind the editing buffers:
  // they re-seed from it and validity recomputes to valid.
  await app.press("id:fx-time-preset");
  await app.waitFor("text:Time: 09:05 · Valid: yes · Step: default");
  expect(app.value("id:fx-timeinput-hour")).toBe("09");
  expect(app.value("id:fx-timeinput-minute")).toBe("05");
});

test("a disabled time input refuses typing and stepper presses", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  expect(app.texts()).toContain("Frozen time: 09:05 · 0");
  expect(app.enabled("id:fx-timedisabled-hour")).toBe(false);
  // The fields are not editable and the steppers refuse presses — nothing
  // can move the value or bump the change counter.
  await expect(() => app.type("id:fx-timedisabled-hour", "7")).rejects.toThrow();
  await expect(() => app.press("id:fx-timedisabled-step-up")).rejects.toThrow();
  expect(app.value("id:fx-timedisabled-hour")).toBe("09");
  expect(app.texts()).toContain("Frozen time: 09:05 · 0");
});

test("dismissing an invalid time dialog commits nothing; reopen reseeds the original", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  // Sit on an invalid hour buffer ("25"): confirm is disabled, and Escape
  // (bound while:"always") dismisses without committing — the committed
  // caption never moves.
  await app.type("id:fx-timedialog-input-hour", "25");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(false);
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-timedialog", { state: "gone" });
  expect(app.texts()).toContain("Time committed: none");
  // Reopen: the draft seeds from the ORIGINAL controlled value (none —
  // empty buffers, valid-empty), so confirm is enabled again.
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  await app.waitFor("text:No time selected");
  expect(app.value("id:fx-timedialog-input-hour")).toBe("");
  expect(app.enabled("id:fx-timedialog-confirm")).toBe(true);
});

// --- SnackbarHost (controlled queue) ------------------------------------------
//
// These run on the SYSTEM clock (no `clock` option — the default): the
// fixture's host entries carry short real durations. The timing test's
// margins assume ordinary timer scheduling (well under a second of jitter);
// the smoke-labeled tests assert CALLBACK SILENCE over a poll window on
// that clock — not internal timer handles, which the harness does not
// expose.

test("a queued entry's timer starts when it becomes visible", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  // TIMING ASSUMPTION (system clock): A (0.9 s) auto-dismisses ≈0.9 s after
  // it becomes visible; B (2.6 s) only becomes visible at A's dismissal and
  // its timer must start THERE. Had B's timer started when it was queued
  // (t≈0), B would vanish ≈2.6 s in. The visibility assertion below stands
  // at (A's dismissal + 2.2 s) ≥ 3.1 s from the queue press — ≥0.5 s past
  // the wrong-behavior mark — while B's correct dismissal (its visibility +
  // 2.6 s) is always a fixed 0.4 s later than that point. Both sides of the
  // discrimination keep slack under ordinary scheduling jitter; a slower
  // machine only widens the wrong-behavior side.
  await app.press("id:fx-snackhost-queue2");
  await app.waitFor("text:Alpha toast");
  // A auto-dismisses ≈0.9 s after ITS visibility; the fixture removes it.
  await app.waitFor("text:Alpha toast", { state: "gone", timeout: 8000 });
  expect(app.texts()).toContain("Host: on · A:0 D:1 · Last: a");
  // B is visible from here and its clock starts NOW. Stand well past the
  // 2.6 s mark, where a queue-time timer would already have killed it.
  await app.waitFor("text:Beta toast");
  await app.wait(2200);
  expect(app.shows("text:Beta toast")).toBe(true);
  // B then auto-dismisses ≈2.6 s after ITS visibility — reported as b.
  await app.waitFor("text:Beta toast", { state: "gone", timeout: 8000 });
  expect(app.texts()).toContain("Host: on · A:0 D:2 · Last: b");
});

test("an action press reports action and dismissal once, for the pressed entry", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  await app.press("id:fx-snackhost-queue-action");
  await app.waitFor("text:Uploaded");
  // The fixture's onAction REPLACES the queue synchronously (the realistic
  // "react to the action" path): the host must still report the dismissal
  // of the PRESSED entry (id capture, snackbar-host header guarantee),
  // exactly once each, in that order.
  await app.press("id:fx-snackhost-item-act-action");
  await app.waitFor("text:Host: on · A:1 D:1 · Last: act");
  // The action auto-completed the entry: it slides/fades out (the host's
  // exit) and then unmounts — the follow-up that the onAction swap queued
  // is what is visible now — so further presses are impossible.
  await app.waitFor("id:fx-snackhost-item-act", { state: "gone" });
  expect(app.shows("text:Follow-up toast")).toBe(true);
  // A short silence window: no late duplicate report lands.
  await app.wait(200);
  expect(app.texts()).toContain("Host: on · A:1 D:1 · Last: act");
});

// Lifecycle SMOKE — callback silence, not timer-handle inspection. The
// harness exposes no timer handles, so "no late onDismiss after the parent
// clears the queue" can only be observed as: the spy counts stay flat
// across a poll window (2 s) that outlasts the entry's whole 1.2 s duration.
test("clearing the queue while visible produces no late onDismiss", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  await app.press("id:fx-snackhost-queue-short");
  await app.waitFor("text:Short toast");
  // Parent clears while the entry is visible (its 1.2 s timer is running):
  // the row unmounts and its timer must never report.
  await app.press("id:fx-snackhost-clear");
  await app.waitFor("text:Short toast", { state: "gone" });
  // Poll window: 2 s > the entry's full 1.2 s duration.
  await app.wait(2000);
  expect(app.texts()).toContain("Host: on · A:0 D:0 · Last: none");
});

// Lifecycle SMOKE — same boundary as above: unmounting the host subtree
// while an entry is visible must silence its timer, observed as flat spy
// counts across a poll window that outlasts the entry's duration.
test("unmounting the host produces no further callbacks", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  await app.press("id:fx-snackhost-queue-short");
  await app.waitFor("text:Short toast");
  // Toggle the whole host subtree off mid-flight.
  await app.press("id:fx-snackhost-toggle");
  await app.waitFor("text:Short toast", { state: "gone" });
  expect(app.texts()).toContain("Host: off · A:0 D:0 · Last: none");
  // Poll window: 2 s > the entry's 1.2 s duration — a timer that survived
  // the unmount would have fired and bumped D by now.
  await app.wait(2000);
  expect(app.texts()).toContain("Host: off · A:0 D:0 · Last: none");
});

// --- Keyboard ---------------------------------------------------------------
//
// Two mechanisms, both documented in the component headers:
//
// 1. ESCAPE CLOSES OVERLAYS — each overlay (dialog, bottom sheet, menu,
//    modal drawer) binds `"escape"` via keymap while open — with
//    `when: "always"`, so the binding fires even while a text input holds
//    the keyboard focus. The single-overlay close paths are pinned by the
//    family suites (dialog/menu/bottom-sheet/navigation-drawer each test
//    Escape on their own demo); what only THIS suite pins is the stacking
//    rule: when TWO overlays are open at once, both bindings exist and nsh
//    runs the newest — the later-mounted overlay's — so one Escape closes
//    only the topmost (the nested-dialogs test below). The binding takes
//    the same path as its scrim tap (Keyboard.dismiss() + onDismiss).
//    They cannot collide with the framework's own Escape behavior (Escape
//    closes the newest nsh/base Dialog, else goes back — web.md §Keyboard):
//    our overlays are in-tree Views, not nsh/base Dialogs, the fixture
//    root is not a stack, and while a binding is active the platform
//    consumes the key (nsh Keymap docs), so the fallback never runs.
//
// 2. FOCUS-SCOPED ARROWS — tabs and slider bind left/right/home/end only
//    while they hold the keyboard focus, and the headless test API has no
//    way to SET focus (no app.focus(selector) in nsh/test's App interface;
//    typing/pasting focuses inputs only). What IS drivable: on a desktop
//    platform, Tab/Shift+Tab cycle focus between pressables (testing doc
//    §app.keyboard.press). These tests open with platform "macos" and use
//    the fixture's tab order: fx-slider is the FIRST Tab stop (tree
//    order), and the two tablists are the LAST stops (the tabs themselves
//    are focusable={false}, so each Tabs row contributes exactly one
//    stop). A held key's auto-repeat (slider repeat: true) is not
//    synthesizable headlessly — a press fires once — so repeat behavior
//    is documented, not tested.
test("escape closes only the topmost of two stacked dialogs", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  await app.press("id:fx-nested-open");
  await app.waitFor("id:fx-nested-outer");
  // The outer dialog's confirm opens a second dialog WITHOUT closing the
  // first — two "escape" keymap bindings now exist. The inner mounted
  // later, so ITS binding is the newest, and nsh runs only that one per
  // press (Keymap docs: "the newest that may fire runs").
  await app.press("id:fx-nested-outer-confirm");
  await app.waitFor("id:fx-nested-inner");
  expect(app.shows("id:fx-nested-outer")).toBe(true);
  // First Escape: only the inner dialog closes (Dismissed counts
  // outer/inner onDismiss calls, in that order).
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-nested-inner", { state: "gone" });
  expect(app.shows("id:fx-nested-outer")).toBe(true);
  await app.waitFor("text:Nested: outer open · inner closed · Dismissed: 0/1");
  // Second Escape: the outer's (now only) binding closes it.
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-nested-outer", { state: "gone" });
  await app.waitFor("text:Nested: outer closed · inner closed · Dismissed: 1/1");
});

test("slider keyboard: arrows step and home/end anchor while focused", async () => {
  const app = await open("../playground/fixtures/library.tsx", { platform: "macos" });
  expect(app.texts()).toContain("Level: 20");
  // First Tab stop in the fixture (tree order): the fx-slider root.
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  expect(app.texts()).toContain("Level: 21");
  await app.keyboard.press("left");
  expect(app.texts()).toContain("Level: 20");
  await app.keyboard.press("end");
  expect(app.texts()).toContain("Level: 100");
  await app.keyboard.press("home");
  expect(app.texts()).toContain("Level: 0");
});

test("slider keyboard respects the step grid and stays on it", async () => {
  const app = await open("../playground/fixtures/library.tsx", { platform: "macos" });
  // The capped slider's range is NOT on the step grid (min 0 max 10 step
  // 6 — in-range steps 0 and 6 only), exercising clampStep on every key.
  // It is the third Tab stop: fx-slider, fx-slider-drag, fx-slider-capped.
  await app.keyboard.press("tab");
  await app.keyboard.press("tab");
  await app.keyboard.press("tab");
  await app.keyboard.press("end");
  expect(app.texts()).toContain("Capped: 6");
  await app.keyboard.press("left");
  expect(app.texts()).toContain("Capped: 0");
  // `left` at min clamps — no wraparound, no change.
  await app.keyboard.press("left");
  expect(app.texts()).toContain("Capped: 0");
});

test("slider keyboard does nothing while disabled", async () => {
  const app = await open("../playground/fixtures/library.tsx", { platform: "macos" });
  // Fifth stop: the disabled slider (fx-slider, drag, capped, offset).
  for (let i = 0; i < 5; i++) await app.keyboard.press("tab");
  await app.keyboard.press("end");
  await app.keyboard.press("right");
  expect(app.texts()).toContain("Frozen: 40 · 0");
});

test("tabs keyboard: arrows move the selection while the tablist has focus", async () => {
  const app = await open("../playground/fixtures/library.tsx", { platform: "macos" });
  expect(app.texts()).toContain("Tab: albums");
  // Tab first (no-focus Shift+Tab is a no-op), landing on the fixture's
  // first stop (fx-slider — probe-verified). Shift+Tab then walks the
  // cycle BACKWARD; measured stops before the tablists (one inert stop,
  // then the two tablists in reverse tree order): two presses reach the
  // SECONDARY tablist, three the PRIMARY one. The tabs themselves are
  // focusable={false}, so each Tabs row contributes exactly one stop;
  // the counts are tied to this fixture's stop order.
  await app.keyboard.press("tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("right");
  expect(app.texts()).toContain("Tab: tracks");
  await app.keyboard.press("right");
  await app.keyboard.press("right");
  // `right` at the last tab clamps — no wraparound.
  expect(app.texts()).toContain("Tab: artists");
  await app.keyboard.press("home");
  expect(app.texts()).toContain("Tab: albums");
  await app.keyboard.press("left");
  // `left` at the first tab clamps.
  expect(app.texts()).toContain("Tab: albums");
  await app.keyboard.press("end");
  expect(app.texts()).toContain("Tab: artists");
});

test("secondary tabs keyboard: arrows move the selection too", async () => {
  const app = await open("../playground/fixtures/library.tsx", { platform: "macos" });
  expect(app.texts()).toContain("Section: overview");
  await app.keyboard.press("tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("end");
  expect(app.texts()).toContain("Section: photos");
  await app.keyboard.press("home");
  expect(app.texts()).toContain("Section: overview");
});

// --- Tri-state parent -------------------------------------------------------
//
// The family suite (checkbox.test.tsx) pins the mixed→all parent press;
// what only THIS fixture pins is the derived recompute in the other
// direction: the parent follows CHILD changes back into mixed.

test("tri-state parent returns to mixed as children change", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  // Opens mixed (one pre-checked child); unchecking it leaves the parent off.
  await app.waitFor("text:Parent: mixed · Selected: 1/3");
  await app.press("id:fx-tristate-c2");
  await app.waitFor("text:Parent: off · Selected: 0/3");
  // Re-checking it: two presses round-trip off → on, and the parent is
  // back to mixed while only part of the children are on.
  await app.press("id:fx-tristate-c2");
  await app.waitFor("text:Parent: mixed · Selected: 1/3");
});

// --- Rich tooltip: mid-show policy flips ------------------------------------
//
// fx-rt-dynamic drives `action` and `autoHideMs` from fixture signals —
// the persistence policy must be read per effect run, not captured at
// component creation (the same bug class as the floating-toolbar direction
// fix): a body capture would freeze plain-or-persistent for the tooltip's
// lifetime, so mid-show flips would never respond. (The static plain /
// actionable / escape / explicit-timer behaviors are pinned by
// tests/components/tooltip/tooltip.test.tsx; these two tests are the only coverage of the
// mid-show re-reads in BOTH directions.)

test("an explicit autoHideMs hides the rich tooltip even with an action", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  // Action first: the reveal is the persistent actionable tooltip.
  await app.press("fx-rt-dynamic-give-action");
  await app.longPress("id:fx-rt-dynamic");
  await app.waitFor("id:fx-rt-dynamic-action");
  // Persistent — no timer — so it is still up 700 ms in.
  await app.wait(700);
  expect(app.shows("id:fx-rt-dynamic-tooltip")).toBe(true);
  // The caller pins an explicit autoHideMs MID-SHOW: the caller's timing
  // beats persistence — the effect re-runs (action present but autoHideMs
  // no longer null) and hides at ~600 ms.
  await app.press("fx-rt-dynamic-autohide");
  await app.waitFor("id:fx-rt-dynamic-tooltip", { state: "gone", timeout: 1000 });
});

test("removing the action mid-show starts the plain auto-hide timer", async () => {
  const app = await open("../playground/fixtures/library.tsx");
  await app.press("fx-rt-dynamic-give-action");
  await app.longPress("id:fx-rt-dynamic");
  await app.waitFor("id:fx-rt-dynamic-action");
  // Take the action away mid-show: the tooltip degrades to the plain
  // variant (the pill unmounts via its reactive binding) and the effect
  // re-run starts the plain 3 s default timer.
  await app.press("fx-rt-dynamic-give-action");
  await app.waitFor("id:fx-rt-dynamic-action", { state: "gone" });
  // Still up well past any brief window (the plain default is 3 s)…
  await app.wait(1200);
  expect(app.shows("id:fx-rt-dynamic-tooltip")).toBe(true);
  // …and gone when that timer runs out.
  await app.waitFor("id:fx-rt-dynamic-tooltip", { state: "gone", timeout: 3500 });
});
