import { expect, open, test } from "nsh/test";
import { TIME_PICKER_TOKENS } from "../../../src/components/time-picker/tokens";
import timePickerData from "../../../src/components/time-picker/tokens.json";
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
 * the exact string tests/library-time-picker.test.tsx pins on the 12h face. */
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

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

/** baseline data (src/foundation/tokens/color.json) values the dial assertions pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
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


/** `expect` has no tolerance matcher: compare to 3 decimals. */
