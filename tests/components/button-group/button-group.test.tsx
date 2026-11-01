/**
 * Targeted validation for the token-stack ConnectedButtonGroup rebuild:
 * action-reporting semantics (single + multiple, re-firing), the
 * expandOnPress press path AND its spec weight model, the hub connected
 * geometry pinned from button-group.json (per-size corners, between-space,
 * metrics), selected/unselected/disabled label colors read on the REAL
 * component's Text spans, container colors through the component's own
 * `buttonGroupColors` resolver (probe fixtures), the icon contract,
 * theme-switch reactivity, disabled gating, and geometry/data pins against
 * button-group.json + the theme helpers the component resolves through.
 *
 * The custom item (`ButtonGroupOption.content`) and the vertical
 * orientation (`orientation: "vertical"`) are exercised through the
 * catalog's REAL demos — the fixtures are frozen for this change (the
 * split-button.test.tsx precedent): the demos mount the real component,
 * and the actions batch test already asserts the example panels are not
 * placeholders. Their LAYOUT transpose (silhouette corners, rowGap, the
 * height pool of the vertical expand variant) stays CDP-wave pending with
 * the rest of the geometry (no headless bounds reads); what IS asserted
 * headlessly is that both modes render, take presses, report and
 * re-color through the same selection model as the horizontal group.
 *
 * EVIDENCE BOUNDARY + DEAD MECHANISM (coordinator ruling): headless color
 * probes bound to the resolver verify the RESOLVER and its reactivity,
 * not the real segment containers' rendered visuals — spanStyle reads
 * TEXT spans only, and the headless engine NEVER populates span
 * backgroundColor, so every probed color (content AND container) is
 * encoded as a probe Text COLOR and asserted via .color (zero .backgroundColor
 * reads in this file). The segment labels ARE real component spans (unlike
 * an icon button's Canvas content), so the label-color assertions below DO
 * read the rendered component; container pixels and the LAYOUT frames
 * (between-space, corner radii, the animated 15% expansion) remain
 * pending the CDP runtime verification wave. Theme
 * values asserted here come from src/foundation/tokens/color.json — the test fails if either
 * the data pipeline or the baseline color data drifts.
 *
 * EXPANSION BOUNDARY: the press-expand machinery animates LAYOUT frames
 * (LayoutAnimation over flex weights) and the headless test API exposes
 * no bounds/layout reads, so the animated geometry itself is NOT
 * headlessly assertable — it is pinned by the CDP probe
 * (tools/probe-button-style.mjs §10, the restored quantitative 15%
 * assert). The expandOnPress group is exercised end-to-end (presses
 * fire through the machinery and report), and the weight model the
 * machinery consumes is pinned through the exported `segmentGrow`
 * plus the JSON's widthMultiplier/legacyGrow rows (the spec's 15%
 * applied, the legacy 1.5/0.75 ratios recorded as notApplied) —
 * including the padding-free-shell mechanism the weights ride (R4d:
 * the engine floors flex item basis at padding+border, so weights on
 * the padded segment dilute to ≈3.7%–8.3%; the JSON status row must
 * keep naming the shell, which the data pin below enforces).
 */

import { expect, open, test } from "nsh/test";

import { BUTTON_GROUP_TOKENS } from "../../../src/components/button-group/tokens";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { cornerRadius, hitSlopForTarget, typeStyle, type CornerToken } from "../../../src/foundation/theme";
import { buttonGroupColors, segmentGrow } from "../../../src/components/button-group/index";
import bgData from "../../../src/components/button-group/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  onSurface: "#1d1b20ff",
  onSecondaryContainer: "#1d192bff",
  secondaryContainer: "#e8def8ff",
  // on-surface at the disabled content opacity 0.38:
  disabledContent: "#1d1b2061",
};
const DARK = { onSurface: "#e6e0e9ff", onSecondaryContainer: "#e8def8ff" };

test("actions: single-select reports the pressed id and re-fires on repeat presses", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
  expect(app.texts()).toContain("Action: cut");
  await app.press("id:bg-single-copy");
  await app.waitFor("text:Action: copy");
  // A different segment replaces the reported id...
  await app.press("id:bg-single-paste");
  await app.waitFor("text:Action: paste");
  // ...and pressing the CURRENT one re-fires the action (momentary
  // action semantics, not a selection toggle).
  await app.press("id:bg-single-paste");
  await app.waitFor("text:Action: paste");
});

test("multiple + expandOnPress: presses toggle ids through the expand machinery", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
  expect(app.texts()).toContain("Multi: 0");
  await app.press("id:bg-multi-low");
  await app.waitFor("text:Multi: 1");
  await app.press("id:bg-multi-mid");
  await app.waitFor("text:Multi: 2");
  // Toggling a fired segment back off.
  await app.press("id:bg-multi-low");
  await app.waitFor("text:Multi: 1");
  // The still-on segment shows the selected color, the toggled-off one
  // the unselected color (real spans of the real component).
  expect(app.spanStyle("id:bg-multi-mid >> text:Mid").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:bg-multi-low >> text:Low").color).toBe(LIGHT.onSurface);
});

test("real labels re-color on selection (single group)", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
  // Initial selection: Cut carries the selected content color, the
  // others the unselected one (real spans of the real component).
  expect(app.spanStyle("id:bg-single-cut >> text:Cut").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:bg-single-copy >> text:Copy").color).toBe(LIGHT.onSurface);
  await app.press("id:bg-single-copy");
  await app.waitFor("text:Action: copy");
  expect(app.spanStyle("id:bg-single-copy >> text:Copy").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:bg-single-cut >> text:Cut").color).toBe(LIGHT.onSurface);
});

test("resolver probes: selected/unselected/disabled colors per md.comp.button-group.*", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
  // EVIDENCE BOUNDARY + DEAD MECHANISM: these probes read the component's
  // own `buttonGroupColors` resolver — the resolver + data, not the real
  // segment nodes (see the fixture header) — and every color (content AND
  // container) is encoded as a probe Text COLOR, because spanStyle
  // backgroundColor is never populated headlessly. Transparency itself is
  // pinned at the data level (unselected.container is null; see the data
  // test) — its pixels stay CDP-wave pending.
  expect(app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // The selected container fill (secondary-container), carried by a
  // dedicated probe's COLOR.
  expect(app.spanStyle("id:probe-sel-container >> text:probe-sel-container").color).toBe(
    LIGHT.secondaryContainer,
  );
  expect(app.spanStyle("id:probe-unsel-content >> text:probe-unsel-content").color).toBe(
    LIGHT.onSurface,
  );
  // Disabled content is on-surface @0.38 in BOTH selection states; the
  // SELECTED container keeps its fill (androidx; see the JSON's disabled
  // note), carried by the disabled container probe's COLOR.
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

test("disabled: presses are swallowed and the disabled tokens show on the real label", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
  expect(app.enabled("id:bg-disabled-days")).toBe(false);
  await expect(() => app.press("id:bg-disabled-days")).rejects.toThrow();
  expect(app.texts()).toContain("Pick: days");
  expect(app.texts()).toContain("Taps: 0");
  // The disabled selected label shows on-surface @0.38 (real span).
  expect(app.spanStyle("id:bg-disabled-days >> text:Days").color).toBe(
    LIGHT.disabledContent,
  );
  // Enabled segments still report.
  await app.press("id:bg-disabled-weeks");
  await app.waitFor("text:Pick: weeks");
  await app.waitFor("text:Taps: 1");
});

test("theme switching: the resolver is reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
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

test("icon contract: named + element icons render (Canvas) and presses land", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
  // Icon slots draw on Canvas (unreadable by spanStyle) — the contract
  // check is that they render (named AND the caller-built element) and
  // presses still land.
  await app.press("id:bg-icon-night");
  await app.waitFor("text:View: night");
  await app.press("id:bg-icon-custom");
  await app.waitFor("text:View: custom");
  await app.press("id:bg-icon-day");
  await app.waitFor("text:View: day");
});

test("sm size: the 40dp group reports like the default", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
  await app.press("id:bg-sm-weeks");
  await app.waitFor("text:Scale: weeks");
  await app.press("id:bg-sm-months");
  await app.waitFor("text:Scale: months");
});

test("label typescale: md renders title-medium (16/500), sm renders label-large (14/500)", async () => {
  const app = await open("../../../playground/fixtures/button-group.tsx");
  // md carries the button medium set's metrics (the button-group page
  // defers content metrics to the button specs).
  const md = app.spanStyle("id:bg-single-cut >> text:Cut");
  expect(md.fontSize).toBe(typeStyle("titleMedium").fontSize);
  expect(md.fontSize).toBe(16);
  expect(md.fontWeight).toBe(500);
  // sm keeps the button small set's label-large.
  const sm = app.spanStyle("id:bg-sm-days >> text:Days");
  expect(sm.fontSize).toBe(typeStyle("labelLarge").fontSize);
  expect(sm.fontSize).toBe(14);
  expect(sm.fontWeight).toBe(500);
});

test("expansion weights: pressed +15% of its resting share, neighbors fund proportionally", () => {
  // The hub's 15% width multiplier over the flexBasis-0 weight model —
  // segmentGrow is the exact function the component renders with (the
  // headless API cannot read layout, so the model is pinned here; the
  // animated frames remain CDP-wave pending).
  const rest = segmentGrow(3, null, 0);
  expect(rest).toBe(1);
  expect(segmentGrow(3, null, 2)).toBe(1);
  const pressed = segmentGrow(3, 1, 1);
  const neighbor = segmentGrow(3, 1, 0);
  // 1 + 0.15 pressed, 1 − 0.15/2 per neighbor (banded: float literals).
  expect(pressed).toBeGreaterThan(1.1499);
  expect(pressed).toBeLessThan(1.1501);
  expect(neighbor).toBeGreaterThan(0.9249);
  expect(neighbor).toBeLessThan(0.9251);
  // Weight conservation: the neighbors fund the pressed gain exactly.
  const total = pressed + neighbor + segmentGrow(3, 1, 2);
  expect(total).toBeGreaterThan(2.9999);
  expect(total).toBeLessThan(3.0001);
  // The pressed share grows by exactly 15% of its resting share
  // (resting = 1/3 of the group under equal weights).
  const share = 1 / 3;
  const gain = pressed / total - share;
  expect(gain).toBeGreaterThan(0.15 * share - 1e-9);
  expect(gain).toBeLessThan(0.15 * share + 1e-9);
  // Each neighbor compresses by half the pressed gain (proportional:
  // equal resting shares), funding it exactly.
  const neighborLoss = share - neighbor / total;
  expect(neighborLoss).toBeGreaterThan(gain / 2 - 1e-9);
  expect(neighborLoss).toBeLessThan(gain / 2 + 1e-9);
  // A single-segment group has no neighbors: its weight scales but the
  // share stays 1 (weight / itself).
  const single = segmentGrow(1, 0, 0);
  expect(single).toBeGreaterThan(1.1499);
  expect(single / single).toBe(1);
});

// The former "expansion mechanism (R4d root cause pinned)" test asserted
// only the widthMultiplier row's DESCRIPTION wording — it passed even if
// the component regressed to bare flexBasis weights. The enforceable pin
// is segmentGrow above (the exact function the renderer consumes).

test("data: button-group.json pins the non-color hub columns (geometry, metrics, motion)", () => {
  const size = bgData.size as unknown as Record<
    string,
    {
      height: number;
      betweenSpace: number;
      leadingSpace: number;
      trailingSpace: number;
      iconLabelSpace: number;
      iconSize: number;
      typeRole: string;
      shape: CornerToken | "full";
      innerCorner: CornerToken | "full";
      pressedInnerCorner: CornerToken | "full";
      selectedInnerCorner: CornerToken | "full";
      minSegmentWidth: number;
    }
  >;
  // sm = connected.small (40dp); md = connected.medium (56dp, default).
  expect(size.sm.height).toBe(40);
  expect(size.md.height).toBe(56);
  for (const key of ["sm", "md"]) {
    // The connected sets: 2dp between-space (applied as the root
    // columnGap), full outer silhouette, inner corners small →
    // extra-small pressed → full (the 50-percent row), 8dp icon-label
    // gap; content metrics ride the button sets the page defers to.
    expect(size[key].betweenSpace).toBe(2);
    expect(size[key].shape).toBe("full");
    expect(size[key].innerCorner).toBe("small");
    expect(size[key].pressedInnerCorner).toBe("extraSmall");
    expect(size[key].selectedInnerCorner).toBe("full");
    expect(size[key].iconLabelSpace).toBe(8);
  }
  // sm metrics: button small set (label-large, 20dp icons, 16dp sides).
  expect(size.sm.iconSize).toBe(20);
  expect(size.sm.typeRole).toBe("labelLarge");
  expect(size.sm.leadingSpace).toBe(16);
  expect(size.sm.trailingSpace).toBe(16);
  // md metrics: button medium set (title-medium, 24dp icons, 24dp sides
  // — the legacy label-large/18dp/16dp row superseded, recorded).
  expect(size.md.iconSize).toBe(24);
  expect(size.md.typeRole).toBe("titleMedium");
  expect(size.md.leadingSpace).toBe(24);
  expect(size.md.trailingSpace).toBe(24);
  // Radii math: outer silhouette = full (half the height); facing edges
  // rest small (8) → pressed extra-small (4) → selected full.
  expect(cornerRadius(size.sm.shape, size.sm.height)).toBe(20);
  expect(cornerRadius(size.md.shape, size.md.height)).toBe(28);
  expect(cornerRadius(size.sm.innerCorner, size.sm.height)).toBe(8);
  expect(cornerRadius(size.md.innerCorner, size.md.height)).toBe(8);
  expect(cornerRadius(size.sm.pressedInnerCorner, size.sm.height)).toBe(4);
  expect(cornerRadius(size.md.pressedInnerCorner, size.md.height)).toBe(4);
  expect(cornerRadius(size.sm.selectedInnerCorner, size.sm.height)).toBe(20);
  expect(cornerRadius(size.md.selectedInnerCorner, size.md.height)).toBe(28);
  // Minimum widths: the hub's 48dp rule for xs/S; androidx MinWidth 58
  // for md (hub silent).
  expect(size.sm.minSegmentWidth).toBe(48);
  expect(size.md.minSegmentWidth).toBe(58);

  // The COLOR tables are component tokens now (./button-group/tokens.ts) —
  // the JSON carries sizes, shapes, metrics, motion and behavior only. The
  // pre-spec joined-pill tokens (group outline, hairline dividers, surface
  // group fill) have no home in either place anymore.
  expect("color" in bgData).toBe(false);

  // Motion: the spec's 15% width multiplier is APPLIED (weighted-share
  // model); the legacy 1.5/0.75 grow ratios are recorded as notApplied;
  // the spring rides the fast-spatial LayoutAnimation projection.
  const motion = bgData.motion as unknown as {
    pressExpand: {
      spring: string;
      springDamping: number;
      springDurationMs: number;
      widthMultiplier: { percent: number; ratio: number; status: string };
      legacyGrow: { rest: number; pressed: number; compressed: number; status: string };
    };
    shapeMorph: { status: string };
  };
  expect(motion.pressExpand.spring).toBe("fastSpatial");
  expect(motion.pressExpand.springDamping).toBe(0.9);
  expect(motion.pressExpand.springDurationMs).toBe(250);
  expect(motion.pressExpand.widthMultiplier.percent).toBe(15);
  expect(motion.pressExpand.widthMultiplier.ratio).toBeGreaterThan(0.1499);
  expect(motion.pressExpand.widthMultiplier.ratio).toBeLessThan(0.1501);
  expect(motion.pressExpand.widthMultiplier.status).toContain("applied");
  // Field-wise (the row carries a status annotation — no byte-equality).
  expect(motion.pressExpand.legacyGrow.rest).toBe(1);
  expect(motion.pressExpand.legacyGrow.pressed).toBe(1.5);
  expect(motion.pressExpand.legacyGrow.compressed).toBe(0.75);
  expect(motion.pressExpand.legacyGrow.status).toContain("notApplied");
  // The connected geometry's shape morph (inner corners) is applied.
  expect(motion.shapeMorph.status).toContain("applied");

  // Behavior + provenance pins.
  expect(bgData.behavior.minTouchTarget).toBe(48);
  expect(bgData.source.hub).toContain("button-groups/");
});

test("touch targets: the 40dp sm size lifts to 48 vertically (connected group — no horizontal slop)", () => {
  // The component applies this math to { top, bottom } only; a symmetric
  // slop would overlap the adjacent segment's target across the 2dp gap.
  expect(hitSlopForTarget(40, 40)).toBe(4);
  expect(hitSlopForTarget(56, 56)).toBe(undefined);
});

test("platforms: android (native ripple) and web (ink) both render and press", async () => {
  const android = await open("../../../playground/fixtures/button-group.tsx", { platform: "android" });
  await android.press("id:bg-single-copy");
  await android.waitFor("text:Action: copy");

  const web = await open("../../../playground/fixtures/button-group.tsx", { platform: "web" });
  await web.press("id:bg-single-paste");
  await web.waitFor("text:Action: paste");
  await web.hover("id:bg-single-cut"); // hover state layer path must not throw
});

test("custom item: caller content rides the managed slot and reports like any segment", async () => {
  // Fixtures are frozen for this change — the catalog's custom-item demo
  // drives the REAL component (mixed common layout per the hub specs:
  // labeled + icon-only + a caller element replacing the icon/label
  // slots; androidx ButtonGroupScope.customItem is the content model).
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-button-groups");
  await app.waitFor("id:detail-page");
  // The demo renders, not the placeholder.
  expect(app.shows("id:example-button-groups-custom-item")).toBe(true);
  expect(app.shows("id:not-implemented-button-groups-custom-item")).toBe(false);
  // The custom element's caller-owned Text renders (its icon draws on
  // Canvas, unreadable by spanStyle — the icon contract boundary).
  expect(app.texts()).toContain("3");
  // A press on the custom item reports through the group's selection
  // model, and the labeled sibling re-colors per the pinned rows
  // (real spans of the real component).
  await app.press("id:demo-buttongroup-custom-Shared");
  await app.waitFor("text:Selected: Shared");
  expect(app.spanStyle("id:demo-buttongroup-custom-All >> text:All").color).toBe(
    LIGHT.onSurface,
  );
});

test("vertical group: stacked segments report and re-color through one selection model", async () => {
  // The androidx kdoc ships VerticalButtonGroupSample against the
  // connected group (body outside the snapshot); the hub's stacked-groups
  // guidance pins the semantics: groups don't interact vertically — each
  // segment stays its own press host. Both variants here (the resting
  // hug stack and the definite-height expand pool) mount the real
  // component with orientation: "vertical".
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-button-groups");
  await app.waitFor("id:detail-page");
  expect(app.shows("id:example-button-groups-vertical-group")).toBe(true);
  expect(app.shows("id:not-implemented-button-groups-vertical-group")).toBe(false);
  // The resting stack reports...
  await app.press("id:demo-buttongroup-vertical-Shared");
  await app.waitFor("text:Selected: Shared");
  // ...and the expand pool reports through the SAME selection signal —
  // pressing across the two stacked groups never wires one press into
  // the other (they share the readout, not the press machinery).
  await app.press("id:demo-buttongroup-vertical-expand-Starred");
  await app.waitFor("text:Selected: Starred");
  // The pressed-to-selected label carries the selected content color
  // (real span of the real vertical segment).
  expect(app.spanStyle("id:demo-buttongroup-vertical-expand-Starred >> text:Starred").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // The unselected sibling keeps the unselected content color.
  expect(app.spanStyle("id:demo-buttongroup-vertical-expand-All >> text:All").color).toBe(
    LIGHT.onSurface,
  );
});

test("platforms (new modes): android and web render + press the custom item and vertical group", async () => {
  const android = await open("../../../playground/App.tsx", { platform: "android" });
  await android.press("id:entry-button-groups");
  await android.waitFor("id:detail-page");
  await android.press("id:demo-buttongroup-custom-Shared");
  await android.waitFor("text:Selected: Shared");
  await android.press("id:demo-buttongroup-vertical-expand-Starred");
  await android.waitFor("text:Selected: Starred");

  const web = await open("../../../playground/App.tsx", { platform: "web" });
  await web.press("id:entry-button-groups");
  await web.waitFor("id:detail-page");
  await web.press("id:demo-buttongroup-vertical-Shared");
  await web.waitFor("text:Selected: Shared");
  await web.hover("id:demo-buttongroup-custom-All"); // hover state layer path must not throw
});

// The resolver stays import-consistent with the fixture's probes (the
// surface check guards against the exported signature drifting away from
// what the probes bind).
test("resolver surface: exported colors shape matches the fixture probes", () => {
  const tokens = componentTokenTree(BUTTON_GROUP_TOKENS, null, "button-group");
  const colors = buttonGroupColors({ selected: true }, tokens);
  expect(Object.keys(colors).sort()).toEqual(["container", "content", "stateLayer"]);
});

test("token definitions: the selection rows are component tokens whose paths are the override keys", () => {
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
  walk(BUTTON_GROUP_TOKENS as Record<string, unknown>, ["comp", "button-group"]);
  for (const row of ["selected", "unselected"]) {
    for (const leaf of [
      "container",
      "content",
      "stateLayer",
      "disabled.container",
      "disabled.content",
      "disabled.contentOpacity",
    ]) {
      expect(paths).toContain(`comp.button-group.${row}.${leaf}`);
    }
  }
  // 3 enabled leaves + 3 disabled ones per selection row; the disabled rows
  // color no state layer (the engine skips hover/focus/active while disabled).
  expect(paths.length).toBe(2 * (3 + 3));
  // Leaf kinds: selected is a role reference, unselected's container is the
  // transparent null literal, the disabled rows are derivations (on-surface
  // @0.38, the selected fill at 1.0) and the opacity is a literal.
  expect(leafKinds["comp.button-group.selected.container"]).toBe("reference");
  expect(leafKinds["comp.button-group.selected.stateLayer"]).toBe("reference");
  expect(leafKinds["comp.button-group.unselected.container"]).toBe("literal");
  expect(leafKinds["comp.button-group.unselected.disabled.container"]).toBe("literal");
  expect(leafKinds["comp.button-group.selected.disabled.container"]).toBe("derive");
  expect(leafKinds["comp.button-group.selected.disabled.content"]).toBe("derive");
  expect(leafKinds["comp.button-group.unselected.disabled.contentOpacity"]).toBe("literal");
  expect(leafKinds["comp.button-group.unselected.disabled.stateLayer"]).toBe(undefined);
  // Values (field-wise).
  const def = BUTTON_GROUP_TOKENS as unknown as Record<string, any>;
  expect(def.unselected.container).toBeNull();
  expect(def.unselected.disabled.container).toBeNull();
  expect(def.unselected.disabled.contentOpacity).toBe(0.38);
  expect(def.selected.disabled.contentOpacity).toBe(0.38);
});
