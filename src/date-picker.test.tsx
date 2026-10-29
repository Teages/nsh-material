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
 * (docs/tokens.md verification status). The family has NO dedicated demo
 * fixture — the shared root fixture.tsx hosts the pickers (the same nodes
 * components.test.tsx's 19 date/time boundary tests drive), so this file
 * pins what the REBUILD newly guarantees and never re-tests the boundary
 * behaviors (invalid values, rollover, min/max clamps, the range machine,
 * the draft/commit cycle). Enabled controls report BEFORE any disabled
 * gating is asserted (the checkbox false-pass precedent). All opens pin
 * the manual clock to 2025-06-15 12:00 local so `todayISO()` inside the
 * app is deterministic (June 2025; the "today" cell is day 15).
 */

import { expect, open, test } from "nsh/test";

import data from "./tokens/date-picker.json";

/** theme.json values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; theme.json stores 6-digit hex the engine normalizes; the
 * 0.38 alpha byte = round(0.38 × 255) = 97 = 0x61). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  disabledContent: "#1d1b2061",
};
const DARK = {
  primary: "#d0bcffff",
  onPrimary: "#381e72ff",
};

const JUNE_15_2025 = new Date(2025, 5, 15, 12); // local noon, pinned clock

test("data pins: the applied docked/modal rows the renderer resolves through", () => {
  const d = data as unknown as {
    container: { color: string; elevation: string; horizontalPadding: number };
    docked: {
      shape: string;
      width: number;
      height: number;
      header: { height: number };
      menuButton: { labelColor: string; labelType: string; containerHeight: number };
    };
    modal: {
      shape: string;
      width: number;
      height: number;
      header: {
        containerHeight: number;
        headlineColor: string;
        headlineType: string;
        supportingColor: string;
        supportingType: string;
      };
      actions: { dividerHeight: number; dividerColor: string };
    };
    day: {
      labelType: string;
      unselectedContent: string;
      today: { content: string; outlineColor: string; outlineWidth: number };
      selected: { container: string; content: string };
      stateLayers: { unselected: string; today: string; selected: string };
      disabled: { content: string; opacity: number };
      outsideMonth: { content: string; opacity: number };
      dateSize: { docked: { width: number }; modal: { width: number } };
      stateLayerSize: number;
    };
    weekdays: { color: string; type: string };
    scrim: { color: string; opacity: number };
    grid: { weeks: number };
  };
  const c = d.container;
  expect(c.color).toBe("surfaceContainerHigh");
  expect(c.elevation).toBe("level3");
  expect(c.horizontalPadding).toBe(12);
  // Docked: hub-only geometry (androidx ships no docked token file).
  expect(d.docked.shape).toBe("large");
  expect(d.docked.width).toBe(360);
  expect(d.docked.height).toBe(456);
  expect(d.docked.header.height).toBe(64);
  expect(d.docked.menuButton.labelColor).toBe("onSurfaceVariant");
  expect(d.docked.menuButton.labelType).toBe("labelLarge");
  expect(d.docked.menuButton.containerHeight).toBe(40);
  // Modal: hub wins over androidx on the height (568 recorded as a delta).
  expect(d.modal.shape).toBe("extraLarge");
  expect(d.modal.width).toBe(360);
  expect(d.modal.height).toBe(524);
  expect(d.modal.header.containerHeight).toBe(120);
  expect(d.modal.header.headlineColor).toBe("onSurfaceVariant");
  expect(d.modal.header.headlineType).toBe("headlineLarge");
  expect(d.modal.header.supportingColor).toBe("onSurfaceVariant");
  expect(d.modal.header.supportingType).toBe("labelLarge");
  expect(d.modal.actions.dividerHeight).toBe(1);
  expect(d.modal.actions.dividerColor).toBe("outlineVariant");
  // Day cells: the docked and modal sets agree row-for-row.
  expect(d.day.labelType).toBe("bodyLarge");
  expect(d.day.unselectedContent).toBe("onSurface");
  expect(d.day.today.content).toBe("primary");
  expect(d.day.today.outlineColor).toBe("primary");
  expect(d.day.today.outlineWidth).toBe(1);
  expect(d.day.selected.container).toBe("primary");
  expect(d.day.selected.content).toBe("onPrimary");
  expect(d.day.stateLayers.unselected).toBe("onSurfaceVariant");
  expect(d.day.stateLayers.today).toBe("primary");
  expect(d.day.stateLayers.selected).toBe("onPrimary");
  expect(d.day.disabled.content).toBe("onSurface");
  expect(d.day.disabled.opacity).toBe(0.38);
  expect(d.day.outsideMonth.content).toBe("onSurface");
  expect(d.day.outsideMonth.opacity).toBe(0.38);
  expect(d.day.dateSize.docked.width).toBe(48);
  expect(d.day.dateSize.modal.width).toBe(40);
  expect(d.day.stateLayerSize).toBe(40);
  expect(d.weekdays.color).toBe("onSurface");
  expect(d.weekdays.type).toBe("bodyLarge");
  expect(d.scrim.color).toBe("scrim");
  expect(d.scrim.opacity).toBe(0.32);
  expect(d.grid.weeks).toBe(6);
});

test("data pins: the captured-not-applied sets and the recorded deltas", () => {
  const d = data as unknown as {
    modalInput: { applied: boolean; container: { width: number; height: number; shape: string } };
    docked: { menu: { applied: boolean } };
    deprecated: { surfaceTint: string };
    notExposed: { rangeSelection: string; yearSelection: string; keyboardNavigation: string };
    androidxDelta: { containerHeight: string; tonalElevation: string };
  };
  // The whole third hub set: transcribed, NOT applied.
  expect(d.modalInput.applied).toBe(false);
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
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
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
  const app = await open("../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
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
