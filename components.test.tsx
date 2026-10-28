/**
 * Headless tests for the MD3 Expressive interactive components.
 *
 * Each test opens `fixture.tsx` (relative to this file — `open` resolves
 * entries against the test file, so `nsh test` works from the repo root),
 * drives one component with `fx-*` test IDs and asserts the controlled
 * state the fixture echoes into caption texts.
 */

import { expect, open, test } from "nsh/test";

test("filled button counts presses", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Taps: 0");
  await app.press("id:fx-button");
  await app.press("id:fx-button");
  expect(app.texts()).toContain("Taps: 2");
});

// --- Loading button ---------------------------------------------------------
//
// The fixture's fx-loading is a filled Button whose `loading` comes from a
// signal: `fx-loading-toggle` starts a fake save that a 5 s timer then
// clears, so gating and recovery are both drivable headlessly.
//
// The 5 s window is a measured necessity, not taste: a press step resolves
// only once the app is quiet (no renders for 100 ms, no native animation,
// 2 s at most), and the loading spinner is an endless animation — so a
// press that starts it holds the step for the full 2 s cap while timers
// keep running. With the original 600 ms window the whole yes-state (and
// its reset) elapsed inside the toggle press, before any waitFor could
// poll. 5 s also lets the yes-state survive the gated test's second capped
// press (~4 s in).
//
// BOUNDARY — what these tests prove and do not:
// - PROVEN: press gating while `loading` (the handler never runs),
//   recovery to pressability after `loading` clears, and that rapid
//   load cycles cannot leave the button stuck gated — all on the real
//   system clock, via observable press outcomes and caption state.
// - NOT PROVEN: that the spinner's animation resources are released when
//   a loading button unmounts. The headless harness has no leak detector
//   (no canvas/animation handle counts, no memory telemetry), so no test
//   here can prove resource-level cleanup. Release on unmount is
//   delegated to nsh's reactive disposal: effects, timers and animated
//   values created inside a component go away with the component
//   (reactivity.md, "A component goes away…").
// - The mount/unmount SMOKE test below is the honest closest check: it
//   rapidly mounts and unmounts a subtree containing a live loading
//   button and asserts only that the app keeps working (sibling presses
//   still land and count) — it is labeled a smoke test precisely because
//   passing it does not demonstrate the absence of leaks.

test("presses during loading are gated, and work again after", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Saved: 0 · Loading: no");
  await app.press("id:fx-loading-toggle");
  await app.waitFor("text:Saved: 0 · Loading: yes");
  // While loading the button is not `disabled` — it simply has no onPress —
  // so a press may be refused outright or land as a no-op; either way the
  // handler must never run.
  try {
    await app.press("id:fx-loading");
  } catch {
    // A refused press is fine — what matters is that nothing counted.
  }
  expect(app.texts()).toContain("Saved: 0 · Loading: yes");
  // The fake save ends when its 5 s timer fires; the button takes presses
  // again.
  await app.waitFor("text:Saved: 0 · Loading: no");
  await app.press("id:fx-loading");
  await app.waitFor("text:Saved: 1 · Loading: no");
});

test("rapid loading toggles leave the button pressable", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Saved: 0 · Loading: no");
  // Two quick load cycles: each toggle starts the fixture's 5 s
  // auto-reset. A stuck gate or a leaked timer would leave loading stuck
  // on — and the final press gated.
  for (let cycle = 0; cycle < 2; cycle++) {
    await app.press("id:fx-loading-toggle");
    await app.waitFor("text:Saved: 0 · Loading: yes");
    await app.waitFor("text:Saved: 0 · Loading: no", { timeout: 5000 });
  }
  await app.press("id:fx-loading");
  await app.waitFor("text:Saved: 1 · Loading: no");
});

// Lifecycle SMOKE — not leak detection. The fixture's fx-loading-section
// flips an <If> branch containing a button that is ALREADY loading when
// the branch mounts (its endless spinner animation is live from the first
// frame) and stays loading while mounted, so each flip mounts or unmounts
// a mid-spin button. Flipping three times churns mount→unmount→mount in a
// row; the sibling button sits OUTSIDE the branch. This proves only that
// the app keeps working around the churn (the sibling takes presses and
// its counter advances, both while the spinner is mounted and after it is
// torn down) — it does not and cannot assert that animation resources
// were released; see the boundary note above.
test("mount/unmount smoke: sibling presses survive a churning loading subtree", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Sibling: 0");
  // Three fast flips: mount (spinner starts), unmount (mid-spin), mount
  // again. Each press step may hold up to its 2 s settle cap because the
  // spinner animation never ends — that is the churn this test exists for.
  for (let flip = 0; flip < 3; flip++) {
    await app.press("id:fx-loading-section");
  }
  // An odd number of flips leaves the section mounted and spinning: the
  // sibling must still take presses while the live spinner runs nearby.
  await app.press("id:fx-loading-sibling");
  await app.waitFor("text:Sibling: 1");
  // One more flip unmounts the spinning subtree; the sibling keeps working
  // afterwards too.
  await app.press("id:fx-loading-section");
  await app.press("id:fx-loading-sibling");
  await app.waitFor("text:Sibling: 2");
});

test("icon button toggles its selected state", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Star: off");
  await app.press("id:fx-iconbutton");
  await app.waitFor("text:Star: on");
  await app.press("id:fx-iconbutton");
  await app.waitFor("text:Star: off");
});

test("checkbox reports its checked state", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Box: unchecked");
  await app.press("id:fx-checkbox");
  await app.waitFor("text:Box: checked");
});

test("tri-state parent selects all when pressed while mixed", async () => {
  const app = await open("./fixture.tsx");
  // One child pre-checked → the derived parent opens mixed.
  await app.waitFor("text:Parent: mixed · Selected: 1/3");
  // Pressing a mixed parent selects all (universal convention).
  await app.press("id:fx-tristate-parent");
  await app.waitFor("text:Parent: on · Selected: 3/3");
  // Pressing the now-checked parent clears every child.
  await app.press("id:fx-tristate-parent");
  await app.waitFor("text:Parent: off · Selected: 0/3");
});

test("tri-state parent returns to mixed as children change", async () => {
  const app = await open("./fixture.tsx");
  // Opens mixed (one pre-checked child); unchecking it leaves the parent off.
  await app.waitFor("text:Parent: mixed · Selected: 1/3");
  await app.press("id:fx-tristate-c2");
  await app.waitFor("text:Parent: off · Selected: 0/3");
  // Re-checking it: two presses round-trip off → on, and the parent is
  // back to mixed while only part of the children are on.
  await app.press("id:fx-tristate-c2");
  await app.waitFor("text:Parent: mixed · Selected: 1/3");
});

test("switch reports its on state", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Power: off");
  await app.press("id:fx-switch");
  await app.waitFor("text:Power: on");
});

test("segmented button selects one segment", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Plan: days");
  await app.press("id:fx-segmented-weeks");
  await app.waitFor("text:Plan: weeks");
  await app.press("id:fx-segmented-months");
  await app.waitFor("text:Plan: months");
});

test("text field echoes typed text", async () => {
  const app = await open("./fixture.tsx");
  // The idle caption reads "Echo: " — texts() keeps trailing spaces, so
  // match by prefix.
  expect(app.texts().some((t) => t.startsWith("Echo:"))).toBe(true);
  await app.type("id:fx-textfield", "Ada");
  await app.waitFor("text:Echo: Ada");
  expect(app.value("id:fx-textfield")).toBe("Ada");
});

test("slider seeks to a tap", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Level: 20");
  // A press lands at the view's middle; the slider seeks there (0–100 → 50).
  await app.press("id:fx-slider");
  await app.waitFor("text:Level: 50");
});

// --- Slider drags -----------------------------------------------------------
//
// `app.drag` lands the finger at the view's middle (the track is 358pt
// wide in the fixture: 390 − 2×16 padding), so a drag's grant seeks to the
// middle first and the moves continue from there. The captions echo the
// controlled value after every seek.

const TRACK = 358; // fixture track width in points
const HALF = TRACK / 2; // the drag's landing point, and 50% of every range

const pointsFor = (fraction: number) => Math.round(fraction * TRACK) - HALF;

const captionValue = (texts: string[], prefix: string) =>
  Number(texts.find((t) => t.startsWith(prefix))?.slice(prefix.length));

test("slider drag follows the finger and rounds to the step", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Drag: 0");
  // Drag from the middle to the far end: 0–100 step 5 must land on 100.
  await app.drag("id:fx-slider-drag", { x: pointsFor(1) });
  await app.waitFor("text:Drag: 100");
  // A shorter drag: grant re-seeks to the middle (50), moving 89pt further
  // ends at 50 + 89/358·100 = 74.86 → the nearest step is 75.
  await app.drag("id:fx-slider-drag", { x: pointsFor(0.749) });
  await app.waitFor("text:Drag: 75");
  // Drag far past the left edge: clamps to the range floor, on-grid.
  await app.drag("id:fx-slider-drag", { x: -TRACK });
  await app.waitFor("text:Drag: 0");
});

test("slider stays on the step grid when max is off it", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Capped: 0");
  // 0–10 by 6: the only in-range steps are 0 and 6. A drag to the very end
  // must report the nearest in-range step (6) — never 10 and never 12, the
  // out-of-range step the un-clamped rounding used to produce.
  await app.drag("id:fx-slider-capped", { x: pointsFor(1) });
  await app.waitFor("text:Capped: 6");
  // Belt and braces: the reported value never leaves the range.
  expect(captionValue(app.texts(), "Capped: ")).toBeLessThanOrEqual(10);
  // And back to the start edge: exactly the min.
  await app.drag("id:fx-slider-capped", { x: -HALF });
  await app.waitFor("text:Capped: 0");
});

test("slider with a non-zero min snaps to the last in-range step", async () => {
  const app = await open("./fixture.tsx");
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

test("disabled slider takes no press and no drag", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Frozen: 40 · 0");
  expect(app.enabled("id:fx-slider-disabled")).toBe(false);
  // A press on a disabled view is refused; even a leaked one would hit the
  // seek's disabled gate (and the fixture would count it).
  await expect(() => app.press("id:fx-slider-disabled")).rejects.toThrow();
  // A raw drag gesture is not refused, but the responder never grants and
  // the seek gate holds: no change, no onChange.
  try {
    await app.drag("id:fx-slider-disabled", { x: 120 });
  } catch {
    // A refused step is fine too — what matters is that nothing changed.
  }
  expect(app.texts()).toContain("Frozen: 40 · 0");
});

test("a mostly vertical drag starting on the slider never seeks", async () => {
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Drag: 0");
  // 40pt right vs 8pt down: horizontal intent dominates, the slider claims
  // and keeps the touch. The grant (the first claim) seeks to where the
  // finger then is — the view's middle, 50 — and the moves continue from
  // there: 50 + 40/358·100 = 61.2 → the nearest step of 5 is 60.
  await app.drag("id:fx-slider-drag", { x: 40, y: 8 });
  await app.waitFor("text:Drag: 60");
});

// --- Radio group, chip, disabled controls ---------------------------------

test("radio group selects another option", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Pick: a");
  await app.press("id:fx-radio-b");
  await app.waitFor("text:Pick: b");
  await app.press("id:fx-radio-c");
  await app.waitFor("text:Pick: c");
});

test("chip delete removes without pressing the chip", async () => {
  const app = await open("./fixture.tsx");
  // Pressing the chip body fires only the chip's own onPress.
  await app.press("id:fx-chip");
  await app.waitFor("text:Chip taps: 1 · Removed: 0");
  // Pressing the trailing ✕ fires only onDelete — the innermost pressable
  // takes the press, so the chip's onPress must not also fire.
  await app.press("id:fx-chip-delete");
  await app.waitFor("text:Chip taps: 1 · Removed: 1");
});

test("disabled button and switch take no presses", async () => {
  const app = await open("./fixture.tsx");
  expect(app.enabled("id:fx-button-disabled")).toBe(false);
  await expect(() => app.press("id:fx-button-disabled")).rejects.toThrow();
  expect(app.texts()).toContain("Disabled taps: 0");
  expect(app.enabled("id:fx-switch-disabled")).toBe(false);
  await expect(() => app.press("id:fx-switch-disabled")).rejects.toThrow();
  expect(app.texts()).toContain("Disabled flips: 0");
});

// --- Overlays: isolation and lifecycle ------------------------------------

test("dialog confirm keeps the scrim out; a scrim tap dismisses", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Confirmed: 0 · Dismissed: 0");
  await app.press("id:fx-dialog-open");
  await app.waitFor("id:fx-dialog");
  // A button inside the card runs only its own handler: confirm closes the
  // dialog without ever calling onDismiss.
  await app.press("id:fx-dialog-confirm");
  await app.waitFor("text:Confirmed: 1 · Dismissed: 0");
  // The close plays the exit animation out before the overlay unmounts.
  await app.waitFor("id:fx-dialog", { state: "gone" });
  // Reopen and press the card itself (its middle is body text): the card
  // swallows the press, so nothing fires and the dialog stays open.
  await app.press("id:fx-dialog-open");
  await app.waitFor("id:fx-dialog");
  await app.press("id:fx-dialog");
  expect(app.shows("id:fx-dialog")).toBe(true);
  expect(app.texts()).toContain("Confirmed: 1 · Dismissed: 0");
  // The card is lifted off the window's center (mb-96 in the fixture), so a
  // press at the scrim's middle lands on the scrim: it dismisses.
  await app.press("id:fx-dialog-scrim");
  await app.waitFor("id:fx-dialog", { state: "gone" });
  expect(app.texts()).toContain("Confirmed: 1 · Dismissed: 1");
});

test("snackbar auto-dismisses and reopens", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Snack: closed");
  await app.press("id:fx-snackbar-open");
  await app.waitFor("text:Snack: open");
  // The fixture's snackbar auto-dismisses after 500 ms.
  await app.waitFor("text:Snack: closed", { timeout: 5000 });
  // And it opens again cleanly afterwards.
  await app.press("id:fx-snackbar-open");
  await app.waitFor("text:Snack: open");
});

test("menu opens, selects an item and closes", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Choice: A");
  await app.press("id:fx-menu-open");
  await app.waitFor("id:fx-menu");
  await app.press("id:fx-menu-b");
  await app.waitFor("text:Choice: B");
  // The close plays the exit animation out before the panel unmounts.
  await app.waitFor("id:fx-menu", { state: "gone" });
});

test("bottom sheet opens and an item press closes it", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Sheet: none");
  await app.press("id:fx-sheet-open");
  await app.waitFor("id:fx-sheet");
  await app.wait(600); // let the entrance spring settle before pressing
  await app.press("id:fx-sheet-share");
  await app.waitFor("text:Sheet: shared");
  // The close plays the exit animation out before the sheet unmounts.
  await app.waitFor("id:fx-sheet", { state: "gone" });
});

// --- Connected button group & split button (Expressive phase B) -----------

test("connected button group selects one action", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Group: All");
  await app.press("id:fx-buttongroup-Starred");
  await app.waitFor("text:Group: Starred");
  await app.press("id:fx-buttongroup-Shared");
  await app.waitFor("text:Group: Shared");
  // Pressing the selected segment again re-fires the action and keeps it
  // selected (single select — one id at a time).
  await app.press("id:fx-buttongroup-Shared");
  await app.waitFor("text:Group: Shared");
});

test("split button fires the action and picks from its menu", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Split: 0 · Pick: none");
  // Leading segment: the primary action counts.
  await app.press("id:fx-splitbutton-action");
  await app.waitFor("text:Split: 1 · Pick: none");
  // Trailing toggle: the chevron opens the attached menu.
  await app.press("id:fx-splitbutton-menu");
  await app.waitFor("id:fx-splitbutton-panel");
  await app.waitFor("text:Save as draft");
  // Selecting an item closes the menu and reports the pick.
  await app.press("id:fx-splitbutton-item-draft");
  await app.waitFor("text:Split: 1 · Pick: draft");
  // The close plays the (Menu's) exit animation out before the panel unmounts.
  await app.waitFor("id:fx-splitbutton-panel", { state: "gone" });
  // The menu opens again cleanly, and the toggle closes it too.
  await app.press("id:fx-splitbutton-menu");
  await app.waitFor("id:fx-splitbutton-panel");
  await app.press("id:fx-splitbutton-menu");
  await app.waitFor("id:fx-splitbutton-panel", { state: "gone" });
  expect(app.texts()).toContain("Split: 1 · Pick: draft");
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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

test("snackbar host shows the first queued entry, then the second", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Host: on · A:0 D:0 · Last: none");
  // Two entries queued at once, maxVisible 1: only the FIRST is visible.
  await app.press("id:fx-snackhost-queue-static");
  await app.waitFor("text:First toast");
  expect(app.shows("text:Second toast")).toBe(false);
  // The parent pops the front: the second entry becomes visible in turn.
  await app.press("id:fx-snackhost-pop");
  await app.waitFor("text:Second toast");
  // The popped entry exits (slide down + fade) before its row unmounts.
  await app.waitFor("text:First toast", { state: "gone" });
});

test("a queued entry's timer starts when it becomes visible", async () => {
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
//    the keyboard focus: the engine treats EVERY non-typing key (Escape
//    included) as one the focused input may use (keymap.rs `edits_text`'s
//    catch-all), so the default `when` would drop Escape exactly in a
//    form dialog — see the form-dialog test below. The binding takes the
//    same path as its scrim tap (Keyboard.dismiss() + onDismiss). keymap
//    shortcuts fire on EVERY platform with a hardware keyboard (testing
//    doc §Steps, app.keyboard.press), so these run on the default headless
//    platform. They cannot collide with the framework's own Escape
//    behavior (Escape closes the newest nsh/base Dialog, else goes back —
//    web.md §Keyboard): our overlays are in-tree Views, not nsh/base
//    Dialogs, the fixture root is not a stack, so the framework has
//    nothing to close or pop; and while a binding is active the platform
//    consumes the key (nsh Keymap docs), so the fallback never runs. When
//    TWO overlays are open at once, both bindings exist and nsh runs the
//    newest — the later-mounted overlay's — so one Escape closes only the
//    topmost (the nested-dialogs test below).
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
test("escape closes the dialog", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-dialog-open");
  await app.waitFor("id:fx-dialog");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-dialog", { state: "gone" });
  expect(app.shows("id:fx-dialog-scrim")).toBe(false);
  // The dismiss path ran (same path as a scrim tap).
  expect(app.texts()).toContain("Confirmed: 0 · Dismissed: 1");
});

test("escape closes the bottom sheet", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-sheet-open");
  await app.waitFor("id:fx-sheet");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-sheet", { state: "gone" });
  expect(app.shows("id:fx-sheet-scrim")).toBe(false);
});

test("escape closes the menu", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-menu-open");
  await app.waitFor("id:fx-menu");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-menu", { state: "gone" });
  // Nothing was chosen — dismissal, not selection.
  expect(app.texts()).toContain("Choice: A");
});

test("escape closes the modal drawer", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-drawer-open");
  await app.waitFor("id:fx-drawer");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-drawer", { state: "gone" });
  expect(app.shows("id:fx-drawer-scrim")).toBe(false);
});

test("escape closes the form dialog while its text field holds the focus", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-formdialog-open");
  await app.waitFor("id:fx-formdialog");
  // autoFocus puts the focus in the field (fresh mount per open) and
  // typing keeps it there — the exact state where the DEFAULT keymap
  // `when` would NOT fire: the engine treats every non-typing key,
  // Escape included, as one the focused input may use (keymap.rs
  // edits_text's catch-all). The dialog binds when:"always", so Escape
  // still hears the binding and takes the scrim-tap close path.
  await app.type("id:fx-formdialog-field", "Road trip");
  expect(app.value("id:fx-formdialog-field")).toBe("Road trip");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-formdialog", { state: "gone" });
  expect(app.shows("id:fx-formdialog-scrim")).toBe(false);
  // The close path ran onDismiss (not the confirm — nothing saved), and
  // the field went with the dialog. Keyboard.dismiss() runs first in that
  // same path; like the search view's, the dismiss step itself has no
  // headless observable — the dismissal-counting caption is the
  // observable, and the dismiss-then-close ordering is asserted by
  // inspection against the documented contract (dialog.tsx header).
  await app.waitFor("text:Saved: — · Form dismissed: 1");
  expect(app.shows("id:fx-formdialog-field")).toBe(false);
});

test("escape closes only the topmost of two stacked dialogs", async () => {
  const app = await open("./fixture.tsx");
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

test("modal drawer selects an item and stays open; selection persists after close", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-drawer-open");
  await app.waitFor("id:fx-drawer");
  await app.press("id:fx-drawer-item-star");
  expect(app.texts()).toContain("Drawer: star");
  // Per M3, item selection does not close a modal drawer — the caller
  // would. Escape (the keymap binding) closes it here.
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-drawer", { state: "gone" });
  expect(app.texts()).toContain("Drawer: star");
});

test("slider keyboard: arrows step and home/end anchor while focused", async () => {
  const app = await open("./fixture.tsx", { platform: "macos" });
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
  const app = await open("./fixture.tsx", { platform: "macos" });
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
  const app = await open("./fixture.tsx", { platform: "macos" });
  // Fifth stop: the disabled slider (fx-slider, drag, capped, offset).
  for (let i = 0; i < 5; i++) await app.keyboard.press("tab");
  await app.keyboard.press("end");
  await app.keyboard.press("right");
  expect(app.texts()).toContain("Frozen: 40 · 0");
});

test("tabs keyboard: arrows move the selection while the tablist has focus", async () => {
  const app = await open("./fixture.tsx", { platform: "macos" });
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
  const app = await open("./fixture.tsx", { platform: "macos" });
  expect(app.texts()).toContain("Section: overview");
  await app.keyboard.press("tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("end");
  expect(app.texts()).toContain("Section: photos");
  await app.keyboard.press("home");
  expect(app.texts()).toContain("Section: overview");
});

test("tabs and secondary tabs select on press and share the value machinery", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-tabs-artists");
  expect(app.texts()).toContain("Tab: artists");
  await app.press("id:fx-tabs-sec-reviews");
  expect(app.texts()).toContain("Section: reviews");
  // The variant is visual (h-12 vs h-16, text-only label-lg labels, 2px
  // indicator): the headless API exposes no view geometry or non-text
  // style (spanStyle reads TEXT spans only), so metrics are asserted by
  // inspection/CDP, not here — the catalog distinguishes the variants' ROLES
  // (material-3 component-catalog.md §Tabs), this suite proves the shared
  // state machinery works for both.
});

// --- Search view ------------------------------------------------------------
//
// fx-searchview is the expanded search surface. Its close paths (back
// arrow, Escape keymap binding) funnel through ONE close() helper —
// Keyboard.dismiss() + onOpenChange(false) — so the caption's "Search:
// closed" echo is the observable for "a close path ran" (Keyboard.dismiss
// itself has no headless observable; the dismissed-then-closed ordering is
// asserted by inspection against the documented contract). Submit (the
// return key, submitBehavior "submit") reports onSubmit and KEEPS the view
// open — collapsing after search is the caller's call, and the fixture
// deliberately does not. The query OUTLIVES a close: the caller owns it,
// so a reopen shows the text as it was left.

test("search view types, echoes the query, clears and submits", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("Search: closed · Query: — · Submitted: none");
  await app.press("id:fx-searchview-open");
  await app.waitFor("id:fx-searchview");
  // Typing drives the controlled query; the caption echoes it live.
  await app.type("id:fx-searchview-input", "Ma");
  expect(app.value("id:fx-searchview-input")).toBe("Ma");
  await app.waitFor("text:Search: open · Query: Ma · Submitted: none");
  // The default trailing clear button exists only while the query is
  // non-empty, and clears to the empty string.
  await app.press("id:fx-searchview-clear");
  await app.waitFor("text:Search: open · Query: — · Submitted: none");
  expect(app.shows("id:fx-searchview-clear")).toBe(false);
  // Submit reports the query through onSubmit and the view STAYS open.
  await app.type("id:fx-searchview-input", "Mars");
  await app.submit("id:fx-searchview-input");
  await app.waitFor("text:Search: open · Query: Mars · Submitted: Mars");
  expect(app.shows("id:fx-searchview")).toBe(true);
});

test("the back arrow closes the search view and a reopen keeps the query", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-searchview-open");
  await app.waitFor("id:fx-searchview");
  await app.type("id:fx-searchview-input", "Ma");
  await app.press("id:fx-searchview-back");
  await app.waitFor("id:fx-searchview", { state: "gone" });
  await app.waitFor("text:Search: closed · Query: Ma · Submitted: none");
  // The whole surface is gone — not just visually covered.
  expect(app.shows("id:fx-searchview-input")).toBe(false);
  // Reopen: the caller-owned query is still there.
  await app.press("id:fx-searchview-open");
  await app.waitFor("id:fx-searchview");
  expect(app.value("id:fx-searchview-input")).toBe("Ma");
});

test("escape closes the search view while its input has focus, and it reopens", async () => {
  const app = await open("./fixture.tsx");
  await app.press("id:fx-searchview-open");
  await app.waitFor("id:fx-searchview");
  // Typing leaves the keyboard focus in the view's own input; Escape must
  // still hear the keymap binding (a text input does not consume Escape)
  // and take the same close() path as the back arrow.
  await app.type("id:fx-searchview-input", "Ma");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-searchview", { state: "gone" });
  await app.waitFor("text:Search: closed · Query: Ma · Submitted: none");
  expect(app.shows("id:fx-searchview-input")).toBe(false);
  // Reopen and close again: the binding re-binds per open.
  await app.press("id:fx-searchview-open");
  await app.waitFor("id:fx-searchview");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-searchview", { state: "gone" });
});

// --- Rich tooltip -----------------------------------------------------------
//
// fx-richtooltip: LONG-PRESS trigger with an action. The actionable official
// rich tooltip is PERSISTENT (rememberTooltipState(isPersistent = true) —
// "ideally … when there is actionable content"), so with an action and no
// explicit autoHideMs the component runs NO auto-hide timer; its dismissal
// paths are the action press and Escape (keymap when:"always", dialog.tsx's
// close path: Keyboard.dismiss() then hide). A wrapper tap deliberately does
// NOT hide an actionable tooltip; the no-action conveniences (wrapper tap
// hides, default/explicit auto-hide) live on fx-richtooltip-plain.
//
// EVENT ORDERING — why the long-press reveal is not self-canceling: the
// harness's longPress fires onLongPress and nothing else, and in nsh a
// completed long press NEVER synthesizes the follow-up press
// (touch-and-gestures.md: "The press handler does not follow"), so the
// finger lift ending the reveal gesture cannot fire the wrapper's onPress —
// no reveal-timestamp guard is needed. The hazard the ordering review
// suspected lived in the wrapper's own onPress (it hid on ANY wrapper tap
// while shown); the fix is the wrapper-tap policy above, which makes the
// actionable variant immune to even the NEXT tap.

test("a rich tooltip with an action stays open until dismissed", async () => {
  const app = await open("./fixture.tsx");
  expect(app.texts()).toContain("RT actions: 0");
  // Reveal via the fixture's long-press trigger (fx-richtooltip: action +
  // no autoHideMs → the persistent actionable tooltip).
  await app.longPress("id:fx-richtooltip");
  await app.waitFor("id:fx-richtooltip-action");
  // Persistence: 1.5 s after the reveal — well past any brief auto-hide —
  // the tooltip must still be up. No timer runs at all in this state.
  await app.wait(1500);
  expect(app.shows("id:fx-richtooltip-action")).toBe(true);
  // A wrapper tap must NOT dismiss an actionable tooltip (no accidental
  // dismissal mid-action-click); Escape and the action are its paths out.
  await app.press("id:fx-richtooltip");
  expect(app.shows("id:fx-richtooltip-action")).toBe(true);
  // The action fires exactly once and dismisses the tooltip.
  await app.press("id:fx-richtooltip-action");
  await app.waitFor("id:fx-richtooltip-action", { state: "gone" });
  await app.waitFor("text:RT actions: 1");
  expect(app.shows("id:fx-richtooltip-tooltip")).toBe(false);
});

test("escape hides the persistent rich tooltip", async () => {
  const app = await open("./fixture.tsx");
  await app.longPress("id:fx-richtooltip");
  await app.waitFor("id:fx-richtooltip-action");
  // Escape takes the dialog.tsx close path (Keyboard.dismiss() + hide);
  // the binding carries when:"always", so it would hear the key even with
  // an input focused (the tooltip itself holds none).
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-richtooltip-action", { state: "gone" });
  // The binding unbound on hide: a second Escape is inert — the action
  // counter stays at 0 (nothing re-fired), the tooltip stays gone.
  await app.keyboard.press("escape");
  expect(app.shows("id:fx-richtooltip-tooltip")).toBe(false);
  expect(app.texts()).toContain("RT actions: 0");
});

test("a plain rich tooltip hides on a wrapper tap and auto-hides", async () => {
  const app = await open("./fixture.tsx");
  // Plain variant (no action, explicit 600 ms autoHideMs): the reveal
  // survives its own long-press release…
  await app.longPress("id:fx-richtooltip-plain");
  await app.waitFor("id:fx-richtooltip-plain-tooltip");
  // …and a wrapper tap hides it early (the no-action convenience).
  await app.press("id:fx-richtooltip-plain");
  await app.waitFor("id:fx-richtooltip-plain-tooltip", { state: "gone" });
  // Reveal again: this time the auto-hide timer runs out (600 ms; the
  // wait's 3 s ceiling stands clear of it, like the snackbar timings).
  await app.longPress("id:fx-richtooltip-plain");
  await app.waitFor("id:fx-richtooltip-plain-tooltip");
  await app.waitFor("id:fx-richtooltip-plain-tooltip", { state: "gone", timeout: 3000 });
});

// fx-rt-dynamic drives `action` and `autoHideMs` from fixture signals —
// the persistence policy must be read per effect run, not captured at
// component creation (the same bug class as the floating-toolbar direction
// fix): a body capture would freeze plain-or-persistent for the tooltip's
// lifetime, so mid-show flips would never respond.

test("adding an action mid-show makes the rich tooltip persistent", async () => {
  const app = await open("./fixture.tsx");
  // Start plain: no action + 800 ms autoHideMs — it auto-hides.
  await app.longPress("id:fx-rt-dynamic");
  await app.waitFor("id:fx-rt-dynamic-tooltip");
  // Within the 800 ms window, give it an action: the effect re-runs, its
  // cleanup kills the pending timer, and the tooltip goes PERSISTENT.
  await app.press("fx-rt-dynamic-give-action");
  await app.waitFor("id:fx-rt-dynamic-action");
  // The frozen-policy bug would have hidden it at ~800 ms; persistent,
  // it must still be up well past that window.
  await app.wait(1200);
  expect(app.shows("id:fx-rt-dynamic-tooltip")).toBe(true);
  // The action is pressable while shown: it fires exactly once and
  // dismisses the tooltip.
  await app.press("id:fx-rt-dynamic-action");
  await app.waitFor("id:fx-rt-dynamic-action", { state: "gone" });
  await app.waitFor("text:RT dyn actions: 1");
  expect(app.shows("id:fx-rt-dynamic-tooltip")).toBe(false);
});

test("an explicit autoHideMs hides the rich tooltip even with an action", async () => {
  const app = await open("./fixture.tsx");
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
  const app = await open("./fixture.tsx");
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
