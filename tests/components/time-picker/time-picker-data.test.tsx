import { expect, open, test } from "nsh/test";
import {
  TIME_INPUT_TOKENS,
  TIME_INPUT_TOKEN_NAME,
  TIME_PICKER_TOKENS,
  TIME_PICKER_TOKEN_NAME,
} from "../../../src/components/time-picker/tokens";
import type { TimePickerTokenSource } from "../../../src/components/time-picker/geometry";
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

test("token definitions: TWO independent namespaces, hub row names verbatim", () => {
  // The dial set and the input set are separate registration/override
  // addresses (the text-field precedent) — never one legacy `time-picker`.
  expect(TIME_PICKER_TOKEN_NAME).toBe("timePicker");
  expect(TIME_INPUT_TOKEN_NAME).toBe("timeInput");

  const pathsOf = (defaults: Record<string, unknown>, namespace: string[]) => {
    const paths: string[] = [];
    const kindOf: Record<string, string> = {};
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
          kindOf[path] = kind(value);
        }
      }
    };
    walk(defaults, namespace);
    return { paths, kindOf };
  };

  const dialSet = pathsOf(TIME_PICKER_TOKENS as unknown as Record<string, unknown>, [
    "comp",
    TIME_PICKER_TOKEN_NAME,
  ]);
  const inputSet = pathsOf(TIME_INPUT_TOKENS as unknown as Record<string, unknown>, [
    "comp",
    TIME_INPUT_TOKEN_NAME,
  ]);
  const dial = dialSet.paths;
  const input = inputSet.paths;

  // The DIAL set's hub rows: container, clock dial (color/shape/size/labels/
  // selector), time selector (geometry/labels/separator/state rows), period
  // selector, headline and the state-layer opacities.
  expect(dial).toContain("comp.timePicker.container.color");
  expect(dial).toContain("comp.timePicker.container.elevation");
  expect(dial).toContain("comp.timePicker.container.shape");
  expect(dial).toContain("comp.timePicker.clockDial.color");
  expect(dial).toContain("comp.timePicker.clockDial.shape");
  expect(dial).toContain("comp.timePicker.clockDial.container.size");
  expect(dial).toContain("comp.timePicker.clockDial.labelText.type");
  expect(dial).toContain("comp.timePicker.clockDial.selected.labelText.color");
  expect(dial).toContain("comp.timePicker.clockDial.unselected.labelText.color");
  expect(dial).toContain("comp.timePicker.clockDial.selector.handle.container.color");
  expect(dial).toContain("comp.timePicker.clockDial.selector.handle.container.size");
  expect(dial).toContain("comp.timePicker.clockDial.selector.center.container.size");
  expect(dial).toContain("comp.timePicker.clockDial.selector.track.container.width");
  expect(dial).toContain("comp.timePicker.timeSelector.container.width");
  expect(dial).toContain("comp.timePicker.timeSelector.24hVertical.container.width");
  expect(dial).toContain("comp.timePicker.timeSelector.container.height");
  expect(dial).toContain("comp.timePicker.timeSelector.selected.container.color");
  expect(dial).toContain("comp.timePicker.timeSelector.unselected.container.color");
  expect(dial).toContain("comp.timePicker.timeSelector.separator.color");
  expect(dial).toContain("comp.timePicker.timeSelector.separator.type");
  expect(dial).toContain("comp.timePicker.periodSelector.selected.container.color");
  expect(dial).toContain("comp.timePicker.periodSelector.container.shape");
  expect(dial).toContain("comp.timePicker.periodSelector.outline.color");
  expect(dial).toContain("comp.timePicker.periodSelector.vertical.container.height");
  expect(dial).toContain("comp.timePicker.periodSelector.horizontal.container.width");
  expect(dial).toContain("comp.timePicker.headline.type");
  expect(dial).toContain("comp.timePicker.timeSelector.hover.stateLayer.opacity");
  expect(dial).toContain("comp.timePicker.timeSelector.selected.pressed.stateLayer.color");
  expect(dial).toContain("comp.timePicker.periodSelector.unselected.focus.labelText.color");
  expect(dial).toContain("comp.timePicker.periodSelector.pressed.stateLayer.opacity");
  // Extensions stay explicitly outside the hub rows.
  expect(dial).toContain("comp.timePicker.supportingText.color");
  expect(dial).toContain("comp.timePicker.scroll.itemHeight");
  expect(dial).toContain("comp.timePicker.vibrant.fieldHeight");

  // The INPUT set's hub rows: container, time input field (geometry/labels/
  // supporting text/separator/focus rows), period selector, headline and
  // the focus indicator.
  expect(input).toContain("comp.timeInput.container.color");
  expect(input).toContain("comp.timeInput.container.elevation");
  expect(input).toContain("comp.timeInput.container.shape");
  expect(input).toContain("comp.timeInput.timeInputField.container.color");
  expect(input).toContain("comp.timeInput.timeInputField.container.shape");
  expect(input).toContain("comp.timeInput.timeInputField.container.width");
  expect(input).toContain("comp.timeInput.timeInputField.container.height");
  expect(input).toContain("comp.timeInput.timeInputField.labelText.type");
  expect(input).toContain("comp.timeInput.timeInputField.supportingText.type");
  expect(input).toContain("comp.timeInput.timeInputField.separator.color");
  expect(input).toContain("comp.timeInput.timeInputField.hover.stateLayer.opacity");
  expect(input).toContain("comp.timeInput.timeInputField.focus.outline.width");
  expect(input).toContain("comp.timeInput.timeInputField.focus.labelText.color");
  expect(input).toContain("comp.timeInput.periodSelector.container.width");
  expect(input).toContain("comp.timeInput.periodSelector.container.height");
  expect(input).toContain("comp.timeInput.periodSelector.outline.width");
  expect(input).toContain("comp.timeInput.periodSelector.labelText.type");
  expect(input).toContain("comp.timeInput.periodSelector.selected.container.color");
  expect(input).toContain("comp.timeInput.periodSelector.selected.pressed.stateLayer.color");
  expect(input).toContain("comp.timeInput.periodSelector.hover.stateLayer.opacity");
  expect(input).toContain("comp.timeInput.headline.type");
  expect(input).toContain("comp.timeInput.focus.indicator.thickness");
  // Extensions: the dialog copies + the androidx error hint and vibrant set.
  expect(input).toContain("comp.timeInput.dialog.title");
  expect(input).toContain("comp.timeInput.dialog.scrim");
  expect(input).toContain("comp.timeInput.timeInputField.supportingText.error");
  expect(input).toContain("comp.timeInput.vibrant.fieldWidth");

  // The legacy / collapsed names are GONE from both sets.
  for (const path of [...dial, ...input]) {
    expect(path.startsWith("comp.time-picker.")).toBe(false);
    expect(path.startsWith("comp.timePicker.dial.")).toBe(false);
    expect(path.startsWith("comp.timePicker.field.")).toBe(false);
    expect(path.startsWith("comp.timePicker.dialog.")).toBe(false);
    expect(path.startsWith("comp.timeInput.field.")).toBe(false);
  }

  // Leaf channels: sys references except the transparent rows and the
  // scrim/opacity derivations.
  expect(dialSet.kindOf["comp.timePicker.container.color"]).toBe("reference");
  expect(dialSet.kindOf["comp.timePicker.timeSelector.selected.container.color"]).toBe(
    "reference",
  );
  expect(inputSet.kindOf["comp.timeInput.dialog.scrim"]).toBe("derive");

  // Typography aggregates are DERIVED from their own columns.
  const contract = TIME_INPUT_TOKENS as unknown as {
    timeInputField: { labelText: { type: Record<string, unknown> }; separator: { type: Record<string, unknown> } };
    headline: { type: Record<string, unknown> };
  };
  for (const row of [contract.timeInputField.labelText, contract.timeInputField.separator, contract.headline]) {
    expect("derive" in row.type).toBe(true);
  }
  const dialContract = TIME_PICKER_TOKENS as unknown as {
    clockDial: { labelText: { type: Record<string, unknown> } };
    timeSelector: { labelText: { type: Record<string, unknown> } };
    periodSelector: { labelText: { type: Record<string, unknown> } };
  };
  for (const row of [dialContract.clockDial.labelText, dialContract.timeSelector.labelText, dialContract.periodSelector.labelText]) {
    expect("derive" in row.type).toBe(true);
  }
});

/** The resolver trees the geometry/metrics helpers read (the defaults ARE
 * the definition; geometry leaves are literals, so the runtime read works). */
const TREES = {
  picker: TIME_PICKER_TOKENS,
  input: TIME_INPUT_TOKENS,
  resolved: false,
} as unknown as TimePickerTokenSource;

test("metrics: standard / vibrant / uncontained / scroll geometry resolve from the token trees", () => {
  const std = timePickerMetrics(TREES, { kind: "dial", is24: true });
  expect(std.fieldW).toBe(114);
  expect(std.fieldH).toBe(80);
  expect(std.sepW).toBe(24);
  expect(std.periodW).toBe(52);
  expect(std.periodH).toBe(80);
  expect(std.padding).toBe(24);
  expect(std.contained).toBe(true);
  expect(std.displayToDial).toBe(36);
  expect(timePickerMetrics(TREES, { kind: "dial", is24: false }).fieldW).toBe(96);
  const vib = timePickerMetrics(TREES, { kind: "dial", vibrant: true, is24: true });
  expect(vib.fieldW).toBe(132);
  expect(vib.fieldH).toBe(120);
  expect(vib.sepW).toBe(16);
  expect(vib.periodW).toBe(56);
  expect(vib.periodH).toBe(120);
  expect(vib.contained).toBe(true);
  expect(vib.shape).toBe("large");
  expect(vib.periodShape).toBe("full");
  expect(timePickerMetrics(TREES, { kind: "dial", vibrant: true, is24: false }).fieldW).toBe(100);
  const bare = timePickerMetrics(TREES, { kind: "dial", contained: false });
  expect(bare.contained).toBe(false);
  expect(bare.padding).toBe(0);
  const input = timePickerMetrics(TREES, { kind: "input" });
  expect(input.fieldW).toBe(96);
  expect(input.fieldH).toBe(72);
  expect(input.periodH).toBe(72);
  expect(timePickerMetrics(TREES, { kind: "input", vibrant: true }).fieldH).toBe(120);
  expect(timePickerMetrics(TREES, { kind: "scroll", contained: true }).fieldH).toBe(120);
  expect(timePickerMetrics(TREES, { kind: "scroll", contained: true }).itemH).toBe(52);
  expect(timePickerMetrics(TREES, { kind: "scroll", contained: false }).fieldH).toBe(136);
  expect(timePickerMetrics(TREES, { kind: "scroll", contained: false }).itemH).toBe(60);
});
