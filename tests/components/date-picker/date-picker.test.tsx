/**
 * Targeted validation for the token-stack date-picker rebuild (R12a): the
 * token data (applied docked/modal rows + the captured-not-applied sets),
 * the day-cell and header typescales, the day colors on the REAL label
 * spans (today primary, selected on-primary, plain on-surface, disabled
 * and outside-month on-surface@38%), the dialog's modal-header anatomy
 * (supporting + headline-large draft + divider) and its Escape dismissal,
 * and the dark scheme.
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT spans only — the card
 * fills, day-cell containers, today outlines and state layers draw on
 * Views, so those assertions run on the real label spans (content colors)
 * plus the JSON data pins; the CDP probe is the visual cross-check
 *. The family has NO dedicated demo
 * fixture — the shared library.tsx hosts the pickers (the same nodes
 * library.test.tsx's 19 date/time boundary tests drive), so this file
 * pins what the REBUILD newly guarantees and never re-tests the boundary
 * behaviors (invalid values, rollover, min/max clamps, the range machine,
 * the draft/commit cycle). Enabled controls report BEFORE any disabled
 * gating is asserted (the checkbox false-pass precedent). All opens pin
 * the manual clock to 2025-06-15 12:00 local so `todayISO()` inside the
 * app is deterministic (June 2025; the "today" cell is day 15).
 */

import { expect, open, test } from "nsh/test";

import { DATE_PICKER_TOKENS } from "../../../src/components/date-picker/tokens";
import data from "../../../src/components/date-picker/tokens.json";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes; the
 * 0.38 alpha byte = round(0.38 × 255) = 97 = 0x61). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  surfaceContainerHigh: "#ece6f0ff",
  outlineVariant: "#cac4d0ff",
  scrim: "#00000052", // md.sys.color.scrim @0.32
  disabledContent: "#1d1b2061",
};
const DARK = {
  primary: "#d0bcffff",
  onPrimary: "#381e72ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  surfaceContainerHigh: "#2b2930ff",
  outlineVariant: "#49454fff",
};

const JUNE_15_2025 = new Date(2025, 5, 15, 12); // local noon, pinned clock

test("data pins: the applied docked/modal rows the renderer resolves through", () => {
  const d = data as unknown as {
    container: { elevation: string; horizontalPadding: number };
    docked: {
      shape: string;
      width: number;
      height: number;
      header: { height: number };
      menuButton: { labelType: string; containerHeight: number };
    };
    modal: {
      shape: string;
      width: number;
      height: number;
      header: {
        containerHeight: number;
        headlineType: string;
        supportingType: string;
      };
      actions: { dividerHeight: number };
    };
    day: {
      labelType: string;
      today: { outlineWidth: number };
      dateSize: { docked: { width: number }; modal: { width: number } };
      stateLayerSize: number;
    };
    weekdays: { type: string };
    grid: { weeks: number };
  };
  const c = d.container;
  expect(c.elevation).toBe("level3");
  expect(c.horizontalPadding).toBe(12);
  // Docked: hub-only geometry (androidx ships no docked token file).
  expect(d.docked.shape).toBe("large");
  expect(d.docked.width).toBe(360);
  expect(d.docked.height).toBe(456);
  expect(d.docked.header.height).toBe(64);
  expect(d.docked.menuButton.labelType).toBe("labelLarge");
  expect(d.docked.menuButton.containerHeight).toBe(40);
  // Modal: hub wins over androidx on the height (568 recorded as a delta).
  expect(d.modal.shape).toBe("extraLarge");
  expect(d.modal.width).toBe(360);
  expect(d.modal.height).toBe(524);
  expect(d.modal.header.containerHeight).toBe(120);
  expect(d.modal.header.headlineType).toBe("headlineLarge");
  expect(d.modal.header.supportingType).toBe("labelLarge");
  expect(d.modal.actions.dividerHeight).toBe(1);
  // Day cells: the docked and modal sets agree row-for-row; the COLOR rows
  // are the md.comp.date-picker.day.* tokens (asserted in the token tests
  // below), so only the WIDTH stays here.
  expect(d.day.labelType).toBe("bodyLarge");
  expect(d.day.today.outlineWidth).toBe(1);
  expect(d.day.dateSize.docked.width).toBe(48);
  expect(d.day.dateSize.modal.width).toBe(40);
  expect(d.day.stateLayerSize).toBe(40);
  expect(d.weekdays.type).toBe("bodyLarge");
  expect(d.grid.weeks).toBe(6);
});

test("token definitions: the color tables are md.comp.date-picker.* tokens whose paths are the override keys", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern).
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
  walk(DATE_PICKER_TOKENS as Record<string, unknown>, ["comp", "date-picker"]);
  // Surface + header rows.
  expect(paths).toContain("comp.date-picker.container");
  expect(paths).toContain("comp.date-picker.docked.menuButton.label");
  expect(paths).toContain("comp.date-picker.modal.header.headline");
  expect(paths).toContain("comp.date-picker.modal.header.supporting");
  expect(paths).toContain("comp.date-picker.modal.divider");
  expect(paths).toContain("comp.date-picker.weekdays");
  expect(paths).toContain("comp.date-picker.scrim");
  expect(paths).toContain("comp.date-picker.modalInput.container");
  expect(paths).toContain("comp.date-picker.modalInput.header.headline");
  expect(paths).toContain("comp.date-picker.modalInput.header.supporting");
  // The day grid's state groups (the same groups the range grid defines).
  for (const state of ["unselected", "today", "selected"]) {
    expect(paths).toContain(`comp.date-picker.day.${state}.content`);
    expect(paths).toContain(`comp.date-picker.day.${state}.stateLayer`);
  }
  expect(paths).toContain("comp.date-picker.day.today.outline");
  expect(paths).toContain("comp.date-picker.day.selected.container");
  expect(paths).toContain("comp.date-picker.day.disabled.content");
  expect(paths).toContain("comp.date-picker.day.outsideMonth.content");
  // Role leaves are live references; the two @0.38 rows and the scrim are
  // derivations (they compose sys.color with an alpha); nothing is baked.
  expect(leafKinds["comp.date-picker.container"]).toBe("reference");
  expect(leafKinds["comp.date-picker.day.selected.container"]).toBe("reference");
  expect(leafKinds["comp.date-picker.day.disabled.content"]).toBe("derive");
  expect(leafKinds["comp.date-picker.day.outsideMonth.content"]).toBe("derive");
  expect(leafKinds["comp.date-picker.scrim"]).toBe("derive");
  // The definition carries no literal colors: every leaf is a reference or
  // a derivation (the JSON no longer owns any color column).
  for (const path of paths) {
    expect(["reference", "derive"]).toContain(leafKinds[path]);
  }
});

test("token values: the leaves resolve to baseline roles inside a mounted app (probe fixture)", async () => {
  // The real card/day fills draw on Views (unreadable headlessly), so the
  // fixture binds probes to the SAME resolvers the component runs — role
  // and derive leaves only resolve inside a mounted, themed app.
  const app = await open("../../../playground/fixtures/date-picker.tsx");
  const probe = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  // Surface rows: surface-container-high card, the @0.32 scrim, the
  // on-surface-variant month label / headline / supporting text, the
  // outline-variant divider and the on-surface weekday row.
  expect(probe("probe-container")).toBe(LIGHT.surfaceContainerHigh);
  expect(probe("probe-scrim")).toBe(LIGHT.scrim);
  expect(probe("probe-weekday")).toBe(LIGHT.onSurface);
  expect(probe("probe-month-label")).toBe(LIGHT.onSurfaceVariant);
  expect(probe("probe-headline")).toBe(LIGHT.onSurfaceVariant);
  expect(probe("probe-supporting")).toBe(LIGHT.onSurfaceVariant);
  expect(probe("probe-divider")).toBe(LIGHT.outlineVariant);
  // Day rows: unselected on-surface / on-surface-variant layer, today
  // primary label + outline, selected primary fill with on-primary label.
  expect(probe("probe-day-unselected")).toBe(LIGHT.onSurface);
  expect(probe("probe-day-unselected-layer")).toBe(LIGHT.onSurfaceVariant);
  expect(probe("probe-day-today")).toBe(LIGHT.primary);
  expect(probe("probe-day-today-outline")).toBe(LIGHT.primary);
  expect(probe("probe-day-today-layer")).toBe(LIGHT.primary);
  expect(probe("probe-day-selected-fill")).toBe(LIGHT.primary);
  expect(probe("probe-day-selected")).toBe(LIGHT.onPrimary);
  expect(probe("probe-day-selected-layer")).toBe(LIGHT.onPrimary);
  // The two @0.38 derivations (disabled + the docked outside-month row).
  expect(probe("probe-day-disabled")).toBe(LIGHT.disabledContent);
  expect(probe("probe-day-disabled-layer")).toBe(LIGHT.onSurfaceVariant);
  expect(probe("probe-day-outside-month")).toBe(LIGHT.disabledContent);
  // The tokens are reactive to the appearance.
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe("probe-container") === DARK.surfaceContainerHigh);
  expect(probe("probe-weekday")).toBe(DARK.onSurface);
  expect(probe("probe-month-label")).toBe(DARK.onSurfaceVariant);
  expect(probe("probe-divider")).toBe(DARK.outlineVariant);
  expect(probe("probe-day-today")).toBe(DARK.primary);
  expect(probe("probe-day-selected")).toBe(DARK.onPrimary);
  expect(probe("probe-day-unselected")).toBe(DARK.onSurface);
  await app.setColorScheme("light");
});

test("data pins: the captured sets (modal input applied 2026-10-30) and the recorded deltas", () => {
  const d = data as unknown as {
    modalInput: { applied: boolean; container: { width: number; height: number; shape: string } };
    docked: { menu: { applied: boolean } };
    deprecated: { surfaceTint: string };
    notExposed: { rangeSelection: string; yearSelection: string; keyboardNavigation: string };
    androidxDelta: { containerHeight: string; tonalElevation: string };
  };
  // The whole third hub set: applied 2026-10-30 (DatePickerInputDialog).
  expect(d.modalInput.applied).toBe(true);
  expect(d.modalInput.container.width).toBe(328);
  expect(d.modalInput.container.height).toBe(512);
  expect(d.modalInput.container.shape).toBe("extraLarge");
  // The month/year dropdown menus: captured, no dropdown API.
  expect(d.docked.menu.applied).toBe(false);
  // Deprecated rows quoted, never applied:
  expect(d.deprecated.surfaceTint).toContain("Deprecated as part of the update");
  // Captured views + the hub-wins delta (androidx 568 vs the applied 524):
  expect(d.notExposed.rangeSelection).toContain("date-range-picker");
  expect(d.notExposed.yearSelection).toContain("year picker");
  expect(d.notExposed.keyboardNavigation).toContain("keyboard table");
  expect(d.androidxDelta.containerHeight).toContain("568");
  expect(d.androidxDelta.tonalElevation).toContain("Level0");
});

test("docked typescale: body-large days and weekdays, the menu-button month label", async () => {
  const app = await open("../../../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  // Day numbers: md.comp.date-picker.docked.date.label-text.type =
  // body-large (16/24, w400) — the legacy build rode body-medium.
  const day = app.spanStyle("id:fx-datepicker-day-2025-06-15 >> text:15");
  expect(day.fontSize).toBe(16);
  expect(day.fontWeight).toBe(400);
  // Weekday header letters ride body-large too (legacy label-medium). The
  // grid's two S letters (Sunday/Saturday) share one style — nth=0 picks
  // the first so the selector stays unambiguous.
  const weekday = app.spanStyle("id:fx-datepicker-grid >> text:S >> nth=0");
  expect(weekday.fontSize).toBe(16);
  expect(weekday.fontWeight).toBe(400);
  // The month label rides the menu-button label rows: label-large (14/20,
  // w500) in on-surface-variant (legacy title-md on-surface).
  const month = app.spanStyle("id:fx-datepicker >> text:June 2025");
  expect(month.fontSize).toBe(14);
  expect(month.fontWeight).toBe(500);
  expect(month.color).toBe(LIGHT.onSurfaceVariant);
});

test("docked day colors on the real spans: today, selected, plain (enabled control first)", async () => {
  const app = await open("../../../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  // Today, unselected: primary label (legacy on-surface) — read BEFORE the
  // press turns the cell selected.
  expect(app.spanStyle("id:fx-datepicker-day-2025-06-15 >> text:15").color).toBe(LIGHT.primary);
  // Positive control (checkbox false-pass precedent): an ENABLED day
  // reports through onChange (the fixture caption moves).
  await app.press("id:fx-datepicker-day-2025-06-15");
  await app.waitFor("text:Date: 2025-06-15 · June 15, 2025");
  // The selected cell's label: on-primary on the primary fill (selected
  // wins over today — JSON day.dateStates).
  expect(app.spanStyle("id:fx-datepicker-day-2025-06-15 >> text:15").color).toBe(
    LIGHT.onPrimary,
  );
  // A plain unselected day: on-surface.
  expect(app.spanStyle("id:fx-datepicker-day-2025-06-10 >> text:10").color).toBe(
    LIGHT.onSurface,
  );
});

test("gating after the enabled proof: disabled days and outside-month labels are inert and dimmed", async () => {
  const app = await open("../../../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  // Enabled control first on THIS picker: the max day reports.
  await app.press("id:fx-datemin-day-2025-01-15");
  await app.waitFor("text:Picked: 2025-01-15");
  // A day past max is disabled, renders on-surface @38% and refuses the
  // press (the caption never moves).
  expect(app.enabled("id:fx-datemin-day-2025-01-20")).toBe(false);
  expect(app.spanStyle("id:fx-datemin-day-2025-01-20 >> text:20").color).toBe(
    LIGHT.disabledContent,
  );
  await expect(() => app.press("id:fx-datemin-day-2025-01-20")).rejects.toThrow();
  // The docked grid renders the OUTSIDE-MONTH lead as dimmed labels (the
  // docked set's on-surface@0.38 rows; the legacy build left them blank):
  // January 2025 leads with Dec 29–31, plain non-pressable views (role
  // none, no press machinery) carrying the 38%-dimmed label.
  expect(app.shows("id:fx-datemin-day-2024-12-29")).toBe(true);
  expect(app.spanStyle("id:fx-datemin-day-2024-12-29 >> text:29").color).toBe(
    LIGHT.disabledContent,
  );
});

test("modal anatomy: supporting text, headline-large draft, divider — and Escape dismisses", async () => {
  const app = await open("../../../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  await app.press("id:fx-datedialog-open");
  await app.waitFor("id:fx-datedialog");
  // The legacy headline prop renders as the modal header's SUPPORTING text
  // (label-large, on-surface-variant) above the draft display.
  const supporting = app.spanStyle("id:fx-datedialog-supporting >> text:Select date");
  expect(supporting.fontSize).toBe(14);
  expect(supporting.fontWeight).toBe(500);
  expect(supporting.color).toBe(LIGHT.onSurfaceVariant);
  // The draft IS the modal header's headline: headline-large (32, w400).
  const draft = app.spanStyle("id:fx-datedialog-draft >> text:No date selected");
  expect(draft.fontSize).toBe(32);
  expect(draft.fontWeight).toBe(400);
  // The modal anatomy's divider sits above the confirm action (additive).
  expect(app.shows("id:fx-datedialog-divider")).toBe(true);
  // Day presses update the draft (the boundary suite owns the commit
  // cycle; here it feeds the Escape path a live draft).
  await app.press("id:fx-datedialog-picker-day-2025-06-15");
  await app.waitFor("text:June 15, 2025");
  // Escape (additive dismissal — the R10 Dialog ruling) walks onDismiss.
  await app.keyboard.press("escape");
  await app.waitFor("id:fx-datedialog", { state: "gone" });
  // Reopen: the draft re-seeds from the committed value (none — the Escape
  // path never commits).
  await app.press("id:fx-datedialog-open");
  await app.waitFor("id:fx-datedialog");
  await app.waitFor("text:No date selected");
});

test("appearance: dark scheme re-resolves today and selected", async () => {
  const app = await open("../../../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  await app.setColorScheme("dark");
  // Today, unselected: dark primary.
  expect(app.spanStyle("id:fx-datepicker-day-2025-06-15 >> text:15").color).toBe(DARK.primary);
  // Press → selected: dark on-primary.
  await app.press("id:fx-datepicker-day-2025-06-15");
  await app.waitFor("text:Date: 2025-06-15 · June 15, 2025");
  expect(app.spanStyle("id:fx-datepicker-day-2025-06-15 >> text:15").color).toBe(
    DARK.onPrimary,
  );
});

// ---------------------------------------------------------------------------
// DatePickerInputDialog (md.comp.date-input.modal applied) — driven through
// the catalog app (the shared library.tsx fixture is frozen; the entry's
// demo IS the composition under test, constrained to 2024–2030 with Jan 12
// 2026 disabled so every validator branch is reachable).
// ---------------------------------------------------------------------------

const ERROR = "#b3261eff"; // baseline error (light) — the supporting text in the error state

async function openDateInput() {
  const app = await open("../../../playground/App.tsx", { clock: { time: JUNE_15_2025 } });
  await app.press("id:entry-date-pickers");
  await app.waitFor("id:detail-page");
  await app.press("id:demo-dateinput-open");
  await app.waitFor("id:demo-dateinput");
  return app;
}

test("date input: header slots, en-US seed, typed commit through the draft", async () => {
  const app = await openDateInput();
  // Seeded from the committed 2026-01-15 in the en-US display pattern; the
  // 120dp header shows the family slots (label-large supporting above the
  // headline-large draft display).
  expect(app.value("id:demo-dateinput-field")).toBe("01/15/2026");
  const supporting = app.spanStyle("id:demo-dateinput-supporting >> text:Select date");
  expect(supporting.fontSize).toBe(14);
  expect(supporting.fontWeight).toBe(500);
  expect(supporting.color).toBe(LIGHT.onSurfaceVariant);
  const draft = app.spanStyle("id:demo-dateinput-draft >> text:January 15, 2026");
  expect(draft.fontSize).toBe(32);
  expect(draft.fontWeight).toBe(400);
  expect(draft.color).toBe(LIGHT.onSurfaceVariant);
  expect(app.shows("id:demo-dateinput-divider")).toBe(true);
  // Enabled control first: clearing commits the draft to the clear (the
  // headline shows exactly what confirm would commit), then typing the
  // en-US digits re-derives the display and the draft live.
  await app.clear("id:demo-dateinput-field");
  expect(app.value("id:demo-dateinput-field")).toBe("");
  await app.waitFor("text:No date selected");
  await app.type("id:demo-dateinput-field", "06152025");
  expect(app.value("id:demo-dateinput-field")).toBe("06/15/2025");
  await app.waitFor("text:June 15, 2025");
  // Confirm commits the strict ISO date and closes.
  await app.press("id:demo-dateinput-confirm");
  await app.waitFor("text:Committed: 2025-06-15");
  await app.waitFor("id:demo-dateinput", { state: "gone" });
});

test("date input: partial stays quiet but gates confirm; impossible dates show the pattern error", async () => {
  const app = await openDateInput();
  // Partial (4 digits): NO error (androidx evaluates at full length), the
  // draft resets, and confirm is gated + refuses (the family contract —
  // androidx's dialog would commit a clear here; we disable instead).
  await app.clear("id:demo-dateinput-field");
  await app.type("id:demo-dateinput-field", "0615");
  expect(app.value("id:demo-dateinput-field")).toBe("06/15");
  await app.waitFor("text:No date selected");
  expect(app.texts()).not.toContain("Enter a valid date: MM/DD/YYYY.");
  expect(app.enabled("id:demo-dateinput-confirm")).toBe(false);
  await expect(() => app.press("id:demo-dateinput-confirm")).rejects.toThrow();
  // Impossible complete date (Feb 30): the pattern error as the error-
  // colored supporting text, confirm still gated.
  await app.clear("id:demo-dateinput-field");
  await app.type("id:demo-dateinput-field", "02302025");
  expect(app.value("id:demo-dateinput-field")).toBe("02/30/2025");
  expect(app.enabled("id:demo-dateinput-confirm")).toBe(false);
  expect(
    app.spanStyle("id:demo-dateinput-field >> text:Enter a valid date: MM/DD/YYYY.").color,
  ).toBe(ERROR);
});

test("date input: range and not-allowed errors name the constraint; Escape closes and reopen reseeds", async () => {
  const app = await openDateInput();
  // Out of the demo's max (2030-12-31): the range error.
  await app.clear("id:demo-dateinput-field");
  await app.type("id:demo-dateinput-field", "01152035");
  expect(
    app.spanStyle("id:demo-dateinput-field >> text:Date is outside the allowed range.").color,
  ).toBe(ERROR);
  expect(app.enabled("id:demo-dateinput-confirm")).toBe(false);
  // A disabledDates hit names the date (the demo disables 2026-01-12).
  await app.clear("id:demo-dateinput-field");
  await app.type("id:demo-dateinput-field", "01122026");
  expect(
    app.spanStyle("id:demo-dateinput-field >> text:January 12, 2026 is not allowed.").color,
  ).toBe(ERROR);
  // Escape closes without committing; reopening re-seeds from the
  // committed value (the draft rule).
  await app.keyboard.press("escape");
  await app.waitFor("id:demo-dateinput", { state: "gone" });
  expect(app.texts()).toContain("Committed: 2026-01-15");
  await app.press("id:demo-dateinput-open");
  await app.waitFor("id:demo-dateinput");
  expect(app.value("id:demo-dateinput-field")).toBe("01/15/2026");
});

// ---------------------------------------------------------------------------
// VISIBLE-BUFFER MATRIX (supervisor review): every case asserts the REAL
// input buffer via app.value — the displayed string and the committable
// date must never disagree.
// ---------------------------------------------------------------------------

test("matrix 1: a 9th digit and letters are evicted from the real buffer; the commit matches the display", async () => {
  const app = await openDateInput();
  await app.clear("id:demo-dateinput-field");
  await app.type("id:demo-dateinput-field", "06152025");
  expect(app.value("id:demo-dateinput-field")).toBe("06/15/2025");
  // (1a) a 9th digit: evicted from the ACTUAL buffer (the follow-up value
  // prop differs from the raw one and the engine resyncs), confirm stays
  // enabled — the display and the committable date agree.
  await app.type("id:demo-dateinput-field", "7");
  expect(app.value("id:demo-dateinput-field")).toBe("06/15/2025");
  expect(app.enabled("id:demo-dateinput-confirm")).toBe(true);
  // (1b) letters: evicted too, buffer untouched.
  await app.type("id:demo-dateinput-field", "xy");
  expect(app.value("id:demo-dateinput-field")).toBe("06/15/2025");
  // And the commit reflects exactly the visible date.
  await app.press("id:demo-dateinput-confirm");
  await app.waitFor("text:Committed: 2025-06-15");
  await app.waitFor("id:demo-dateinput", { state: "gone" });
});

test("matrix 2: pure letters on an empty field leave an empty buffer; the clear stays committable", async () => {
  const app = await openDateInput();
  await app.clear("id:demo-dateinput-field");
  await app.type("id:demo-dateinput-field", "abcdef");
  // The letters never stick in the actual buffer: the visible empty field
  // and the committable clear agree, so confirm enables (valid-empty).
  expect(app.value("id:demo-dateinput-field")).toBe("");
  await app.waitFor("text:No date selected");
  expect(app.enabled("id:demo-dateinput-confirm")).toBe(true);
  await app.press("id:demo-dateinput-confirm");
  await app.waitFor("text:Committed: none");
  await app.waitFor("id:demo-dateinput", { state: "gone" });
});

test("matrix 3: typed delimiters and mid-shape input canonicalize; tail edits stay consistent", async () => {
  const app = await openDateInput();
  // (3a) a redundant typed delimiter inside the digit run (the mid-buffer
  // state a cursor-positioned delete would leave): androidx reverts
  // non-digits, so the slash is evicted and the digits re-group into the
  // pattern's own reading — visible and semantic agree, partial stays
  // quiet, confirm gated.
  await app.clear("id:demo-dateinput-field");
  await app.type("id:demo-dateinput-field", "061/2025");
  expect(app.value("id:demo-dateinput-field")).toBe("06/12/025");
  await app.waitFor("text:No date selected");
  expect(app.texts()).not.toContain("Enter a valid date: MM/DD/YYYY.");
  expect(app.enabled("id:demo-dateinput-confirm")).toBe(false);
  // (3b) slash-adjacent tail edits (backspaces) stay canonical at every
  // step: quiet partials, no error, confirm gated — display digits ==
  // semantic digits throughout.
  await app.clear("id:demo-dateinput-field");
  await app.type("id:demo-dateinput-field", "06152025");
  expect(app.value("id:demo-dateinput-field")).toBe("06/15/2025");
  await app.keyboard.press("backspace");
  await app.waitFor("text:No date selected");
  expect(app.value("id:demo-dateinput-field")).toBe("06/15/202");
  expect(app.texts()).not.toContain("Enter a valid date: MM/DD/YYYY.");
  expect(app.enabled("id:demo-dateinput-confirm")).toBe(false);
  // Retyping the digit restores the full valid date and the commit.
  await app.type("id:demo-dateinput-field", "5");
  expect(app.value("id:demo-dateinput-field")).toBe("06/15/2025");
  await app.waitFor("text:June 15, 2025");
  expect(app.enabled("id:demo-dateinput-confirm")).toBe(true);
});
