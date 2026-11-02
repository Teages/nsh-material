/**
 * Targeted validation for the token-stack SegmentedButton rebuild:
 * selection semantics (single + multiple), selected/unselected label
 * colors read on the REAL component's Text spans, container/divider/
 * disabled colors through the component's own `segmentedButtonColors`
 * resolver over the component token tree (probe fixtures), the token
 * definitions' shape, theme-switch reactivity, disabled gating, the icon
 * contract, presses, and the non-color data pins against
 * segmented-button.json + the theme helpers the component resolves
 * through.
 *
 * EVIDENCE BOUNDARY (coordinator ruling): headless color probes bound to
 * the resolver (over the component token tree bound in the fixture —
 * md.comp.segmented-button.*) verify the RESOLVER and its reactivity, not
 * the real segment containers' rendered visuals — spanStyle reads TEXT spans
 * only, and carries a span's COLOR (not its backgroundColor — the
 * engine does not populate it, coordinator-isolated), so EVERY resolved
 * value is COLOR-ENCODED on the probe Text; the enabled unselected
 * container's null row is asserted in a pure-data case against the token
 * definition and a theme-less tree (the themed rows are probed themed).
 * The segment labels ARE real component spans (unlike an icon button's
 * Canvas content), so the label-color assertions below DO read the
 * rendered component; container/divider pixels remain pending the CDP
 * runtime verification wave. Theme values asserted
 * here come from src/foundation/tokens/color.json — the test fails if either the data
 * pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import {
  type ComponentTokenTree,
  type ComponentDefaults,
  componentTokenTree,
} from "../../../src/foundation/component-tokens";
import { segmentedButtonColors } from "../../../src/components/segmented-button/index";
import {
  SEGMENTED_BUTTON_TOKENS,
  type SegmentedButtonTokenContract,
} from "../../../src/components/segmented-button/tokens";
import { hitSlopForTarget, typeStyle } from "../../../src/foundation/theme";
import segData from "../../../src/components/segmented-button/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  onSurface: "#1d1b20ff",
  onSecondaryContainer: "#1d192bff",
  secondaryContainer: "#e8def8ff",
  outline: "#79747eff",
  // on-surface at the disabled content opacity 0.38:
  disabledContent: "#1d1b2061",
  // on-surface at the disabled outline opacity 0.12:
  disabledOutline: "#1d1b201f",
};
const DARK = { onSurface: "#e6e0e9ff", onSecondaryContainer: "#e8def8ff" };

test("single-select: pressing keeps one id and moves the selection (real labels re-color)", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  expect(app.texts()).toContain("Plan: days");
  // Initial selection: Days carries the selected content color, the
  // others the unselected one (real spans of the real component).
  expect(app.spanStyle("id:seg-single-days >> text:Days").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:seg-single-weeks >> text:Weeks").color).toBe(LIGHT.onSurface);
  await app.press("id:seg-single-weeks");
  await app.waitFor("text:Plan: weeks");
  expect(app.spanStyle("id:seg-single-weeks >> text:Weeks").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:seg-single-days >> text:Days").color).toBe(LIGHT.onSurface);
  await app.press("id:seg-single-months");
  await app.waitFor("text:Plan: months");
  expect(app.spanStyle("id:seg-single-months >> text:Months").color).toBe(
    LIGHT.onSecondaryContainer,
  );
});

test("multiple: presses toggle ids in and out of the value array", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  expect(app.texts()).toContain("Filters: 0");
  await app.press("id:seg-multi-low");
  await app.waitFor("text:Filters: 1");
  await app.press("id:seg-multi-mid");
  await app.waitFor("text:Filters: 2");
  // Toggling a selected segment off.
  await app.press("id:seg-multi-low");
  await app.waitFor("text:Filters: 1");
  // The still-selected segment shows the selected color, the toggled-off
  // one the unselected color (real spans).
  expect(app.spanStyle("id:seg-multi-mid >> text:Mid").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:seg-multi-low >> text:Low").color).toBe(LIGHT.onSurface);
});

test("theme override: the per-state label row paints the REAL segment on hover", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx", {
    platform: "macos",
  });
  const label = () => app.spanStyle("id:seg-override-ov >> text:Overridden").color;
  expect(label()).not.toBe("#ff0000ff");
  await app.hover("id:seg-override-ov");
  await app.wait(100);
  // The real Text takes selected.hover.labelText.color from the provider.
  expect(label()).toBe("#ff0000ff");
  // Focus/pressed resolve through the same tree the segment binds (the
  // focused label needs an unbounded Tab walk in this multi-control fixture).
  expect(app.spanStyle("id:probe-ov-focus-label >> text:probe-ov-focus-label").color).toBe(
    "#00ff00ff",
  );
  expect(app.spanStyle("id:probe-ov-pressed-label >> text:probe-ov-pressed-label").color).toBe(
    "#0000ffff",
  );
});

test("resolver probes: selected/unselected/disabled rows of md.comp.outlinedSegmentedButton.*", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  // EVIDENCE BOUNDARY: these probes read the component's own
  // `segmentedButtonColors` resolver — the resolver + data, not the real
  // segment nodes (see the fixture header). All COLOR-ENCODED: the
  // probe id names the resolver field its Text color carries.
  expect(app.spanStyle("id:probe-sel-label >> text:probe-sel-label").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // The selected container (opaque secondary-container fill).
  expect(app.spanStyle("id:probe-sel-container >> text:probe-sel-container").color).toBe(
    LIGHT.secondaryContainer,
  );
  expect(app.spanStyle("id:probe-unsel-label >> text:probe-unsel-label").color).toBe(
    LIGHT.onSurface,
  );
  // The selected icon row repeats on-secondary-container (the spec's
  // selected.with-icon.icon.color).
  expect(app.spanStyle("id:probe-sel-icon >> text:probe-sel-icon").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // The enabled border/segment divider rides the outline row.
  expect(app.spanStyle("id:probe-outline >> text:probe-outline").color).toBe(LIGHT.outline);
  // Disabled label and icon are on-surface @0.38 in BOTH selection states, the
  // outline is on-surface @0.12, and the SELECTED container keeps its fill
  // (androidx; see ./segmented-button/tokens.ts's disabled note).
  expect(
    app.spanStyle("id:probe-sel-disabled-label >> text:probe-sel-disabled-label")
      .color,
  ).toBe(LIGHT.disabledContent);
  expect(
    app.spanStyle("id:probe-sel-disabled-container >> text:probe-sel-disabled-container")
      .color,
  ).toBe(LIGHT.secondaryContainer);
  expect(
    app.spanStyle("id:probe-unsel-disabled-label >> text:probe-unsel-disabled-label")
      .color,
  ).toBe(LIGHT.disabledContent);
  expect(
    app.spanStyle("id:probe-disabled-outline >> text:probe-disabled-outline")
      .color,
  ).toBe(LIGHT.disabledOutline);
});

test("segmented button tokens: the unselected container color row is null (pure data)", () => {
  // The definition's null default. The defaults' public type is the
  // CONTRACT, so a nested group can also be a whole reference/derive —
  // narrow to the inline defaults we wrote (the card.test precedent).
  const unselected = SEGMENTED_BUTTON_TOKENS.unselected as unknown as {
    container: { color: string | null };
  };
  expect(unselected.container.color).toBeNull();
  // …and the leaves over a theme-less tree. Only the LITERAL leaves are read
  // here: any role reference or derive() needs a mounted app (no scope has a
  // value outside one), so the themed rows are probed in the app tests above
  // and below (including the opaque fills via the -container probes).
  const tokens: ComponentTokenTree<SegmentedButtonTokenContract> = componentTokenTree(
    SEGMENTED_BUTTON_TOKENS,
    null,
    "outlinedSegmentedButton",
  );
  expect(tokens.unselected.container.color()).toBeNull();
  const colors = segmentedButtonColors({}, tokens);
  expect(colors.container).toBeNull();
  // The disabled container is the androidx extension: a ROLE reference, not a
  // null literal (unselected disables still paint no fill, via the resolver).
  expect(segmentedButtonColors({ disabled: true }, tokens).container).toBeNull();
  expect(colors.labelOpacity).toBe(1);
});

test("disabled: presses are swallowed and the disabled tokens show on the real label", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  expect(app.enabled("id:seg-disabled-days")).toBe(false);
  await expect(() => app.press("id:seg-disabled-days")).rejects.toThrow();
  expect(app.texts()).toContain("Pick: days");
  expect(app.texts()).toContain("Taps: 0");
  // The disabled selected label shows on-surface @0.38 (real span).
  expect(app.spanStyle("id:seg-disabled-days >> text:Days").color).toBe(
    LIGHT.disabledContent,
  );
  // Enabled segments still report.
  await app.press("id:seg-disabled-weeks");
  await app.waitFor("text:Pick: weeks");
  await app.waitFor("text:Taps: 1");
});

test("theme switching: the resolver is reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  expect(app.spanStyle("id:probe-sel-label >> text:probe-sel-label").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:probe-unsel-label >> text:probe-unsel-label").color).toBe(
    LIGHT.onSurface,
  );
  await app.setColorScheme("dark");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-sel-label >> text:probe-sel-label").color ===
      DARK.onSecondaryContainer,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-unsel-label >> text:probe-unsel-label").color ===
      DARK.onSurface,
  );
  await app.setColorScheme("light");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-sel-label >> text:probe-sel-label").color ===
      LIGHT.onSecondaryContainer,
  );
});

test("icon contract: named icons render (Canvas) and the group stays pressable", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  // Icon slots with names draw on Canvas (unreadable by spanStyle) —
  // the contract check is that they render and presses still land.
  await app.press("id:seg-icon-night");
  await app.waitFor("text:View: night");
  await app.press("id:seg-icon-day");
  await app.waitFor("text:View: day");
});

test("presses: every group reports through onChange and the sm size selects too", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  await app.press("id:seg-sm-weeks");
  await app.waitFor("text:Scale: weeks");
  await app.press("id:seg-sm-months");
  await app.waitFor("text:Scale: months");
});

test("label typescale: segments render label-large (14/500) on the real spans", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  const label = app.spanStyle("id:seg-single-days >> text:Days");
  expect(label.fontSize).toBe(typeStyle("labelLarge").fontSize);
  expect(label.fontSize).toBe(14);
  expect(label.fontWeight).toBe(500);
});

test("data: segmented-button.json keeps only the Measurements-table spaces; the hub length rows are tokens", () => {
  const size = segData.size as unknown as Record<
    string,
    { leadingSpace: number; trailingSpace: number; iconLabelSpace: number }
  >;
  for (const key of ["sm", "md"]) {
    // Hub Measurements + androidx ContentPadding: 12dp sides, 8dp between
    // elements. The height/shape/icon-size/typescale rows moved to the
    // component tokens (sm = the hub's only 40dp row; md = API-only legacy).
    expect(size[key].leadingSpace).toBe(12);
    expect(size[key].trailingSpace).toBe(12);
    expect(size[key].iconLabelSpace).toBe(8);
  }
  // The COLOR tables and the hub LENGTH/SHAPE/TYPOGRAPHY rows are component
  // tokens now — the JSON carries spaces, behavior and motion only.
  expect("color" in segData).toBe(false);
  expect("height" in size.sm).toBe(false);
  // Behavior + provenance pins.
  expect(segData.behavior.minSegmentWidth).toBe(58);
  expect(segData.behavior.minTouchTarget).toBe(48);
  expect(segData.source.hub).toContain("segmented-buttons/specs.md");
});

test("token definitions: the spec rows are the override keys", () => {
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
  walk(SEGMENTED_BUTTON_TOKENS as Record<string, unknown>, [
    "comp",
    "outlinedSegmentedButton",
  ]);
  // The hub's container/outline columns.
  for (const path of [
    "comp.outlinedSegmentedButton.sm.container.height",
    "comp.outlinedSegmentedButton.sm.container.shape",
    "comp.outlinedSegmentedButton.sm.withIcon.icon.size",
    "comp.outlinedSegmentedButton.md.container.height",
    "comp.outlinedSegmentedButton.outline.color",
    "comp.outlinedSegmentedButton.outline.width",
  ]) {
    expect(paths).toContain(path);
  }
  // The five label-text columns AND the derived aggregate.
  for (const field of ["font", "size", "lineHeight", "tracking", "weight", "type"]) {
    expect(paths).toContain(`comp.outlinedSegmentedButton.labelText.${field}`);
  }
  // The three interaction opacities and the focus-indicator rows.
  for (const state of ["hover", "focus", "pressed"]) {
    expect(paths).toContain(`comp.outlinedSegmentedButton.${state}.stateLayer.opacity`);
  }
  for (const path of [
    "comp.outlinedSegmentedButton.focus.indicator.color",
    "comp.outlinedSegmentedButton.focus.indicator.thickness",
    "comp.outlinedSegmentedButton.focus.indicator.outline.offset",
  ]) {
    expect(paths).toContain(path);
  }
  // Selection rows: container/label/icon + the three interaction colors.
  for (const state of ["selected", "unselected"]) {
    for (const path of [
      `${state}.container.color`,
      `${state}.labelText.color`,
      `${state}.icon.color`,
      `${state}.hover.stateLayer.color`,
      `${state}.focus.labelText.color`,
      `${state}.pressed.icon.color`,
    ]) {
      expect(paths).toContain(`comp.outlinedSegmentedButton.${path}`);
    }
  }
  // The global disabled rows (color + opacity kept separate) and the androidx
  // disabled-container extension.
  for (const path of [
    "disabled.outline.color",
    "disabled.outline.opacity",
    "disabled.labelText.color",
    "disabled.labelText.opacity",
    "disabled.icon.color",
    "disabled.icon.opacity",
    "disabled.container.color",
  ]) {
    expect(paths).toContain(`comp.outlinedSegmentedButton.${path}`);
  }
  // Leaf kinds: sizes/opacities are literals, colors are role references,
  // the type aggregate and the smoke shape are derivations.
  expect(leafKinds["comp.outlinedSegmentedButton.sm.container.height"]).toBe("literal");
  expect(leafKinds["comp.outlinedSegmentedButton.sm.container.shape"]).toBe("derive");
  expect(leafKinds["comp.outlinedSegmentedButton.labelText.type"]).toBe("derive");
  expect(leafKinds["comp.outlinedSegmentedButton.labelText.size"]).toBe("reference");
  expect(leafKinds["comp.outlinedSegmentedButton.selected.container.color"]).toBe("reference");
  expect(leafKinds["comp.outlinedSegmentedButton.unselected.container.color"]).toBe("literal");
  expect(leafKinds["comp.outlinedSegmentedButton.disabled.labelText.opacity"]).toBe("literal");
  // The legacy non-spec rows are gone.
  for (const path of [
    "comp.outlinedSegmentedButton.outlineWidth",
    "comp.outlinedSegmentedButton.divider",
    "comp.outlinedSegmentedButton.dividerWidth",
    "comp.outlinedSegmentedButton.selected.content",
  ]) {
    expect(paths).not.toContain(path);
  }
  // Values: the hub rows, field-wise.
  const def = SEGMENTED_BUTTON_TOKENS as unknown as Record<string, any>;
  expect(def.sm.container.height).toBe(40);
  expect(def.md.container.height).toBe(56);
  expect(def.sm.withIcon.icon.size).toBe(18);
  expect(def.outline.width).toBe(1);
  expect(def.unselected.container.color).toBeNull();
  expect(def.disabled.labelText.opacity).toBe(0.38);
  expect(def.disabled.outline.opacity).toBe(0.12);
  // The sm shape is the corner-full resolution (half the 40dp container).
  const tokens: ComponentTokenTree<SegmentedButtonTokenContract> = componentTokenTree(
    SEGMENTED_BUTTON_TOKENS,
    null,
    "outlinedSegmentedButton",
  );
  expect(tokens.sm.container.shape()).toBe(20);
  expect(tokens.md.container.shape()).toBe(28);
  // The focus-indicator numeric rows are sys nulls (no fabricated ring).
  expect(tokens.focus.indicator.thickness()).toBeNull();
  expect(tokens.focus.indicator.outline.offset()).toBeNull();
});

test("touch targets: the 40dp sm size lifts to 48 vertically (connected group — no horizontal slop)", () => {
  // The component applies this math to { top, bottom } only; a symmetric
  // slop would overlap the adjacent segment's target.
  expect(hitSlopForTarget(40, 40)).toBe(4);
  expect(hitSlopForTarget(56, 56)).toBe(undefined);
});

test("platforms: android (native ripple) and web (ink) both render and press", async () => {
  const android = await open("../../../playground/fixtures/segmented-button.tsx", { platform: "android" });
  await android.press("id:seg-single-weeks");
  await android.waitFor("text:Plan: weeks");

  const web = await open("../../../playground/fixtures/segmented-button.tsx", { platform: "web" });
  await web.press("id:seg-single-months");
  await web.waitFor("text:Plan: months");
  await web.hover("id:seg-single-days"); // hover state layer path must not throw
});
