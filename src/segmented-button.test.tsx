/**
 * Targeted validation for the token-stack SegmentedButton rebuild:
 * selection semantics (single + multiple), selected/unselected label
 * colors read on the REAL component's Text spans, container/divider/
 * disabled colors through the component's own `segmentedButtonColors`
 * resolver (probe fixtures), theme-switch reactivity, disabled gating,
 * the icon contract, presses, and geometry/data pins against
 * segmented-button.json + the theme helpers the component resolves
 * through.
 *
 * EVIDENCE BOUNDARY (coordinator ruling): headless color probes bound to
 * the resolver verify the RESOLVER and its reactivity, not the real
 * segment containers' rendered visuals — spanStyle reads TEXT spans
 * only, and carries a span's COLOR (not its backgroundColor — the
 * engine does not populate it, coordinator-isolated), so EVERY resolved
 * value is COLOR-ENCODED on the probe Text; the enabled unselected
 * container's null row is asserted in a pure-data case (no fixture —
 * the disabled/selected branches need a theme and are probed themed).
 * The segment labels ARE real component spans (unlike an icon button's
 * Canvas content), so the label-color assertions below DO read the
 * rendered component; container/divider pixels remain pending the CDP
 * runtime verification wave (docs/tokens.md). Theme values asserted
 * here come from /theme.json — the test fails if either the data
 * pipeline or theme.json drifts.
 */

import { expect, open, test } from "nsh/test";

import segData from "./tokens/segmented-button.json";
import { segmentedButtonColors } from "./segmented-button";
import { cornerRadius, hitSlopForTarget, typeStyle, type CornerToken } from "./theme";

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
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
  const app = await open("../playground/fixtures/segmented-button.tsx");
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
  const app = await open("../playground/fixtures/segmented-button.tsx");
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

test("resolver probes: selected/unselected/disabled colors per segmented-button.json", async () => {
  const app = await open("../playground/fixtures/segmented-button.tsx");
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
  // The enabled divider rides md-outline.
  expect(app.spanStyle("id:probe-divider >> text:probe-divider").color).toBe(LIGHT.outline);
  // Disabled content is on-surface @0.38 in BOTH selection states, and
  // the SELECTED container keeps its fill (androidx; see the JSON's
  // disabled note).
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

test("segmented button resolver: the unselected container resolves null (pure data)", () => {
  // No app/theme: the null container row short-circuits before role();
  // every other branch (disabled, selected) pulls theme colors via
  // role()/withAlpha() — token() is undefined unthemed — and is out of
  // scope for a pure data test (those rows are probed themed in the app
  // tests above/below, incl. the opaque fills via the -container probes).
  expect(segmentedButtonColors({}).container).toBeNull();
  // The disabled UNSELECTED container is also null per the JSON, but its
  // branch resolves content through withAlpha and cannot run unthemed —
  // not asserted here (see the icon-button.test.tsx precedent).
});

test("disabled: presses are swallowed and the disabled tokens show on the real label", async () => {
  const app = await open("../playground/fixtures/segmented-button.tsx");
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
  const app = await open("../playground/fixtures/segmented-button.tsx");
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
  const app = await open("../playground/fixtures/segmented-button.tsx");
  // Icon slots with names draw on Canvas (unreadable by spanStyle) —
  // the contract check is that they render and presses still land.
  await app.press("id:seg-icon-night");
  await app.waitFor("text:View: night");
  await app.press("id:seg-icon-day");
  await app.waitFor("text:View: day");
});

test("presses: every group reports through onChange and the sm size selects too", async () => {
  const app = await open("../playground/fixtures/segmented-button.tsx");
  await app.press("id:seg-sm-weeks");
  await app.waitFor("text:Scale: weeks");
  await app.press("id:seg-sm-months");
  await app.waitFor("text:Scale: months");
});

test("label typescale: segments render label-large (14/500) on the real spans", async () => {
  const app = await open("../playground/fixtures/segmented-button.tsx");
  const label = app.spanStyle("id:seg-single-days >> text:Days");
  expect(label.fontSize).toBe(typeStyle("labelLarge").fontSize);
  expect(label.fontSize).toBe(14);
  expect(label.fontWeight).toBe(500);
});

test("data: segmented-button.json pins the hub tokens (sizes, shape, outline, colors, disabled rows)", () => {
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
  // Outline + divider: md-outline at 1dp (divider is the androidx
  // per-segment-border derivation; see the JSON).
  const color = segData.color as unknown as {
    outline: { color: string; width: number };
    divider: { color: string; width: number };
    selected: { container: string | null; content: string; stateLayer: string };
    unselected: { container: string | null; content: string; stateLayer: string };
    disabled: {
      container: null;
      selectedContainer: { color: string; opacity: number };
      content: { color: string; opacity: number };
      divider: { color: string; opacity: number };
    };
  };
  expect(color.outline.color).toBe("outline");
  expect(color.outline.width).toBe(1);
  expect(color.divider.color).toBe("outline");
  expect(color.divider.width).toBe(1);
  // Selected: secondary-container fill, on-secondary-container content,
  // and the state layer rides the content color.
  expect(color.selected.container).toBe("secondaryContainer");
  expect(color.selected.content).toBe("onSecondaryContainer");
  expect(color.selected.stateLayer).toBe(color.selected.content);
  // Unselected: transparent container, on-surface content + state layer.
  expect(color.unselected.container).toBeNull();
  expect(color.unselected.content).toBe("onSurface");
  expect(color.unselected.stateLayer).toBe(color.unselected.content);
  // Disabled rows (hub + the recorded androidx container behavior).
  // FIELD-WISE — the annotated JSON rows also carry sourceNote strings,
  // so byte-equality would fail on documentation, not data.
  expect(color.disabled.container).toBeNull();
  expect(color.disabled.selectedContainer.color).toBe("secondaryContainer");
  expect(color.disabled.selectedContainer.opacity).toBe(1);
  expect(color.disabled.content.color).toBe("onSurface");
  expect(color.disabled.content.opacity).toBe(0.38);
  expect(color.disabled.divider.color).toBe("onSurface");
  expect(color.disabled.divider.opacity).toBe(0.12);
  // Behavior + provenance pins.
  expect(segData.behavior.minSegmentWidth).toBe(58);
  expect(segData.behavior.minTouchTarget).toBe(48);
  expect(segData.source.hub).toContain("segmented-buttons/specs.md");
});

test("touch targets: the 40dp sm size lifts to 48 vertically (connected group — no horizontal slop)", () => {
  // The component applies this math to { top, bottom } only; a symmetric
  // slop would overlap the adjacent segment's target.
  expect(hitSlopForTarget(40, 40)).toBe(4);
  expect(hitSlopForTarget(56, 56)).toBe(undefined);
});

test("platforms: android (native ripple) and web (ink) both render and press", async () => {
  const android = await open("../playground/fixtures/segmented-button.tsx", { platform: "android" });
  await android.press("id:seg-single-weeks");
  await android.waitFor("text:Plan: weeks");

  const web = await open("../playground/fixtures/segmented-button.tsx", { platform: "web" });
  await web.press("id:seg-single-months");
  await web.waitFor("text:Plan: months");
  await web.hover("id:seg-single-days"); // hover state layer path must not throw
});
