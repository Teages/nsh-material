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
