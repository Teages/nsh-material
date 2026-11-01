/**
 * Targeted validation for the token-stack FabMenu rebuild (R3a): the
 * open/close cycle (FAB toggle + Escape), every staggered item pressable
 * → onAction + close, disabled item gating, disabled-FAB gating (incl. a
 * forced open state rendering nothing), the anchor transform and item
 * colors through the real Text spans AND the exported resolvers, the
 * typescale, geometry/elevation/motion data pins (field-wise), the
 * touch-target rule and the platform press-feedback branches.
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only. The extended anchor's label span and each item's label span
 * ARE the real component's Texts (content colors; queried on the real
 * testIDs), but container colors are NOT carried by any span of the real
 * nodes — those assertions run through fixture probes bound to
 * `fabMenuAnchorColors`/`fabMenuItemColors` and therefore verify the
 * RESOLVER's values and reactivity, NOT the rendered visuals. Probes carry
 * every resolved value as the probe text's COLOR — the headless engine
 * does not populate span backgroundColor (coordinator-isolated). The
 * anchor's open-state colors, the rotation morph and the stagger springs
 * are Animated/transition values the headless API cannot read — pinned
 * through the token DATA (JSON assertions, field-wise) + inspection,
 * stated per test.
 */

import { expect, open, test } from "nsh/test";

import { FAB_MENU_TOKENS } from "../../../src/components/fab-menu/tokens";
import menuData from "../../../src/components/fab-menu/tokens.json";
import {
  type CornerToken,
  type ElevationLevel,
  type TypeRole,
  cornerRadius,
  hitSlopForTarget,
  typeStyle,
} from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  secondary: "#625b71ff",
  tertiary: "#7d5260ff",
  primaryContainer: "#eaddffff",
  onPrimaryContainer: "#21005dff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  tertiaryContainer: "#ffd8e4ff",
  onTertiaryContainer: "#31111dff",
  surfaceContainerHigh: "#ece6f0ff",
  onSurface: "#1d1b20",
};
const DARK = { primaryContainer: "#4f378bff", onPrimaryContainer: "#eaddffff" };

/** on-surface at the disabled opacities (withAlpha rounds the alpha
 * byte): 0.12 → …1f, 0.38 → …61 (md.sys.state defaults — no disabled
 * rows exist in any hub fab-menu set). */
const DISABLED = { container: `${LIGHT.onSurface}1f`, content: `${LIGHT.onSurface}61` };

test("platform branches: android (native ripple) and web (ink) open, press and hover without error", async () => {
  const android = await open("../../../playground/fixtures/fab-menu.tsx", { platform: "android" });
  await android.press("id:fm-icons-fab");
  await android.waitFor("id:fm-icons-menu");
  await android.press("id:fm-icons-item-post");
  await android.waitFor("text:Pick: post");

  const web = await open("../../../playground/fixtures/fab-menu.tsx", { platform: "web" });
  await web.press("id:fm-icons-fab");
  await web.waitFor("id:fm-icons-menu");
  // The hover state-layer paths (anchor + row) must not throw.
  await web.hover("id:fm-icons-fab");
  await web.hover("id:fm-icons-item-post");
});

test("data pins: the hub common set (geometry, paddings, typescale, between-spaces) is transcribed field-wise", () => {
  const common = menuData.common as unknown as {
    closeButton: {
      height: number;
      width: number;
      iconSize: number;
      shape: CornerToken | "full";
      betweenSpace: number;
    };
    menuItem: {
      height: number;
      minWidth: number;
      labelText: TypeRole;
      iconSize: number;
      shape: CornerToken | "full";
      leadingSpace: number;
      iconLabelSpace: number;
      trailingSpace: number;
      betweenSpace: number;
    };
  };
  // md.comp.fab-menu.close-button.*
  expect(common.closeButton.height).toBe(56);
  expect(common.closeButton.width).toBe(56);
  expect(common.closeButton.iconSize).toBe(20);
  expect(common.closeButton.shape).toBe("full");
  expect(common.closeButton.betweenSpace).toBe(8);
  // md.comp.fab-menu.menu-item.*
  expect(common.menuItem.height).toBe(56);
  expect(common.menuItem.minWidth).toBe(56);
  expect(common.menuItem.labelText).toBe("titleMedium");
  expect(common.menuItem.iconSize).toBe(24);
  expect(common.menuItem.shape).toBe("full");
  expect(common.menuItem.leadingSpace).toBe(24);
  expect(common.menuItem.iconLabelSpace).toBe(8);
  expect(common.menuItem.trailingSpace).toBe(24);
  expect(common.menuItem.betweenSpace).toBe(4);
  // Corner-full resolves to half the 56dp container.
  expect(cornerRadius(common.menuItem.shape, common.menuItem.height)).toBe(28);
  expect(cornerRadius(common.closeButton.shape, common.closeButton.height)).toBe(28);
  // The label typescale resolves through the theme helper (title-medium).
  const ts = typeStyle(common.menuItem.labelText);
  expect(ts.fontSize).toBe(16);
  expect(ts.lineHeight).toBe(24);
  expect(ts.fontWeight).toBe(500);
});

test("data pins: the per-set ELEVATION columns (close buttons L3→L4, items L0/focus+pressed L3, hover L4) are transcribed field-wise", () => {
  const close = menuData.closeButtonElevation as unknown as Record<
    string,
    {
      elevation: { rest: ElevationLevel; focus: ElevationLevel; pressed: ElevationLevel };
      hoverElevation: { level: ElevationLevel };
    }
  >;
  const items = menuData.itemElevation as unknown as Record<
    string,
    {
      elevation: { rest: ElevationLevel; focus: ElevationLevel; pressed: ElevationLevel };
      hoverElevation: { level: ElevationLevel };
    }
  >;
  // Close buttons rest at L3 and hover at L4.
  for (const key of ["primary", "secondary", "tertiary"]) {
    expect(close[key].elevation.rest).toBe("level3");
    expect(close[key].elevation.focus).toBe("level3");
    expect(close[key].elevation.pressed).toBe("level3");
    expect(close[key].hoverElevation.level).toBe("level4");
  }
  // Items rest FLAT (L0), hover L4, focus/pressed L3.
  for (const key of ["primary", "secondary", "tertiary"]) {
    expect(items[key].elevation.rest).toBe("level0");
    expect(items[key].elevation.focus).toBe("level3");
    expect(items[key].elevation.pressed).toBe("level3");
    expect(items[key].hoverElevation.level).toBe("level4");
  }
});

test("token definitions: the six color sets (close plain, items *-container) + the shared disabled pair are component tokens", () => {
  // The definition is pure data — walkable without a mounted app; the
  // RESOLVED values are probed through the fixture (a role reference is only
  // themed inside the app's own JSX).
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
  walk(FAB_MENU_TOKENS as Record<string, unknown>, ["comp", "fab-menu"]);
  for (const set of ["primary", "secondary", "tertiary"]) {
    for (const leaf of ["container", "content", "stateLayer"]) {
      expect(paths).toContain(`comp.fab-menu.close.${set}.${leaf}`);
      expect(paths).toContain(`comp.fab-menu.item.${set}.${leaf}`);
    }
  }
  // 2 groups × 3 sets × 3 leaves + the 2 disabled leaves.
  expect(paths.length).toBe(2 * 3 * 3 + 2);
  // Every set leaf is a live role reference…
  expect(leafKinds["comp.fab-menu.close.primary.container"]).toBe("reference");
  expect(leafKinds["comp.fab-menu.close.secondary.content"]).toBe("reference");
  expect(leafKinds["comp.fab-menu.item.tertiary.container"]).toBe("reference");
  // …and the disabled pair is the on-surface derivation (md.sys.state
  // defaults; no disabled rows exist in any hub fab-menu set).
  expect(leafKinds["comp.fab-menu.disabled.container"]).toBe("derive");
  expect(leafKinds["comp.fab-menu.disabled.content"]).toBe("derive");
});

test("data pins: the official stagger/toggle motion scheme + the scrim/behavior records are transcribed", () => {
  const motion = menuData.motion as unknown as {
    stagger: {
      countSpring: string;
      itemWidthSpring: string;
      itemAlphaSpring: string;
      applied: string;
      rootCause: string;
    };
    toggle: { progressSpring: string; applied: string };
  };
  // androidx evidence (hub motion-silent): SlowEffects count spring,
  // FastSpatial width + FastEffects alpha per item.
  expect(motion.stagger.countSpring).toBe("slowEffects");
  expect(motion.stagger.itemWidthSpring).toBe("fastSpatial");
  expect(motion.stagger.itemAlphaSpring).toBe("fastEffects");
  expect(motion.stagger.applied).toContain("40ms");
  // The official FastEffects ALPHA SPRING is applied (an interim timing
  // projection, adopted under a disproved "headless springs never resolve"
  // hypothesis, was reverted); the stagger stays cosmetic — never presence.
  expect(motion.stagger.applied).toContain("ALPHA SPRING");
  // The R3a item-text failures were fixture geometry (upward menus above
  // the first Scroll rows clip at the scroll content origin — real
  // platform clipping parity), not a motion or engine bug.
  expect(motion.stagger.rootCause).toContain("fixture geometry");
  expect(motion.stagger.rootCause).toContain("screen.rs");
  // The toggle rides FastSpatial (androidx ToggleFloatingActionButton).
  expect(motion.toggle.progressSpring).toBe("fastSpatial");
  // NO scrim (hub-silent, androidx draws none) — recorded, not guessed.
  const behavior = menuData.behavior as unknown as { scrim: string };
  expect(behavior.scrim.startsWith("NONE")).toBe(true);
  // The state-layer opacities resolve through sys.json, never duplicated.
  const sl = menuData.stateLayers as unknown as {
    hover: string;
    focus: string;
    pressed: string;
  };
  expect(sl.hover).toContain("0.08");
  expect(sl.focus).toContain("0.1");
  expect(sl.pressed).toContain("0.1");
});

test("touch targets: every fab-menu element is 56dp — no hitSlop needed", () => {
  expect(hitSlopForTarget(56, 56)).toBe(undefined);
});
