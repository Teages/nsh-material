/**
 * Targeted validation for the token-stack time-picker rebuild (R12c): the
 * applied md.comp.time-input rows (96×72 small-corner filled fields,
 * display-medium digits, the 24dp display-large separator, the 52×72
 * tertiary-container period selector), the transcribed-NOT-applied dial
 * set + deprecated rows, the real-span colors/typescale in both schemes,
 * the 12h face's buffer re-seed + segment reporting, the midnight wrap in
 * the steppers and the dialog surface's press-swallow + scrim dismissal.
 *
 * Scope discipline: the root components.test.tsx keeps the time BOUNDARY
 * tests (hostile minuteStep clamps, confirm gating on the visible buffers,
 * clear semantics, stale-draft, quick-pick reseed, disabled inputs,
 * Escape-while-invalid) — none are duplicated here; this file pins what
 * the REBUILD newly guarantees (token data + the spec-true rendering).
 * Theme values asserted here come from /theme.json — the test fails if
 * either the data pipeline or theme.json drifts.
 */

import { expect, open, test } from "nsh/test";

import timePickerData from "./tokens/time-picker.json";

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
 * the exact string root components.test.tsx pins on the 12h face. */
const ERROR_12H = "Enter a valid time: hour 1–12, minute 0–59.";

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the casts document the schema, which is ours and reviewed by tests). */
interface AppliedData {
  container: { color: string; elevation: string; shape: string; padding: number };
  headline: { color: string; typeRole: string };
  field: {
    container: { color: string; width: number; height: number; shape: string };
    label: { color: string; typeRole: string };
    focus: { container: string; outline: string; outlineWidth: number; label: string };
    hover: { stateLayer: string };
  };
  separator: { width: number; color: string; typeRole: string };
  periodSelector: {
    container: { width: number; height: number; shape: string };
    outline: { color: string; width: number };
    selected: { container: string; label: string };
    unselected: { container: string | null; label: string };
    label: { typeRole: string };
    stateLayers: { selected: string; unselected: string };
    startGap: number;
  };
  supportingText: { color: string; typeRole: string; topGap: number; errorColor: string };
  dialog: { title: { color: string; typeRole: string }; actionsGap: number };
  disabled: { contentOpacity: number; outlineOpacity: number };
}
const A = timePickerData as unknown as AppliedData;

test("data pins: the applied md.comp.time-input rows the renderer resolves through", () => {
  // The container rows are the DIALOG card's (apiMapping.TimeInput).
  expect(A.container.color).toBe("surfaceContainerHigh");
  expect(A.container.elevation).toBe("level3");
  expect(A.container.shape).toBe("extraLarge");
  expect(A.container.padding).toBe(24);
  // The field: the official filled 96×72 small-corner box + focus rows.
  expect(A.field.container.color).toBe("surfaceContainerHighest");
  expect(A.field.container.width).toBe(96);
  expect(A.field.container.height).toBe(72);
  expect(A.field.container.shape).toBe("small");
  expect(A.field.label.color).toBe("onSurface");
  expect(A.field.label.typeRole).toBe("displayMedium");
  expect(A.field.focus.container).toBe("primaryContainer");
  expect(A.field.focus.outline).toBe("primary");
  expect(A.field.focus.outlineWidth).toBe(2);
  expect(A.field.focus.label).toBe("onPrimaryContainer");
  expect(A.field.hover.stateLayer).toBe("onSurface");
  // The separator between the fields.
  expect(A.separator.width).toBe(24);
  expect(A.separator.color).toBe("onSurface");
  expect(A.separator.typeRole).toBe("displayLarge");
  // The 12h period selector.
  expect(A.periodSelector.container.width).toBe(52);
  expect(A.periodSelector.container.height).toBe(72);
  expect(A.periodSelector.container.shape).toBe("small");
  expect(A.periodSelector.outline.color).toBe("outline");
  expect(A.periodSelector.outline.width).toBe(1);
  expect(A.periodSelector.selected.container).toBe("tertiaryContainer");
  expect(A.periodSelector.selected.label).toBe("onTertiaryContainer");
  expect(A.periodSelector.unselected.container).toBe(null);
  expect(A.periodSelector.unselected.label).toBe("onSurfaceVariant");
  expect(A.periodSelector.label.typeRole).toBe("titleMedium");
  expect(A.periodSelector.stateLayers.selected).toBe("onTertiaryContainer");
  expect(A.periodSelector.stateLayers.unselected).toBe("onSurfaceVariant");
  expect(A.periodSelector.startGap).toBe(12);
  // Headline (the `label` slot) + supporting text (androidx top gap).
  expect(A.headline.color).toBe("onSurfaceVariant");
  expect(A.headline.typeRole).toBe("labelMedium");
  expect(A.supportingText.color).toBe("onSurfaceVariant");
  expect(A.supportingText.typeRole).toBe("bodySmall");
  expect(A.supportingText.topGap).toBe(7);
  expect(A.supportingText.errorColor).toBe("error");
  // The dialog wrapper's borrowed rows + the projected disabled treatment.
  expect(A.dialog.title.color).toBe("onSurface");
  expect(A.dialog.title.typeRole).toBe("headlineSmall");
  expect(A.dialog.actionsGap).toBe(8);
  expect(A.disabled.contentOpacity).toBe(0.38);
  expect(A.disabled.outlineOpacity).toBe(0.12);
});

test("data pins: the dial set is transcribed-NOT-applied and the deprecated rows are recorded", () => {
  const dial = timePickerData.dial as unknown as {
    applied: boolean;
    container: { color: string; elevation: string; shape: string };
    clockDial: { size: number; selector: { handle: { color: string; size: number }; track: { width: number } } };
    timeSelector: { selectedContainer: string; width: number; height: number; labelTypeRole: string };
    periodSelector: { verticalWidth: number; verticalHeight: number; horizontalWidth: number; horizontalHeight: number };
  };
  expect(dial.applied).toBe(false);
  expect(dial.container.color).toBe("surfaceContainerHigh");
  expect(dial.container.elevation).toBe("level3");
  expect(dial.container.shape).toBe("extraLarge");
  expect(dial.clockDial.size).toBe(256);
  expect(dial.clockDial.selector.handle.color).toBe("primary");
  expect(dial.clockDial.selector.handle.size).toBe(48);
  expect(dial.clockDial.selector.track.width).toBe(2);
  expect(dial.timeSelector.selectedContainer).toBe("primaryContainer");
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
  const app = await open("../playground/fixtures/library.tsx");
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
  const app = await open("../playground/fixtures/library.tsx");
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
  const app = await open("../playground/fixtures/library.tsx");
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
  const app = await open("../playground/fixtures/library.tsx");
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
  const app = await open("../playground/fixtures/library.tsx");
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
  const app = await open("../playground/fixtures/library.tsx");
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
