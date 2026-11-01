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
  type SegmentedButtonDisabledTokenContract,
  type SegmentedButtonStateTokenContract,
  type SegmentedButtonTokenContract,
} from "../../../src/components/segmented-button/tokens";
import { cornerRadius, hitSlopForTarget, typeStyle, type CornerToken } from "../../../src/foundation/theme";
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

test("resolver probes: selected/unselected/disabled colors per md.comp.segmented-button.*", async () => {
  const app = await open("../../../playground/fixtures/segmented-button.tsx");
  // EVIDENCE BOUNDARY: these probes read the component's own
  // `segmentedButtonColors` resolver — the resolver + data, not the real
  // segment nodes (see the fixture header). All COLOR-ENCODED: the
  // probe id names the resolver field its Text color carries.
  expect(app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // The selected container (opaque secondary-container fill).
  expect(app.spanStyle("id:probe-sel-container >> text:probe-sel-container").color).toBe(
    LIGHT.secondaryContainer,
  );
  expect(app.spanStyle("id:probe-unsel-content >> text:probe-unsel-content").color).toBe(
    LIGHT.onSurface,
  );
  // The enabled divider rides outline.
  expect(app.spanStyle("id:probe-divider >> text:probe-divider").color).toBe(LIGHT.outline);
  // Disabled content is on-surface @0.38 in BOTH selection states, and
  // the SELECTED container keeps its fill (androidx; see
  // ./segmented-button/tokens.ts's disabled note).
  expect(
    app.spanStyle("id:probe-sel-disabled-content >> text:probe-sel-disabled-content")
      .color,
  ).toBe(LIGHT.disabledContent);
  expect(
    app.spanStyle("id:probe-sel-disabled-container >> text:probe-sel-disabled-container")
      .color,
  ).toBe(LIGHT.secondaryContainer);
  expect(
    app.spanStyle("id:probe-unsel-disabled-content >> text:probe-unsel-disabled-content")
      .color,
  ).toBe(LIGHT.disabledContent);
});

test("segmented button tokens: the unselected container resolves null (pure data)", () => {
  // The definition's null default. The defaults' public type is the
  // CONTRACT, so a nested group can also be a whole reference/derive —
  // narrow to the inline defaults we wrote (the card.test precedent).
  type StateDefaults = ComponentDefaults<SegmentedButtonStateTokenContract>;
  const unselected = SEGMENTED_BUTTON_TOKENS.unselected as StateDefaults;
  const disabled = unselected.disabled as ComponentDefaults<SegmentedButtonDisabledTokenContract>;
  expect(unselected.container).toBeNull();
  expect(disabled.container).toBeNull();
  // …and the leaves over a theme-less tree. Only the LITERAL leaves are read
  // here: any role reference or derive() needs a mounted app (no scope has a
  // value outside one), so the themed rows are probed in the app tests above
  // and below (including the opaque fills via the -container probes).
  const tokens: ComponentTokenTree<SegmentedButtonTokenContract> = componentTokenTree(
    SEGMENTED_BUTTON_TOKENS,
    null,
    "segmented-button",
  );
  expect(tokens.unselected.container()).toBeNull();
  expect(tokens.unselected.disabled.container()).toBeNull();
  expect(segmentedButtonColors({}, tokens).container).toBeNull();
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
  expect(app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:probe-unsel-content >> text:probe-unsel-content").color).toBe(
    LIGHT.onSurface,
  );
  await app.setColorScheme("dark");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color ===
      DARK.onSecondaryContainer,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-unsel-content >> text:probe-unsel-content").color ===
      DARK.onSurface,
  );
  await app.setColorScheme("light");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color ===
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

test("data: segmented-button.json pins the non-color hub columns (sizes, shape, behavior)", () => {
  const size = segData.size as unknown as Record<
    string,
    {
      height: number;
      leadingSpace: number;
      trailingSpace: number;
      iconLabelSpace: number;
      iconSize: number;
      typeRole: string;
      shape: CornerToken;
    }
  >;
  // sm = the hub's only height (40dp); md = the API-only legacy default.
  expect(size.sm.height).toBe(40);
  expect(size.md.height).toBe(56);
  for (const key of ["sm", "md"]) {
    // Hub Measurements + androidx ContentPadding: 12dp sides, 8dp between
    // elements; the 18dp icon token; label-large; corner-full.
    expect(size[key].leadingSpace).toBe(12);
    expect(size[key].trailingSpace).toBe(12);
    expect(size[key].iconLabelSpace).toBe(8);
    expect(size[key].iconSize).toBe(18);
    expect(size[key].typeRole).toBe("labelLarge");
    expect(size[key].shape).toBe("full");
  }
  // The pill: full corner = half the height (exact numbers keep CSS
  // corner transitions step-free).
  expect(cornerRadius(size.sm.shape, size.sm.height)).toBe(20);
  expect(cornerRadius(size.md.shape, size.md.height)).toBe(28);
  // The COLOR tables are component tokens now (./segmented-button/tokens.ts)
  // — the JSON carries sizes, shapes, behavior and motion only.
  expect("color" in segData).toBe(false);
  // Behavior + provenance pins.
  expect(segData.behavior.minSegmentWidth).toBe(58);
  expect(segData.behavior.minTouchTarget).toBe(48);
  expect(segData.source.hub).toContain("segmented-buttons/specs.md");
});

test("token definitions: the color tables are component tokens whose paths are the override keys", () => {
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
    "segmented-button",
  ]);
  // The outline/divider rows carry the color AND its width (both moved out
  // of the JSON's former color block — see the token file's header; the
  // outline/outlineWidth pair is the checkbox/button row shape).
  expect(paths).toContain("comp.segmented-button.outline");
  expect(paths).toContain("comp.segmented-button.outlineWidth");
  expect(paths).toContain("comp.segmented-button.divider");
  expect(paths).toContain("comp.segmented-button.dividerWidth");
  // The two selection rows and their disabled sub-rows.
  expect(paths).toContain("comp.segmented-button.selected.container");
  expect(paths).toContain("comp.segmented-button.selected.content");
  expect(paths).toContain("comp.segmented-button.selected.disabled.container");
  expect(paths).toContain("comp.segmented-button.unselected.disabled.content");
  expect(paths).toContain("comp.segmented-button.unselected.disabled.divider");
  // Shape: 4 leaves per state row (container/content/stateLayer + the
  // disabled group's 4) — the shape the resolver and the type rely on.
  expect(paths.length).toBe(4 + 2 * (3 + 4));
  // Leaf kinds: widths and the content opacity are literals, null
  // containers stay literals, selected is a role reference, the disabled
  // rows are derivations (on-surface @0.38 / @0.12, the fill at 1.0).
  expect(leafKinds["comp.segmented-button.outlineWidth"]).toBe("literal");
  expect(leafKinds["comp.segmented-button.dividerWidth"]).toBe("literal");
  expect(leafKinds["comp.segmented-button.outline"]).toBe("reference");
  expect(leafKinds["comp.segmented-button.divider"]).toBe("reference");
  expect(leafKinds["comp.segmented-button.unselected.disabled.contentOpacity"]).toBe("literal");
  expect(leafKinds["comp.segmented-button.unselected.container"]).toBe("literal");
  expect(leafKinds["comp.segmented-button.selected.container"]).toBe("reference");
  expect(leafKinds["comp.segmented-button.selected.stateLayer"]).toBe("reference");
  expect(leafKinds["comp.segmented-button.selected.disabled.container"]).toBe("derive");
  expect(leafKinds["comp.segmented-button.selected.disabled.content"]).toBe("derive");
  expect(leafKinds["comp.segmented-button.unselected.disabled.divider"]).toBe("derive");
  // The disabled rows color no state layer (the engine skips hover/focus while
  // disabled; the resolver reports the enabled same-selection layer).
  expect(leafKinds["comp.segmented-button.unselected.disabled.stateLayer"]).toBe(undefined);
  // Values: the hub rows, field-wise.
  const def = SEGMENTED_BUTTON_TOKENS as unknown as Record<string, any>;
  expect(def.outlineWidth).toBe(1);
  expect(def.dividerWidth).toBe(1);
  expect(def.unselected.container).toBeNull();
  expect(def.unselected.disabled.container).toBeNull();
  expect(def.unselected.disabled.contentOpacity).toBe(0.38);
  expect(def.selected.disabled.contentOpacity).toBe(0.38);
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
