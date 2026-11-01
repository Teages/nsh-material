/**
 * Targeted validation for the token-stack DateRangePicker rebuild (R12b):
 * the applied token data (the modal set's day-grid rows + the ONLY official
 * range rows, md.comp.date-picker.modal.range-selection.*), the
 * transcribed-NOT-applied blocks (modal surface chrome, docked set, year
 * and menu rows), the deprecated/hub-internal records, the pure blend math
 * the cell state layers resolve through, and — on the ROOT fixture's
 * fx-range mount — the a11y label contract and the spec-forced
 * typescale/color changes on the real spans.
 *
 * EVIDENCE BOUNDARY (coordinator rulings): the headless API reads TEXT spans
 * only, so the component's resolved COLOR VALUES are asserted twice: on the
 * REAL spans of the root fixture (on-surface / on-primary / subhead) and on
 * the dedicated token-probe fixture's resolver probes
 * (playground/fixtures/date-range-picker.tsx — band fill, state layers,
 * disabled @0.38 rows), which is the only place role/derive leaves resolve.
 * The pure composite formulas additionally pin withAlpha/blend on the baseline color data's
 * literal hex values (the button.test precedent). The RANGE STATE MACHINE
 * and the constraint gating are pinned by the root components.test boundary
 * suite and NOT duplicated. The enabled day press path is proven
 * positive-control-first inside the a11y test (the checkbox false-pass
 * precedent): every label assertion follows a press whose caption moved.
 */

import { expect, open, test } from "nsh/test";

import {
  DATE_RANGE_PICKER_TOKEN_NAME,
  DATE_RANGE_PICKER_TOKENS,
} from "../../../src/components/date-range-picker/tokens";
import { hitSlopForTarget, blend, withAlpha } from "../../../src/foundation/theme";
import rangeData from "../../../src/components/date-range-picker/tokens.json";

/** The root suite's pinned clock: local noon on June 15 2025 (todayISO()
 * then reads 2025-06-15 in any timezone). */
const JUNE_15_2025 = new Date(2025, 5, 15, 12);

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  onPrimary: "#ffffffff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  onPrimaryContainer: "#21005dff",
  disabledContent: "#1d1b2061", // on-surface @0.38
};
const DARK = {
  primary: "#d0bcffff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  onPrimary: "#381e72ff",
  secondaryContainer: "#4a4458ff",
};

test("data pins: the applied grid rows pin the hub's modal range-selection data", () => {
  const d = rangeData as unknown as {
    grid: { width: number; columns: number; weeks: number };
    header: { gap: number; spaceBelow: number };
    day: {
      size: number;
      shape: string;
    };
    label: { typeRole: string };
    band: { height: number; shape: string };
    todayOutline: { width: number };
    weekdays: { typeRole: string; cellSize: number };
    subhead: { typeRole: string };
  };
  // Grid: 7 columns x 40dp = the 280px bare grid; 6 constant weeks.
  expect(d.grid.columns).toBe(7);
  expect(d.grid.weeks).toBe(6);
  expect(d.grid.width).toBe(d.day.size * d.grid.columns);
  expect(d.grid.width).toBe(280);
  // Day cell: 40dp corner-full (the modal set's date rows; docked's 48
  // belongs to the not-applied docked surface). The label rows are the
  // JSON's own top-level `label` block.
  expect(d.day.size).toBe(40);
  expect(d.day.shape).toBe("full");
  expect(d.label.typeRole).toBe("bodyLarge");
  // The active-indicator band: 40dp, corner-full (its COLOR is the
  // md.comp.date-range-picker.day.inRange.container token).
  expect(d.band.height).toBe(40);
  expect(d.band.shape).toBe("full");
  // Today outline width (its COLOR is the day.today.outline token).
  expect(d.todayOutline.width).toBe(1);
  // Weekdays: body-large in 40dp cells; subhead title-small; house header
  // spacing.
  expect(d.weekdays.typeRole).toBe("bodyLarge");
  expect(d.weekdays.cellSize).toBe(40);
  expect(d.subhead.typeRole).toBe("titleSmall");
  expect(d.header.gap).toBe(4);
  expect(d.header.spaceBelow).toBe(4);
});

test("token definitions: the color tables are md.comp.date-range-picker.* tokens whose paths are the override keys", () => {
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
  expect(DATE_RANGE_PICKER_TOKEN_NAME).toBe("dateRangePicker");
  walk(DATE_RANGE_PICKER_TOKENS as Record<string, unknown>, [
    "comp",
    "dateRangePicker",
  ]);
  // The calendar grid's cell states — the modal set's shared date rows, plus
  // the range overrides; every state carries the hub's three interaction rows.
  for (const state of ["unselected", "today", "selected", "inRange"]) {
    expect(paths).toContain(`comp.dateRangePicker.date.${state}.labelText.color`);
    for (const interaction of ["hover", "focus", "pressed"]) {
      expect(paths).toContain(
        `comp.dateRangePicker.date.${state}.${interaction}.stateLayer.color`,
      );
    }
  }
  for (const interaction of ["hover", "focus", "pressed"]) {
    expect(paths).toContain(
      `comp.dateRangePicker.date.${interaction}.stateLayer.opacity`,
    );
  }
  expect(paths).toContain("comp.dateRangePicker.date.container.shape");
  expect(paths).toContain("comp.dateRangePicker.date.container.width");
  expect(paths).toContain("comp.dateRangePicker.date.labelText.type");
  expect(paths).toContain("comp.dateRangePicker.date.today.container.outline.color");
  expect(paths).toContain("comp.dateRangePicker.date.today.container.outline.width");
  expect(paths).toContain("comp.dateRangePicker.date.selected.container.color");
  expect(paths).toContain("comp.dateRangePicker.rangeSelection.activeIndicator.container.color");
  expect(paths).toContain("comp.dateRangePicker.rangeSelection.activeIndicator.container.shape");
  expect(paths).toContain("comp.dateRangePicker.rangeSelection.month.subhead.type");
  expect(paths).toContain("comp.dateRangePicker.date.disabled.labelText.color");
  expect(paths).toContain("comp.dateRangePicker.date.disabled.selectedContainer");
  expect(paths).toContain("comp.dateRangePicker.date.disabled.selectedContent");
  expect(paths).toContain("comp.dateRangePicker.weekdays.labelText.type");
  expect(paths).toContain("comp.dateRangePicker.weekdays.labelText.color");
  // The disabled rows are the androidx DisabledAlpha derivations (@0.38);
  // everything else is a live role reference — no baked colors.
  expect(leafKinds["comp.dateRangePicker.date.disabled.labelText.color"]).toBe("derive");
  expect(leafKinds["comp.dateRangePicker.date.disabled.selectedContainer"]).toBe("derive");
  expect(leafKinds["comp.dateRangePicker.date.disabled.selectedContent"]).toBe("derive");
  expect(leafKinds["comp.dateRangePicker.rangeSelection.activeIndicator.container.color"]).toBe("reference");
  expect(leafKinds["comp.dateRangePicker.rangeSelection.month.subhead.color"]).toBe("reference");
  expect(leafKinds["comp.dateRangePicker.date.labelText.type"]).toBe("derive");
  expect(leafKinds["comp.dateRangePicker.weekdays.labelText.type"]).toBe("derive");
  // Color leaves are references/derivations; the migrated geometry, shape
  // and typography columns are addressable literals (the point of the
  // migration) and `type` aggregates are derivations.
  for (const path of paths) {
    if (path.endsWith(".color") || path.endsWith(".font")) {
      expect(["reference", "derive"]).toContain(leafKinds[path]);
    }
  }
});

test("token values: the leaves resolve to baseline roles inside a mounted app (probe fixture)", async () => {
  // The real cell fills/band/outline draw on Views (unreadable headlessly),
  // so the fixture binds probes to the SAME resolver the component runs —
  // role and derive leaves only resolve inside a mounted, themed app.
  const app = await open("../../../playground/fixtures/date-range-picker.tsx");
  const probe = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  expect(probe("probe-weekdays")).toBe(LIGHT.onSurface);
  expect(probe("probe-subhead")).toBe(LIGHT.onSurfaceVariant);
  // Content precedence: selected > inRange > today > unselected.
  expect(probe("probe-plain-label")).toBe(LIGHT.onSurface);
  expect(probe("probe-plain-layer")).toBe(LIGHT.onSurfaceVariant);
  expect(probe("probe-today-label")).toBe(LIGHT.primary);
  expect(probe("probe-today-outline")).toBe(LIGHT.primary);
  expect(probe("probe-selected-label")).toBe(LIGHT.onPrimary);
  expect(probe("probe-selected-fill")).toBe(LIGHT.primary);
  expect(probe("probe-in-range-label")).toBe(LIGHT.onSecondaryContainer);
  expect(probe("probe-in-range-fill")).toBe(LIGHT.secondaryContainer);
  // The in-range layer is the hub's on-primary-container row (distinct
  // from its on-secondary-container label) — the pair recorded in the
  // definition header.
  expect(probe("probe-in-range-layer")).toBe(LIGHT.onPrimaryContainer);
  // A band cell that is today keeps the today ring (androidx Day).
  expect(probe("probe-in-range-today-outline")).toBe(LIGHT.primary);
  expect(probe("probe-in-range-today-label")).toBe(LIGHT.onSecondaryContainer);
  // Disabled: labels @0.38, the endpoint circle + label @0.38, the band
  // stays full-alpha.
  expect(probe("probe-disabled-label")).toBe(LIGHT.disabledContent);
  expect(probe("probe-disabled-selected-fill")).toBe("#6750a461");
  expect(probe("probe-disabled-selected-label")).toBe("#ffffff61");
  expect(probe("probe-disabled-in-range-fill")).toBe(LIGHT.secondaryContainer);
  // Reactive to the appearance.
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe("probe-subhead") === DARK.onSurfaceVariant);
  expect(probe("probe-plain-label")).toBe(DARK.onSurface);
  expect(probe("probe-selected-fill")).toBe(DARK.primary);
  expect(probe("probe-in-range-fill")).toBe(DARK.secondaryContainer);
  await app.setColorScheme("light");
});

test("data pins: the surface chrome, docked set, year and menu rows are transcribed-NOT-applied", () => {
  const d = rangeData as unknown as {
    modalSurface: {
      applied: boolean;
      rows: {
        containerColor: string;
        containerElevation: string;
        containerShape: string;
        containerWidth: number;
        containerHeight: number;
        headerHeight: string;
        headline: string;
      };
    };
    dockedSet: { applied: boolean };
    yearSelection: { applied: boolean };
    menuRows: { applied: boolean };
    notExposed: Record<string, unknown>;
  };
  // The modal chrome: surface-container-high @ level3/extra-large base,
  // overridden to level0/none under range selection; 360 wide, 524 high
  // (the HUB value — androidx's 568 is the recorded delta), 128 range
  // header, title-large headline.
  expect(d.modalSurface.applied).toBe(false);
  expect(d.modalSurface.rows.containerColor).toBe("surfaceContainerHigh");
  expect(d.modalSurface.rows.containerElevation).toContain("level0");
  expect(d.modalSurface.rows.containerShape).toContain("none");
  expect(d.modalSurface.rows.containerWidth).toBe(360);
  expect(d.modalSurface.rows.containerHeight).toBe(524);
  expect(d.modalSurface.rows.headerHeight).toContain("128");
  expect(d.modalSurface.rows.headline).toContain("title-large");
  expect(d.dockedSet.applied).toBe(false);
  expect(d.yearSelection.applied).toBe(false);
  expect(d.menuRows.applied).toBe(false);
  // The notExposed blocks exist (input set, full-screen picker, mode
  // toggle, swipe, headline range text, keyboard grid) — field-wise, not
  // an exhaustive key list (the JSON carries $comment keys).
  for (const block of [
    "fullScreenPicker",
    "headlineRangeText",
    "keyboardGrid",
    "modeToggle",
    "modalInputSet",
    "swipeNavigation",
  ]) {
    expect(d.notExposed[block]).not.toBeNull();
  }
});

test("data pins: the deprecated rows, the hub-internal conflicts and the API ruling are recorded", () => {
  const d = rangeData as unknown as {
    deprecated: { surfaceTint: string; typos: string };
    androidxDelta: { containerHeight: string; disabledDateRows: string };
    apiMapping: { none: string };
    a11y: { targets: string };
    band: { shapeNote: string };
  };
  expect(d.deprecated.surfaceTint).toContain("Deprecated as part of the update");
  // The hub's own '.opcaity' duplicate rows, quoted.
  expect(d.deprecated.typos).toContain('.opcaity');
  // Hub 524 vs androidx 568 — hub wins (recorded).
  expect(d.androidxDelta.containerHeight).toContain("568");
  expect(d.androidxDelta.disabledDateRows).toContain("no token values");
  // No spec-forced API change; the 48dp target is the vertical-only slop.
  expect(d.apiMapping.none).toContain("no spec-forced API change");
  expect(d.a11y.targets).toContain("VERTICALLY only");
  // The per-cell band approximation is documented where it is applied.
  expect(d.band.shapeNote).toContain("square");
});

test("pure math: the state-layer composites pin withAlpha/blend on baseline data (src/foundation/tokens/color.json) values", () => {
  // Band cell hover/focus: on-primary-container @8/10% over the opaque
  // secondary-container band (light scheme).
  expect(blend("#e8def8", "#1d192b", 0.08)).toBe("#d8cee8");
  // Endpoint hover: on-primary @8% over primary — the same formula the
  // CDP probe documented on the button (rgb(115,94,171)).
  expect(blend("#6750a4", "#ffffff", 0.08)).toBe("#735eab");
  // Plain cell hover: on-surface-variant @8% over the transparent cell.
  expect(withAlpha("#49454f", 0.08)).toBe("#49454f14");
  // Disabled labels: on-surface @0.38 (alpha byte 0x61, the menu test's
  // constant); disabled selected endpoint: primary circle + on-primary
  // label @0.38.
  expect(withAlpha("#1d1b20", 0.38)).toBe("#1d1b2061");
  expect(withAlpha("#6750a4", 0.38)).toBe("#6750a461");
  expect(withAlpha("#ffffff", 0.38)).toBe("#ffffff61");
});

test("pure math: the 48dp target lifts the 40dp cell vertically only", () => {
  // hitSlopForTarget(40, 40) = 4 → the DayCell slop is {top:4, bottom:4}
  // (a symmetric slop would steal the flush neighbors' 4px strips).
  expect(hitSlopForTarget(40, 40)).toBe(4);
});

test("a11y: day labels carry the full date, the range role hint and ', today'; weekday headers are labeled", async () => {
  // The root fixture's fx-range mount, clock pinned to June 15 2025 so
  // todayISO() (the initial month + the today suffix) is deterministic.
  const app = await open("../../../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  expect(app.texts()).toContain("Range: none → none");
  // Weekday headers: the full weekday names label the columnheader cells.
  expect(app.shows("label:Sunday")).toBe(true);
  expect(app.shows("label:Thursday")).toBe(true);
  // POSITIVE CONTROL first (checkbox false-pass precedent): the enabled
  // today reports — the press fires the machine and the caption moves.
  await app.press("id:fx-range-day-2025-06-15");
  await app.waitFor("text:Range: 2025-06-15 → none");
  // Today + start: androidx's description stack appends ', today'.
  expect(app.shows("label:June 15, 2025, start of selected range, today")).toBe(true);
  // Complete a range in November 2026 (the preset re-anchors December):
  await app.press("id:fx-range-preset");
  await app.waitFor("text:December 2026");
  await app.press("id:fx-range-prev");
  await app.waitFor("text:November 2026");
  await app.press("id:fx-range-day-2026-11-05");
  await app.waitFor("text:Range: 2026-11-05 → none");
  await app.press("id:fx-range-day-2026-11-20");
  await app.waitFor("text:Range: 2026-11-05 → 2026-11-20");
  // Endpoints and the in-between band carry their range roles (an
  // in-range day that is not today carries no today suffix).
  expect(app.shows("label:November 5, 2026, start of selected range")).toBe(true);
  expect(app.shows("label:November 20, 2026, end of selected range")).toBe(true);
  expect(app.shows("label:November 12, 2026, in selected range")).toBe(true);
});

test("typescale + colors: the spec-forced body-large day grid, the title-small subhead and the dark scheme on the real spans", async () => {
  const app = await open("../../../playground/fixtures/library.tsx", { clock: { time: JUNE_15_2025 } });
  // Light scheme, real spans: the month subhead is TITLE-SMALL (14 — the
  // legacy title-medium was 16), weekday letters and day numbers are
  // BODY-LARGE (16 — legacy 12/14); plain day labels on-surface.
  expect(app.spanStyle("id:fx-range >> text:June 2025").fontSize).toBe(14);
  // The grid's two S letters share one style — nth=0 keeps it unambiguous.
  expect(app.spanStyle("id:fx-range-grid >> text:S >> nth=0").fontSize).toBe(16);
  const plainDay = app.spanStyle("id:fx-range-day-2025-06-16 >> text:16");
  expect(plainDay.fontSize).toBe(16);
  expect(plainDay.color).toBe(LIGHT.onSurface);
  // Press today (June 15): the endpoint label flips to on-primary.
  await app.press("id:fx-range-day-2025-06-15");
  await app.waitFor("text:Range: 2025-06-15 → none");
  expect(app.spanStyle("id:fx-range-day-2025-06-15 >> text:15").color).toBe(LIGHT.onPrimary);
  // The subhead re-resolves per state: on-surface-variant light.
  expect(app.spanStyle("id:fx-range >> text:June 2025").color).toBe(LIGHT.onSurfaceVariant);
  // Dark scheme: the same spans re-resolve through the roles.
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:fx-range >> text:June 2025").color).toBe(DARK.onSurfaceVariant);
  expect(app.spanStyle("id:fx-range-day-2025-06-16 >> text:16").color).toBe(DARK.onSurface);
  expect(app.spanStyle("id:fx-range-day-2025-06-15 >> text:15").color).toBe(DARK.onPrimary);
});

test("theme override reaches the REAL grid: cell geometry, day label, weekday and subhead", async () => {
  // The override fixture mounts the REAL DateRangePicker twice: under the
  // spec defaults and inside an app.Provider that registers `dateRangePicker`
  // and overrides the hub rows. spanStyle reads the rendered day/weekday/
  // month Text spans; the wrapper onLayout frames read the real grid width
  // (7 x date.container.width). The cell fill/outline still draw on Views
  // and remain UNVERIFIED by pixels — the outline width is read back through
  // the same tree the component binds.
  const app = await open("../../../playground/fixtures/date-range-picker-override.tsx", {
    clock: { time: JUNE_15_2025 },
  });

  // Defaults: body-large day number on-surface, body-large weekday
  // on-surface, title-small subhead on-surface-variant.
  const defaultDay = app.spanStyle("id:drp-default-day-2025-06-20 >> text:20");
  expect(defaultDay.fontSize).toBe(16);
  expect(defaultDay.color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:drp-default-grid >> text:S >> nth=0").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:drp-default >> text:June 2025").color).toBe(LIGHT.onSurfaceVariant);

  // The override reached the real consumers.
  const overrideDay = app.spanStyle("id:drp-override-day-2025-06-20 >> text:20");
  expect(overrideDay.fontSize).toBe(13);
  expect(overrideDay.color).toBe("#004400ff");
  expect(app.spanStyle("id:drp-override-grid >> text:S >> nth=0").color).toBe("#005500ff");
  expect(app.spanStyle("id:drp-override >> text:June 2025").color).toBe("#006600ff");

  // Geometry: the grid width is derived from date.container.width, so the
  // 48dp override widens the real grid by 7 x 8 = 56.
  const frameWidth = (value: string | undefined) =>
    Number(value!.split(" ")[1].split("x")[0]);
  const defaultWidth = frameWidth(app.texts().find((t) => t.startsWith("default ")));
  const overrideWidth = frameWidth(app.texts().find((t) => t.startsWith("override ")));
  expect(defaultWidth).toBe(280);
  expect(overrideWidth).toBe(336);
  expect(app.texts()).toContain("48x48");
  // The outline width row is bound by the same tree the cell reads.
  expect(app.texts()).toContain("3");
  expect(app.texts()).toContain("13px");
});
