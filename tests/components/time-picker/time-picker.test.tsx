/**
 * Targeted validation for the token-stack time-picker rebuild (R12c): the
 * applied md.comp.time-input rows (96×72 small-corner filled fields,
 * display-medium digits, the 24dp display-large separator, the 52×72
 * tertiary-container period selector), the applied dial set + the
 * deprecated rows, the COLOR token definitions (./time-picker/tokens.ts:
 * the input, standard-dial and androidx-only vibrant leaves), the
 * real-span colors/typescale in both schemes, the 12h face's buffer
 * re-seed + segment reporting, the midnight wrap in the steppers and the
 * dialog surface's press-swallow + scrim dismissal.
 *
 * Scope discipline: the library.test.tsx keeps the time BOUNDARY
 * tests (hostile minuteStep clamps, confirm gating on the visible buffers,
 * clear semantics, stale-draft, quick-pick reseed, disabled inputs,
 * Escape-while-invalid) — none are duplicated here; this file pins what
 * the REBUILD newly guarantees (token data + the spec-true rendering).
 * Theme values asserted here come from /theme.json — the test fails if
 * either the data pipeline or theme.json drifts.
 */

import { expect, open, test } from "nsh/test";

import { TIME_PICKER_TOKENS } from "../../../src/components/time-picker/tokens";
import timePickerData from "../../../src/components/time-picker/tokens.json";

/** theme.json values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; theme.json stores 6-digit hex the engine normalizes). */
const LIGHT = {
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  onTertiaryContainer: "#31111dff",
  error: "#b3261eff",
};
const DARK = {
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  onTertiaryContainer: "#ffd8e4ff",
  error: "#f2b8b5ff",
};

/** The ERROR text the rebuild renders while the visible pair is invalid —
 * the exact string library.test.tsx pins on the 12h face. */
const ERROR_12H = "Enter a valid time: hour 1–12, minute 0–59.";

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the casts document the schema, which is ours and reviewed by tests). */
interface AppliedData {
  container: { elevation: string; shape: string; padding: number };
  headline: { typeRole: string };
  field: {
    container: { width: number; height: number; shape: string };
    label: { typeRole: string };
    focus: { outlineWidth: number };
  };
  separator: { width: number; typeRole: string };
  periodSelector: {
    container: { width: number; height: number; shape: string };
    outline: { width: number };
    label: { typeRole: string };
    startGap: number;
  };
  supportingText: { typeRole: string; topGap: number };
  dialog: { title: { typeRole: string }; actionsGap: number };
  disabled: { contentOpacity: number; outlineOpacity: number };
}
const A = timePickerData as unknown as AppliedData;

test("data pins: the applied md.comp.time-input rows the renderer resolves through", () => {
  // The container rows are the DIALOG card's (apiMapping.TimeInput).
  expect(A.container.elevation).toBe("level3");
  expect(A.container.shape).toBe("extraLarge");
  expect(A.container.padding).toBe(24);
  // The field: the official filled 96×72 small-corner box + focus rows.
  expect(A.field.container.width).toBe(96);
  expect(A.field.container.height).toBe(72);
  expect(A.field.container.shape).toBe("small");
  expect(A.field.label.typeRole).toBe("displayMedium");
  expect(A.field.focus.outlineWidth).toBe(2);
  // The separator between the fields.
  expect(A.separator.width).toBe(24);
  expect(A.separator.typeRole).toBe("displayLarge");
  // The 12h period selector.
  expect(A.periodSelector.container.width).toBe(52);
  expect(A.periodSelector.container.height).toBe(72);
  expect(A.periodSelector.container.shape).toBe("small");
  expect(A.periodSelector.outline.width).toBe(1);
  expect(A.periodSelector.label.typeRole).toBe("titleMedium");
  expect(A.periodSelector.startGap).toBe(12);
  // Headline (the `label` slot) + supporting text (androidx top gap).
  expect(A.headline.typeRole).toBe("labelMedium");
  expect(A.supportingText.typeRole).toBe("bodySmall");
  expect(A.supportingText.topGap).toBe(7);
  // The dialog wrapper's borrowed rows + the projected disabled treatment.
  expect(A.dialog.title.typeRole).toBe("headlineSmall");
  expect(A.dialog.actionsGap).toBe(8);
  expect(A.disabled.contentOpacity).toBe(0.38);
  expect(A.disabled.outlineOpacity).toBe(0.12);
});

test("data pins: the dial set's baseline rows and the deprecated rows are recorded", () => {
  const dial = timePickerData.dial as unknown as {
    applied: boolean;
    container: { elevation: string; shape: string };
    clockDial: { size: number; selector: { handle: { size: number }; track: { width: number } } };
    timeSelector: { selectedContainer: string; width: number; height: number; labelTypeRole: string };
    periodSelector: { verticalWidth: number; verticalHeight: number; horizontalWidth: number; horizontalHeight: number };
  };
  // Wave 7 applied the dial set; the row pins below still hold.
  expect(dial.applied).toBe(true);
  expect(dial.container.elevation).toBe("level3");
  expect(dial.container.shape).toBe("extraLarge");
  expect(dial.clockDial.size).toBe(256);
  expect(dial.clockDial.selector.handle.size).toBe(48);
  expect(dial.clockDial.selector.track.width).toBe(2);
  expect(dial.timeSelector.width).toBe(96);
  expect(dial.timeSelector.height).toBe(80);
  expect(dial.timeSelector.labelTypeRole).toBe("displayLarge");
  expect(dial.periodSelector.verticalWidth).toBe(52);
  expect(dial.periodSelector.verticalHeight).toBe(80);
  expect(dial.periodSelector.horizontalWidth).toBe(216);
  expect(dial.periodSelector.horizontalHeight).toBe(38);
  const dep = timePickerData.deprecated as unknown as { surfaceTint: string; dialTypoRows: string };
  // The hub's own annotations, quoted:
  expect(dep.surfaceTint).toContain("Deprecated as part of the update");
  expect(dep.dialTypoRows).toContain("typo in name");
});

test("spans (light): the separator, the selector halves, the draft line and the error hint carry the set's roles", async () => {
  const app = await open("../../../playground/fixtures/library.tsx");
  // Seed the committed value while closed, open, flip to the 12h face —
  // the segments render (the 24h input has none, hub guidelines).
  await app.press("id:fx-timedialog-seed");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  await app.press("id:fx-timedialog-variant");
  // AM selected: on-tertiary-container; PM unselected: on-surface-variant.
  expect(app.spanStyle("id:fx-timedialog-input-ampm-AM >> text:AM").color).toBe(
    LIGHT.onTertiaryContainer,
  );
  expect(app.spanStyle("id:fx-timedialog-input-ampm-PM >> text:PM").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  // The draft line rides the dialog set's supporting text (on-surface-variant).
  expect(app.spanStyle("id:fx-timedialog-draft >> text:09:05 · 9:05 AM").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  // The separator is on-surface (the standalone input's own separator span).
  expect(app.spanStyle("id:fx-timeinput-separator >> text::").color).toBe(LIGHT.onSurface);
  // The invalid range hint rides the androidx error color.
  await app.type("id:fx-timedialog-input-hour", "13");
  expect(app.spanStyle(`id:fx-timedialog-input-error >> text:${ERROR_12H}`).color).toBe(
    LIGHT.error,
  );
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-timedialog", { state: "gone" });
});

test("typescale: display-large separator, title-medium segments, headline-small title, body-medium draft, body-small hint", async () => {
  const app = await open("../../../playground/fixtures/library.tsx");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  // The dialog title: headline-small (the md.comp.dialog headline row).
  const title = app.spanStyle("id:fx-timedialog-headline >> text:Select time");
  expect(title.fontSize).toBe(24);
  expect(title.fontWeight).toBe(400);
  // The draft line: body-medium.
  const draft = app.spanStyle("id:fx-timedialog-draft >> text:No time selected");
  expect(draft.fontSize).toBe(14);
  expect(draft.fontWeight).toBe(400);
  // The separator: display-large (the official ":" typography).
  const separator = app.spanStyle("id:fx-timeinput-separator >> text::");
  expect(separator.fontSize).toBe(57);
  expect(separator.fontWeight).toBe(400);
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-timedialog", { state: "gone" });
  // The segment labels: title-medium (needs the 12h face).
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  await app.press("id:fx-timedialog-variant");
  const segment = app.spanStyle("id:fx-timedialog-input-ampm-AM >> text:AM");
  expect(segment.fontSize).toBe(16);
  expect(segment.fontWeight).toBe(500);
  // The invalid hint: body-small.
  await app.type("id:fx-timedialog-input-hour", "13");
  const hint = app.spanStyle(`id:fx-timedialog-input-error >> text:${ERROR_12H}`);
  expect(hint.fontSize).toBe(12);
  expect(hint.fontWeight).toBe(400);
});

test("appearance: dark scheme re-resolves the same spans", async () => {
  const app = await open("../../../playground/fixtures/library.tsx");
  await app.setColorScheme("dark");
  await app.press("id:fx-timedialog-seed");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  await app.press("id:fx-timedialog-variant");
  expect(app.spanStyle("id:fx-timedialog-input-ampm-AM >> text:AM").color).toBe(
    DARK.onTertiaryContainer,
  );
  expect(app.spanStyle("id:fx-timedialog-input-ampm-PM >> text:PM").color).toBe(
    DARK.onSurfaceVariant,
  );
  expect(app.spanStyle("id:fx-timedialog-draft >> text:09:05 · 9:05 AM").color).toBe(
    DARK.onSurfaceVariant,
  );
  expect(app.spanStyle("id:fx-timeinput-separator >> text::").color).toBe(DARK.onSurface);
  await app.type("id:fx-timedialog-input-hour", "13");
  expect(app.spanStyle(`id:fx-timedialog-input-error >> text:${ERROR_12H}`).color).toBe(
    DARK.error,
  );
});

test("12h face: a flip with a value re-seeds the buffers; the segments report through the draft", async () => {
  const app = await open("../../../playground/fixtures/library.tsx");
  await app.press("id:fx-timedialog-seed");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  await app.waitFor("text:09:05 · 9:05 AM");
  // Flip to the 12h clock while open: the buffers re-seed into the face
  // form ("9", not "09") with the value's own half-day.
  await app.press("id:fx-timedialog-variant");
  expect(app.value("id:fx-timedialog-input-hour")).toBe("9");
  expect(app.value("id:fx-timedialog-input-minute")).toBe("05");
  // Positive control (checkbox false-pass precedent): the PM segment
  // reports through the commit path — the draft moves to 21:05.
  await app.press("id:fx-timedialog-input-ampm-PM");
  await app.waitFor("text:21:05 · 9:05 PM");
  // Flipping back re-seeds the 24h buffers from the same draft.
  await app.press("id:fx-timedialog-variant");
  expect(app.value("id:fx-timedialog-input-hour")).toBe("21");
  expect(app.value("id:fx-timedialog-input-minute")).toBe("05");
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-timedialog", { state: "gone" });
});

test("steppers wrap across midnight: 00:01 → 00:00 → 23:59", async () => {
  const app = await open("../../../playground/fixtures/library.tsx");
  // Seed one minute past midnight, then step back over the boundary.
  await app.press("id:fx-timeinput-step-up");
  await app.waitFor("text:Time: 00:01 · Valid: yes · Step: default");
  await app.press("id:fx-timeinput-step-down");
  await app.waitFor("text:Time: 00:00 · Valid: yes · Step: default");
  await app.press("id:fx-timeinput-step-down");
  await app.waitFor("text:Time: 23:59 · Valid: yes · Step: default");
  // The visible buffers followed the wrap, zero-padded on the 24h clock.
  expect(app.value("id:fx-timeinput-hour")).toBe("23");
  expect(app.value("id:fx-timeinput-minute")).toBe("59");
});

test("dialog surface: the card swallows presses; the scrim tap dismisses without committing", async () => {
  const app = await open("../../../playground/fixtures/library.tsx");
  await app.press("id:fx-timedialog-open");
  await app.waitFor("id:fx-timedialog");
  // The card is a non-interactive container that swallows presses so they
  // never reach the scrim (the dialog.json ruling): the dialog stays open.
  await app.press("id:fx-timedialog");
  expect(app.shows("id:fx-timedialog")).toBe(true);
  expect(app.texts()).toContain("Time committed: none");
  // The scrim walks onDismiss (keyboard dismissed first) — nothing is
  // committed by a dismissal.
  await app.press("id:fx-timedialog-scrim");
  await app.waitFor("id:fx-timedialog", { state: "gone" });
  expect(app.texts()).toContain("Time committed: none");
});

// ---------------------------------------------------------------------------
// Wave 7 — the DIAL surface (md.comp.time-picker: TimePicker,
// SwitchableTimePicker, TimeScroll, vibrant, uncontained; the dial-mode
// dialog). Fixture: playground/fixtures/time-picker.tsx.
//
// The suite has three layers, on purpose: PURE geometry pins (no app, the
// angle mapping must be right on its own), DATA pins (the token JSON the
// renderer resolves), and REAL INTERACTIONS (press a number, drag the face,
// toggle the mode) whose results come back through the components' own
// captions.
// ---------------------------------------------------------------------------

import {
  DIAL_METRICS,
  dialBearing,
  dialHourFromSector,
  dialLabelSelected,
  dialLabels,
  dialPoint,
  dialRingFromPoint,
  dialValueFromPoint,
  timePickerColors,
  timePickerMetrics,
} from "../../../src/components/time-picker/index";

/** `expect` has no tolerance matcher: compare to 3 decimals. */
const round3 = (n: number): number => Math.round(n * 1000) / 1000;

/** theme.json values the dial assertions pin to (spanStyle reports
 * `#rrggbbaa`; theme.json stores 6-digit hex the engine normalizes). */
const DIAL_LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  onSurface: "#1d1b20ff",
  onPrimaryContainer: "#21005dff",
  onPrimaryVariant: "#49454fff",
};
const DIAL_DARK = {
  primary: "#d0bcffff",
  onPrimary: "#381e72ff",
  onSurface: "#e6e0e9ff",
  onPrimaryContainer: "#eaddffff",
};

test("dial geometry: the bearing is clockwise from 12 o'clock in [0, 360)", () => {
  // The four cardinals: up 0, right 90, down 180, left 270.
  expect(dialBearing(0, -1)).toBe(0);
  expect(dialBearing(1, 0)).toBe(90);
  expect(dialBearing(0, 1)).toBe(180);
  expect(dialBearing(-1, 0)).toBe(270);
  // Clockwise growth between them, and the wrap back to 0.
  expect(round3(dialBearing(1, -1))).toBe(45);
  expect(round3(dialBearing(-1, -1))).toBe(315);
  expect(round3(dialBearing(-0.0001, -1))).toBe(359.994);
  // Scaled points keep the bearing (it is an angle, not a position).
  expect(dialBearing(0, -50)).toBe(0);
  expect(dialBearing(0, 50)).toBe(180);
});

test("dial geometry: valueFromPoint quantizes per phase and granularity", () => {
  // Minutes: a TAP snaps to the 5-minute marks, a DRAG to the minute.
  expect(dialValueFromPoint(0, -1, "minute")).toBe(0);
  expect(dialValueFromPoint(0.5, -1, "minute")).toBe(5);
  expect(dialValueFromPoint(1, 0, "minute")).toBe(15);
  expect(dialValueFromPoint(0, 1, "minute")).toBe(30);
  expect(dialValueFromPoint(-1, 0, "minute")).toBe(45);
  expect(dialValueFromPoint(0.6, -1, "minute", "precise")).toBe(5);
  expect(dialValueFromPoint(0.1, -1, "minute", "precise")).toBe(1);
  expect(dialValueFromPoint(-0.1, -1, "minute", "precise")).toBe(59);
  // Same point, both granularities: the DRAG resolves the minute the TAP
  // snaps. (0.1, -1) is 5.7 degrees past twelve — 1 precise, 0 snapped.
  expect(dialValueFromPoint(0.1, -1, "minute", "tick")).toBe(0);
  // Hours: the 12-hour face number (12 at the top), one per 30° sector.
  expect(dialValueFromPoint(0, -1, "hour")).toBe(12);
  expect(dialValueFromPoint(1, 0, "hour")).toBe(3);
  expect(dialValueFromPoint(0, 1, "hour")).toBe(6);
  expect(dialValueFromPoint(-1, 0, "hour")).toBe(9);
  // Near the top from either side, still 12 (the wrap, not 0).
  expect(dialValueFromPoint(0.1, -1, "hour")).toBe(12);
  expect(dialValueFromPoint(-0.1, -1, "hour")).toBe(12);
});

test("dial geometry: pointForValue round-trips every hour and minute", () => {
  for (let h = 0; h < 24; h++) {
    const at = dialPoint("hour", h, 24);
    expect(dialValueFromPoint(at.x, at.y, "hour")).toBe(
      h % 12 === 0 ? 12 : h % 12,
    );
  }
  for (let m = 0; m < 60; m++) {
    const at = dialPoint("minute", m, 24);
    expect(dialValueFromPoint(at.x, at.y, "minute", "precise")).toBe(m);
  }
  // The handle rides the value's own ring: outer for 0-11, inner for 12-23,
  // and the minute phase always the outer one.
  expect(dialRingFromPoint(dialPoint("hour", 7, 24).x, dialPoint("hour", 7, 24).y)).toBe("outer");
  expect(dialRingFromPoint(dialPoint("hour", 19, 24).x, dialPoint("hour", 19, 24).y)).toBe("inner");
  expect(dialRingFromPoint(dialPoint("minute", 30, 24).x, dialPoint("minute", 30, 24).y)).toBe("outer");
  // 7 o'clock is DOWN-LEFT (210 degrees clockwise from twelve).
  expect(dialPoint("hour", 7, 24).y).toBeGreaterThan(0);
  expect(dialPoint("hour", 7, 24).x).toBeLessThan(0);
  expect(round3(dialPoint("hour", 6, 24).x)).toBe(0);
  expect(round3(dialPoint("minute", 30, 24).y)).toBe(DIAL_METRICS.outerRadius);
});

test("dial geometry: the 24h rings split at androidx's 74dp and map to 0-11 / 12-23", () => {
  // The 12 o'clock outer slot is MIDNIGHT (hour 0), the inner one NOON.
  expect(dialHourFromSector(12, "outer", 24, "AM")).toBe(0);
  expect(dialHourFromSector(12, "inner", 24, "AM")).toBe(12);
  expect(dialHourFromSector(1, "outer", 24, "AM")).toBe(1);
  expect(dialHourFromSector(1, "inner", 24, "AM")).toBe(13);
  expect(dialHourFromSector(11, "inner", 24, "AM")).toBe(23);
  // The 12h clock ignores the ring and keeps the period's half-day.
  expect(dialHourFromSector(12, "outer", 12, "AM")).toBe(0);
  expect(dialHourFromSector(12, "outer", 12, "PM")).toBe(12);
  expect(dialHourFromSector(9, "outer", 12, "PM")).toBe(21);
  // The ring split itself (androidx MaxDistance 74dp).
  expect(dialRingFromPoint(0, -73)).toBe("inner");
  expect(dialRingFromPoint(0, -74)).toBe("outer");
  expect(dialRingFromPoint(60, 40)).toBe("inner"); // 72.1dp
  expect(dialRingFromPoint(60, 50)).toBe("outer"); // 78.1dp
});

test("dial geometry: the label sets are 12 outer hours, 12 inner hours (24h) and 12 minute marks", () => {
  const h12 = dialLabels("hour", 12);
  expect(h12.length).toBe(12);
  expect(h12.map((l) => l.value).join(",")).toBe("12,1,2,3,4,5,6,7,8,9,10,11");
  expect(h12.every((l) => l.ring === "outer")).toBe(true);
  const h24 = dialLabels("hour", 24);
  expect(h24.length).toBe(24);
  expect(h24.slice(12).map((l) => l.value).join(",")).toBe("12,13,14,15,16,17,18,19,20,21,22,23");
  expect(h24.slice(12).every((l) => l.ring === "inner")).toBe(true);
  const mins = dialLabels("minute", 24);
  expect(mins.length).toBe(12);
  expect(mins.map((l) => l.text).join(",")).toBe("00,05,10,15,20,25,30,35,40,45,50,55");
  // Every label sits where its own value's handle goes.
  for (const label of mins) {
    const at = dialPoint("minute", label.value, 24);
    expect(Math.round(label.x)).toBe(Math.round(at.x));
    expect(Math.round(label.y)).toBe(Math.round(at.y));
  }
  // The highlight: the value's ring + printed number, minutes rounded to 5.
  const label7 = h24[7];
  expect(dialLabelSelected(label7, 7, 0, 24)).toBe(true);
  expect(dialLabelSelected(label7, 19, 0, 24)).toBe(false);
  const inner19 = h24.find((l) => l.ring === "inner" && l.value === 19)!;
  expect(dialLabelSelected(inner19, 19, 0, 24)).toBe(true);
  const minute30 = mins.find((l) => l.value === 30)!;
  expect(dialLabelSelected(minute30, 0, 32, 24)).toBe(true);
  expect(dialLabelSelected(minute30, 0, 38, 24)).toBe(false);
});

test("data pins: the dial set is APPLIED and carries its geometry + citation rows", () => {
  const dial = timePickerData.dial as unknown as {
    applied: boolean;
    container: { elevation: string; shape: string; padding: number };
    clockDial: {
      size: number;
      labelTypeRole: string;
      outerRadius: number;
      innerRadius: number;
      ringSplit: number;
      selector: { handle: { size: number }; center: { size: number }; track: { width: number } };
      minuteTick: { count: number; size: number; majorEvery: number };
    };
    timeSelector: {
      width: number;
      width24hVertical: number;
      height: number;
      labelTypeRole: string;
      separator: { width: number };
    };
    periodSelector: {
      verticalWidth: number;
      verticalHeight: number;
      horizontalWidth: number;
      horizontalHeight: number;
      labelTypeRole: string;
    };
    vertical: { displayToDial: number; bottomMargin: number };
    periodAnatomy: { decision: string; hourRingSplit: string };
  };
  expect(dial.applied).toBe(true);
  expect(dial.container.elevation).toBe("level3");
  expect(dial.container.shape).toBe("extraLarge");
  expect(dial.container.padding).toBe(24);
  expect(dial.clockDial.size).toBe(256);
  expect(dial.clockDial.labelTypeRole).toBe("bodyLarge");
  // The three androidx-only numbers the interaction needs, cited.
  expect(dial.clockDial.outerRadius).toBe(101);
  expect(dial.clockDial.innerRadius).toBe(69);
  expect(dial.clockDial.ringSplit).toBe(74);
  expect(dial.clockDial.selector.handle.size).toBe(48);
  expect(dial.clockDial.selector.center.size).toBe(8);
  expect(dial.clockDial.selector.track.width).toBe(2);
  expect(dial.clockDial.minuteTick.count).toBe(60);
  expect(dial.clockDial.minuteTick.size).toBe(124);
  expect(dial.clockDial.minuteTick.majorEvery).toBe(5);
  expect(dial.timeSelector.width).toBe(96);
  expect(dial.timeSelector.width24hVertical).toBe(114);
  expect(dial.timeSelector.height).toBe(80);
  expect(dial.timeSelector.labelTypeRole).toBe("displayLarge");
  expect(dial.timeSelector.separator.width).toBe(24);
  expect(dial.periodSelector.verticalWidth).toBe(52);
  // The dial's period column is the 80dp one (the input's is 72dp).
  expect(dial.periodSelector.verticalHeight).toBe(80);
  expect(dial.periodSelector.horizontalWidth).toBe(216);
  expect(dial.periodSelector.horizontalHeight).toBe(38);
  expect(dial.periodSelector.labelTypeRole).toBe("titleMedium");
  expect(dial.vertical.displayToDial).toBe(36);
  expect(dial.vertical.bottomMargin).toBe(24);
  // The anatomy decisions this wave made are recorded, not implied.
  expect(dial.periodAnatomy.decision).toContain("display row");
  expect(dial.periodAnatomy.hourRingSplit).toContain("OUTER ring of hours 0-11");
  // The deprecated rows stay recorded and unapplied.
  const dep = timePickerData.deprecated as unknown as { surfaceTint: string; dialTypoRows: string };
  expect(dep.surfaceTint).toContain("Deprecated as part of the update");
  expect(dep.dialTypoRows).toContain("typo in name");
});

test("data pins: the vibrant / uncontained / scroll rows are androidx-cited and hub-silent", () => {
  const v = timePickerData.vibrant as unknown as {
    geometry: {
      source: string;
      fieldWidth: number;
      fieldWidthPortrait24h: number;
      fieldHeight: number;
      separatorWidth: number;
      periodSelectorWidth: number;
      periodSelectorHeight: number;
      shape: string;
      periodSelectorShape: string;
      uncontainedFieldHeight: number;
      scrollItemHeight: number;
    };
  };
  // androidx's Expressive geometry (the hub publishes none of it); the
  // vibrant COLOR leaves are token definitions (the token test below) cited
  // to TimePicker.kt in their header.
  expect(v.geometry.source).toContain("androidx");
  expect(v.geometry.fieldWidth).toBe(100);
  expect(v.geometry.fieldWidthPortrait24h).toBe(132);
  expect(v.geometry.fieldHeight).toBe(120);
  expect(v.geometry.separatorWidth).toBe(16);
  expect(v.geometry.periodSelectorWidth).toBe(56);
  expect(v.geometry.periodSelectorHeight).toBe(120);
  expect(v.geometry.shape).toBe("large");
  expect(v.geometry.periodSelectorShape).toBe("full");
  expect(v.geometry.uncontainedFieldHeight).toBe(136);
  expect(v.geometry.scrollItemHeight).toBe(60);

  const u = timePickerData.uncontained as unknown as {
    deltas: { containerColor: null; containerElevation: null; containerShape: null; containerPadding: number; fieldHeight: number; scrollItemHeight: number };
  };
  expect(u.deltas.containerColor).toBe(null);
  expect(u.deltas.containerElevation).toBe(null);
  expect(u.deltas.containerShape).toBe(null);
  expect(u.deltas.containerPadding).toBe(0);
  expect(u.deltas.fieldHeight).toBe(136);
  expect(u.deltas.scrollItemHeight).toBe(60);

  const ts = timePickerData.timeScroll as unknown as {
    fieldWidth: number;
    fieldHeight: number;
    itemHeight: number;
    itemHeightUncontained: number;
    labelTypeRole: string;
  };
  expect(ts.fieldWidth).toBe(100);
  expect(ts.fieldHeight).toBe(120);
  expect(ts.itemHeight).toBe(52);
  expect(ts.itemHeightUncontained).toBe(60);
  expect(ts.labelTypeRole).toBe("displayLarge");
});

test("token definitions: the color tables are component tokens whose paths are the override keys", () => {
  // The color tables moved out of time-picker.json into
  // ./time-picker/tokens.ts (the checkbox/menu migration pattern). The
  // definition is pure data — walkable without a mounted app; role values
  // are probed in the fixture (its evidence-boundary header).
  const paths: string[] = [];
  const leafKinds: Record<string, string> = {};
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        const path = prefix.concat(key).join(".");
        paths.push(path);
        leafKinds[path] = kind(value);
      }
    }
  };
  walk(TIME_PICKER_TOKENS as Record<string, unknown>, ["comp", "time-picker"]);
  // The input set.
  expect(paths).toContain("comp.time-picker.container");
  expect(paths).toContain("comp.time-picker.field.container");
  expect(paths).toContain("comp.time-picker.field.focus.outline");
  expect(paths).toContain("comp.time-picker.field.hover.stateLayer");
  expect(paths).toContain("comp.time-picker.separator");
  expect(paths).toContain("comp.time-picker.periodSelector.outline");
  expect(paths).toContain("comp.time-picker.periodSelector.selected.container");
  expect(paths).toContain("comp.time-picker.periodSelector.unselected.container");
  expect(paths).toContain("comp.time-picker.periodSelector.stateLayer.selected");
  expect(paths).toContain("comp.time-picker.supportingText.error");
  expect(paths).toContain("comp.time-picker.dialog.scrim");
  expect(paths).toContain("comp.time-picker.scroll.selectedContent");
  // The standard dial set.
  expect(paths).toContain("comp.time-picker.dial.container");
  expect(paths).toContain("comp.time-picker.dial.clockDial.container");
  expect(paths).toContain("comp.time-picker.dial.clockDial.handle");
  expect(paths).toContain("comp.time-picker.dial.timeSelector.selectedContainer");
  expect(paths).toContain("comp.time-picker.dial.timeSelector.separator");
  expect(paths).toContain("comp.time-picker.dial.periodSelector.selectedContainer");
  // The androidx-only vibrant set (hub-silent).
  expect(paths).toContain("comp.time-picker.vibrant.container");
  expect(paths).toContain("comp.time-picker.vibrant.clockDial.container");
  expect(paths).toContain("comp.time-picker.vibrant.timeSelector.selectedLabel");
  expect(paths).toContain("comp.time-picker.vibrant.periodSelector.unselectedContainer");
  expect(paths).toContain("comp.time-picker.vibrant.input.fieldErrorContainer");
  expect(paths).toContain("comp.time-picker.vibrant.scroll.selectedContent");
  // Every leaf is a system-role reference except the transparent
  // unselected containers (literal null) and the scrim derivation.
  expect(leafKinds["comp.time-picker.field.container"]).toBe("reference");
  expect(leafKinds["comp.time-picker.supportingText.error"]).toBe("reference");
  expect(leafKinds["comp.time-picker.vibrant.periodSelector.unselectedContainer"]).toBe("reference");
  expect(leafKinds["comp.time-picker.periodSelector.unselected.container"]).toBe("literal");
  expect(leafKinds["comp.time-picker.dial.periodSelector.unselectedContainer"]).toBe("literal");
  expect(leafKinds["comp.time-picker.dialog.scrim"]).toBe("derive");
  // The two period-selector forms keep distinct override paths (the input's
  // 52x72 and the dial's 52x80 differ only in geometry, which stays in the
  // JSON); the colors are the same rows.
  const def = TIME_PICKER_TOKENS as unknown as Record<string, any>;
  expect(def.periodSelector.unselected.container).toBe(null);
  expect(def.dial.periodSelector.unselectedContainer).toBe(null);
});

test("metrics: standard / vibrant / uncontained / scroll geometry resolve from the data", () => {
  // The dial: the hub's 96x80 selectors, 114dp on the 24h face, 24dp
  // separator, the 52x80 period column, 24dp container padding.
  const std = timePickerMetrics({ kind: "dial", is24: true });
  expect(std.fieldW).toBe(114);
  expect(std.fieldH).toBe(80);
  expect(std.sepW).toBe(24);
  expect(std.periodW).toBe(52);
  expect(std.periodH).toBe(80);
  expect(std.padding).toBe(24);
  expect(std.contained).toBe(true);
  expect(std.displayToDial).toBe(36);
  expect(timePickerMetrics({ kind: "dial", is24: false }).fieldW).toBe(96);
  // Vibrant: androidx's Expressive metrics.
  const vib = timePickerMetrics({ kind: "dial", vibrant: true, is24: true });
  expect(vib.fieldW).toBe(132);
  expect(vib.fieldH).toBe(120);
  expect(vib.sepW).toBe(16);
  expect(vib.periodW).toBe(56);
  expect(vib.periodH).toBe(120);
  expect(vib.contained).toBe(true);
  expect(vib.shape).toBe("large");
  expect(vib.periodShape).toBe("full");
  expect(timePickerMetrics({ kind: "dial", vibrant: true, is24: false }).fieldW).toBe(100);
  // Uncontained: the container rows are GONE (not recolored).
  const bare = timePickerMetrics({ kind: "dial", contained: false });
  expect(bare.contained).toBe(false);
  expect(bare.padding).toBe(0);
  // The input keeps its own rows: 96x72 fields, 24dp separator, 52x72.
  const input = timePickerMetrics({ kind: "input" });
  expect(input.fieldW).toBe(96);
  expect(input.fieldH).toBe(72);
  expect(input.periodH).toBe(72);
  expect(timePickerMetrics({ kind: "input", vibrant: true }).fieldH).toBe(120);
  // The scroll field: 120dp tall, 52dp rows; the uncontained one 136/60.
  expect(timePickerMetrics({ kind: "scroll", contained: true }).fieldH).toBe(120);
  expect(timePickerMetrics({ kind: "scroll", contained: true }).itemH).toBe(52);
  expect(timePickerMetrics({ kind: "scroll", contained: false }).fieldH).toBe(136);
  expect(timePickerMetrics({ kind: "scroll", contained: false }).itemH).toBe(60);
});

test("dial interaction: pressing a number reports it and advances hour -> minute", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  // Seeded 09:30, hour phase. The hour numbers are all there (12 outer + 12
  // inner on the 24h clock), each its own 48x48 target.
  await app.waitFor("id:tp-dial-hour-7");
  await app.waitFor("id:tp-dial-hour-19-inner");
  expect(app.count("id:tp-dial-hour-12")).toBe(1);
  // Press the outer 7: the value reports AND the phase advances to minutes.
  await app.press("id:tp-dial-hour-7");
  await app.waitFor("text:Value: 07:30 · Phase: minute");
  // The minute ring replaced the hour rings.
  await app.waitFor("id:tp-dial-minute-45");
  expect(app.shows("id:tp-dial-hour-7")).toBe(false);
  await app.press("id:tp-dial-minute-45");
  await app.waitFor("text:Value: 07:45 · Phase: minute");
  // The inner 24h ring reaches the PM hours.
  await app.press("id:tp-hour-field");
  await app.press("id:tp-dial-hour-19-inner");
  await app.waitFor("text:Value: 19:45 · Phase: minute");
  // The 12 o'clock outer ring corner is midnight, the inner one noon.
  await app.press("id:tp-hour-field");
  await app.press("id:tp-dial-hour-12");
  await app.waitFor("text:Value: 00:45 · Phase: minute");
  await app.press("id:tp-hour-field");
  await app.press("id:tp-dial-hour-12-inner");
  await app.waitFor("text:Value: 12:45 · Phase: minute");
});

test("dial interaction: a drag maps the bearing on the minute phase", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  await app.waitFor("id:tpdrag-dial");
  // The drag starts at the middle of the face and ends 80dp away: the
  // resulting bearing is the value, quadrant by quadrant.
  await app.drag("id:tpdrag-dial", { x: 0, y: 80 });
  await app.waitFor("text:Value: 00:30");
  await app.drag("id:tpdrag-dial", { x: 80, y: 0 });
  await app.waitFor("text:Value: 00:15");
  await app.drag("id:tpdrag-dial", { x: -80, y: 0 });
  await app.waitFor("text:Value: 00:45");
  await app.drag("id:tpdrag-dial", { x: 0, y: -80 });
  await app.waitFor("text:Value: 00:00");
});

test("dial interaction: 12h numbers keep the period, and the AM/PM column moves it", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  // Seeded 21:05 — the 12h face shows 9 and the PM half is checked.
  await app.waitFor("id:tp12-dial-hour-9");
  await app.press("id:tp12-dial-hour-7");
  await app.waitFor("text:Value: 19:05");
  await app.press("id:tp12-ampm-AM");
  await app.waitFor("text:Value: 07:05");
  // And the ring has no inner half on this clock.
  expect(app.shows("id:tp12-dial-hour-19-inner")).toBe(false);
});

test("dial interaction: value + phase survive the switchable's mode swap", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  await app.waitFor("id:tps-clock-dial-hour-7");
  expect(app.texts()).toContain("Value: 09:30 · Mode: dial");
  await app.press("id:tps-clock-dial-hour-7");
  await app.waitFor("text:Value: 07:30 · Mode: dial");
  // To the input: the same value, and the input's own fields show it.
  await app.press("id:tps-toggle");
  await app.waitFor("text:Value: 07:30 · Mode: input");
  expect(app.value("id:tps-input-hour")).toBe("07");
  expect(app.value("id:tps-input-minute")).toBe("30");
  // A typed edit flows back through the same onChange.
  await app.clear("id:tps-input-minute");
  await app.type("id:tps-input-minute", "45");
  await app.waitFor("text:Value: 07:45 · Mode: input");
  // Back to the dial: the value AND the minute phase it was left on.
  await app.press("id:tps-toggle");
  await app.waitFor("text:Value: 07:45 · Mode: dial");
  await app.waitFor("id:tps-clock-dial-minute-45");
  expect(app.shows("id:tps-clock-dial-hour-7")).toBe(false);
});

test("dial interaction: the scroll field reports the wheel it lands on", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  await app.waitFor("id:tpscroll-hour");
  expect(app.texts()).toContain("Value: 08:20");
  // One row is 52dp: a 60dp drag moves the wheel by one hour.
  await app.drag("id:tpscroll-hour", { x: 0, y: -60 });
  await app.waitFor("text:Value: 09:20");
  // Two rows back for the minutes (104dp).
  await app.drag("id:tpscroll-minute", { x: 0, y: -104 });
  await app.waitFor("text:Value: 09:22");
  // Down again: the wheel walks back.
  await app.drag("id:tpscroll-hour", { x: 0, y: 60 });
  await app.waitFor("text:Value: 08:22");
});

test("dial interaction: the dialog hosts the dial when asked and never commits nothing", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  expect(app.texts()).toContain("Committed: none");
  await app.press("id:tpdialog-open");
  await app.waitFor("id:tpdialog");
  // The dial mode mounts the clock, not the input.
  await app.waitFor("id:tpdialog-clock-dial-hour-10");
  expect(app.shows("id:tpdialog-input")).toBe(false);
  await app.press("id:tpdialog-clock-dial-hour-10");
  await app.waitFor("text:10:00 · 10:00 AM");
  await app.press("id:tpdialog-confirm");
  await app.waitFor("id:tpdialog", { state: "gone" });
  expect(app.texts()).toContain("Committed: 10:00");
});

test("dial a11y: numbers are labeled by value and total, disabled gates them", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  expect(app.shows("label:Hour 7 of 24")).toBe(true);
  expect(app.shows("label:Hour 19 of 24")).toBe(true);
  // The disabled dial keeps its numbers rendered but inert.
  await app.waitFor("id:tpdis-dial-hour-7");
  expect(app.enabled("id:tpdis-dial-hour-7")).toBe(false);
  expect(app.enabled("id:tpdis-hour-field")).toBe(false);
  // The 12h dial's period halves follow the same gate.
  expect(app.enabled("id:tp12-ampm-AM")).toBe(true);
});

test("dial colors (light): the selected number rides the handle, the rest on-surface", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  // Seeded 09:30, hour phase: the outer 9 is the selected number.
  await app.waitFor("id:tp-dial-hour-9");
  expect(app.spanStyle("id:tp-dial-hour-9 >> text:9").color).toBe(DIAL_LIGHT.onPrimary);
  expect(app.spanStyle("id:tp-dial-hour-7 >> text:7").color).toBe(DIAL_LIGHT.onSurface);
  // The display row: the active (hour) field wears primary-container's label,
  // the inactive minute field on-surface.
  expect(app.spanStyle("id:tp-hour-field >> text:09").color).toBe(DIAL_LIGHT.onPrimaryContainer);
  expect(app.spanStyle("id:tp-minute-field >> text:30").color).toBe(DIAL_LIGHT.onSurface);
  // The 12h period column: selected half tertiary-container's label.
  await app.waitFor("id:tp12-ampm-PM");
  expect(app.spanStyle("id:tp12-ampm-PM >> text:PM").color).toBe("#31111dff");
  expect(app.spanStyle("id:tp12-ampm-AM >> text:AM").color).toBe(DIAL_LIGHT.onPrimaryVariant);
});

test("dial colors (dark): the same roles re-resolve through the theme", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  await app.setColorScheme("dark");
  await app.waitFor("id:tp-dial-hour-9");
  expect(app.spanStyle("id:tp-dial-hour-9 >> text:9").color).toBe(DIAL_DARK.onPrimary);
  expect(app.spanStyle("id:tp-dial-hour-7 >> text:7").color).toBe(DIAL_DARK.onSurface);
  expect(app.spanStyle("id:tp-hour-field >> text:09").color).toBe(DIAL_DARK.onPrimaryContainer);
});

test("vibrant: the resolver swaps the container, the dial and the display-label rows", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  // The standard set: surface-container-high card, surface-container-highest
  // face, on-primary selected number, primary-container active display.
  expect(app.spanStyle("id:probe-std-container >> text:probe-std-container").color).toBe("#ece6f0ff");
  expect(app.spanStyle("id:probe-std-dial >> text:probe-std-dial").color).toBe("#e6e0e9ff");
  expect(app.spanStyle("id:probe-std-dial-selected >> text:probe-std-dial-selected").color).toBe(
    DIAL_LIGHT.onPrimary,
  );
  expect(app.spanStyle("id:probe-std-field >> text:probe-std-field").color).toBe("#e6e0e9ff");
  expect(app.spanStyle("id:probe-std-field-focus >> text:probe-std-field-focus").color).toBe(
    "#eaddffff",
  );
  // Vibrant: surface-container card, surface-container-lowest face, and the
  // active display label in PRIMARY (not on-primary-container).
  expect(app.spanStyle("id:probe-vib-container >> text:probe-vib-container").color).toBe("#f3edf7ff");
  expect(app.spanStyle("id:probe-vib-dial >> text:probe-vib-dial").color).toBe("#ffffffff");
  expect(app.spanStyle("id:probe-vib-dial-selected >> text:probe-vib-dial-selected").color).toBe(
    DIAL_LIGHT.onPrimary,
  );
  expect(app.spanStyle("id:probe-vib-period-selected >> text:probe-vib-period-selected").color).toBe(
    "#eaddffff",
  );
  expect(app.spanStyle("id:probe-vib-field >> text:probe-vib-field").color).toBe("#ffffffff");
  expect(app.spanStyle("id:probe-vib-field-focus >> text:probe-vib-field-focus").color).toBe(
    "#ffffffff",
  );
  expect(app.spanStyle("id:probe-vib-scroll >> text:probe-vib-scroll").color).toBe("#ffffffff");
  expect(app.spanStyle("id:probe-vib-scroll-content >> text:probe-vib-scroll-content").color).toBe(
    "#79747eff",
  );
  expect(app.spanStyle("id:probe-vib-scroll-selected >> text:probe-vib-scroll-selected").color).toBe(
    DIAL_LIGHT.onSurface,
  );
  // The rendered vibrant dial: the ACTIVE display field is primary, the
  // inactive one on-surface (the vibrant reading), and the selected number
  // is still on-primary on the handle.
  await app.waitFor("id:tpv-dial-hour-18-inner");
  expect(app.spanStyle("id:tpv-hour-field >> text:18").color).toBe(DIAL_LIGHT.primary);
  expect(app.spanStyle("id:tpv-minute-field >> text:45").color).toBe(DIAL_LIGHT.onSurface);
  expect(app.spanStyle("id:tpv-dial-hour-18-inner >> text:18").color).toBe(DIAL_LIGHT.onPrimary);
});

test("vibrant: the input and the dial both report through onChange", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  await app.waitFor("id:tpv-dial-hour-6");
  await app.press("id:tpv-dial-hour-6");
  await app.waitFor("text:Value: 06:45");
  // The vibrant input is a real field pair (120dp metrics) — the hour field
  // types like the standard one.
  await app.clear("id:tpvinput-hour");
  await app.type("id:tpvinput-hour", "11");
  await app.waitFor("text:Value: 11:15");
});

test("uncontained: the picker renders without the container rows", async () => {
  const app = await open("../../../playground/fixtures/time-picker.tsx");
  // The uncontained dial is live (no card around it) and still reports.
  await app.waitFor("id:tpu-dial-hour-11");
  await app.press("id:tpu-dial-hour-11");
  await app.waitFor("text:Value: 11:10");
  // Its numbers are the same dial; the container rows are simply absent —
  // pinned by the metrics case above (contained false, padding 0).
  expect(app.shows("id:tpu-dial-hour-11")).toBe(false);
  expect(app.shows("id:tpu-dial-minute-10")).toBe(true);
});
