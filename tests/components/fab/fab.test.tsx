/**
 * Targeted validation for the token-stack FAB rebuild (beyond the legacy
 * classes): the hub's md.comp.fab.* / md.comp.extended-fab.* rows published as
 * component tokens in ./tokens.ts (the token paths ARE the override
 * addresses — `componentTokenTree` pins them), colorway CONTENT colors read
 * through the real label spans and the colorway CONTAINER/state-layer/
 * disabled/icon rows through fixture probes bound to the same tree, per-size
 * geometry/elevation/typography pinned against the token rows, the extended
 * form (label text + typescale, with and without an icon), disabled
 * gating/colors, the icon-name contract and presses, the controlled
 * expand/collapse, the AnimatedFab's morph geometry, the fab-menu
 * compatibility mirror (./tokens.json, kept until that family migrates) and
 * the override fixture (a column override reaching the REAL label span, plus
 * the geometry/state/elevation/focus-indicator rows). Theme values asserted
 * here come from src/foundation/tokens/color.json — the test fails if either
 * the data pipeline or the baseline color data drifts.
 *
 * EVIDENCE BOUNDARY: container colors are not carried by any span of the
 * real nodes (icon-only FABs draw no text; an extended FAB's span carries
 * the CONTENT color), so those assertions run through fixture probes bound
 * to the component's own token tree — verifying the token definitions'
 * resolved values, not the rendered nodes.
 */

import { expect, open, test } from "nsh/test";

import { ANIMATED_FAB_SHAPES, animatedFabPoints } from "../../../src/components/fab/index";
import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  FAB_COLOR_SET,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
  fabColorSources,
  fabFocusIndicator,
} from "../../../src/components/fab/tokens";
import { LOADING_INDICATOR_SHAPES } from "../../../src/components/loading-indicator";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { tokenPath } from "../../../src/foundation/material-theme";
import {VERTEX_COUNT} from "../../../src/foundation/shape";
import {
  cornerRadius,
  elevationStyle,
  hitSlopForTarget,
  shadowWithColor,
  type CornerToken,
  typeStyle,
} from "../../../src/foundation/theme";
import fabData from "../../../src/components/fab/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  onPrimaryContainer: "#21005dff",
  onSecondaryContainer: "#1d192bff",
  onTertiaryContainer: "#31111dff",
  primaryContainer: "#eaddffff",
  secondaryContainer: "#e8def8ff",
  tertiaryContainer: "#ffd8e4ff",
  surfaceContainerHigh: "#ece6f0ff",
  primary: "#6750a4ff",
  onSurface: "#1d1b20",
};

/** on-surface at the md.sys.state disabled opacities (withAlpha rounds the
 * alpha byte): 0.12 → …1f, 0.38 → …61. */
const DISABLED = { container: `${LIGHT.onSurface}1f`, content: `${LIGHT.onSurface}61` };

const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

/** Every leaf path of a definition object, prefixed with its namespace. */
function leafPaths(defaults: Record<string, unknown>, namespace: string[]): string[] {
  const paths: string[] = [];
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        paths.push(prefix.concat(key).join("."));
      }
    }
  };
  walk(defaults, namespace);
  return paths;
}

test("colorways: extended label colors follow the colorway content tokens", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  // label-text.color = icon.color = state-layer color in every FAB set,
  // so the span pins the whole color row per colorway.
  const cases: Array<[id: string, label: string, color: string]> = [
    ["primary", "Create", LIGHT.onPrimaryContainer],
    ["secondary", "Share", LIGHT.onSecondaryContainer],
    ["tertiary", "Edit", LIGHT.onTertiaryContainer],
    ["surface", "Compose", LIGHT.primary],
  ];
  for (const [id, label, color] of cases) {
    expect(app.spanStyle(`id:f-${id} >> text:${label}`).color).toBe(color);
  }
});

test("sizes: the token tree pins the hub height/width/icon/shape rows per form", () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, null, FAB_SPEC_TOKEN_NAME);
  // small (the hub's deprecated 40dp set) / regular = the hub's 56dp FAB /
  // large — md.comp.fab.{small,container,large}.*
  expect(fab.small.container.height()).toBe(40);
  expect(fab.small.container.width()).toBe(40);
  expect(fab.small.icon.size()).toBe(24);
  expect(fab.container.height()).toBe(56);
  expect(fab.container.width()).toBe(56);
  expect(fab.icon.size()).toBe(24);
  expect(fab.large.container.height()).toBe(96);
  expect(fab.large.container.width()).toBe(96);
  expect(fab.large.icon.size()).toBe(36);
  // corner radii resolve through the shape scale: 12 / 16 / 28
  expect(cornerRadius(fab.small.container.shape(), fab.small.container.height())).toBe(12);
  expect(cornerRadius(fab.container.shape(), fab.container.height())).toBe(16);
  expect(cornerRadius(fab.large.container.shape(), fab.large.container.height())).toBe(28);
  // the labeled forms: md.comp.extended-fab.small (56dp) and .large (96dp)
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, null, EXTENDED_FAB_TOKEN_NAME);
  expect(ext.small.container.height()).toBe(56);
  expect(ext.small.icon.size()).toBe(24);
  expect(ext.large.container.height()).toBe(96);
  expect(ext.large.icon.size()).toBe(36);
  expect(cornerRadius(ext.small.container.shape(), ext.small.container.height())).toBe(16);
  expect(cornerRadius(ext.large.container.shape(), ext.large.container.height())).toBe(28);
  // the per-size spaces (16/8/16 small, 28/16/28 large)
  expect(ext.small.leadingSpace()).toBe(16);
  expect(ext.small.iconLabelSpace()).toBe(8);
  expect(ext.small.trailingSpace()).toBe(16);
  expect(ext.large.leadingSpace()).toBe(28);
  expect(ext.large.iconLabelSpace()).toBe(16);
  expect(ext.large.trailingSpace()).toBe(28);
  // The hub's label TYPOGRAPHY rows, resolved to the real typescale columns.
  expect(ext.small.labelText.size()).toBe(typeStyle("titleMedium").fontSize);
  expect(ext.small.labelText.weight()).toBe(500);
  expect(ext.large.labelText.size()).toBe(typeStyle("headlineSmall").fontSize);
  expect(ext.large.labelText.weight()).toBe(400);
});

test("extended form: label shows, at the hub typescale (title-medium; headline-small on large)", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  expect(app.texts()).toContain("Create");
  expect(app.texts()).toContain("Get started");
  // md.comp.extended-fab.small.label-text = title-medium (16/24, w500)
  const label = app.spanStyle("id:f-size-extended >> text:Create");
  expect(label.fontSize).toBe(typeStyle("titleMedium").fontSize);
  expect(label.fontSize).toBe(16);
  expect(label.fontWeight).toBe(500);
  // md.comp.extended-fab.large.label-text = headline-small (24/32, w400)
  const largeLabel = app.spanStyle("id:f-size-large-labeled >> text:Get started");
  expect(largeLabel.fontSize).toBe(24);
  expect(largeLabel.fontWeight).toBe(400);
});

test("icon contract: a named icon renders and the FAB stays pressable", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  await app.press("id:f-icon-name");
  expect(app.texts()).toContain("1");
});

test("text-only extended form: no icon, the label carries the form alone", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  expect(app.texts()).toContain("Save draft");
  // label-text.color = the colorway content token, identical to the
  // icon-labeled form (md.comp.extended-fab.small.label-text.color).
  expect(app.spanStyle("id:f-text-only >> text:Save draft").color).toBe(LIGHT.onPrimaryContainer);
  await app.press("id:f-text-only");
  // Its own counter went 0 → 1 — the only counter this test pressed.
  expect(app.texts().filter((t) => t === "1").length).toBe(1);
});

test("expand/collapse: the controlled expanded prop swaps icon-only ↔ labeled", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  // Expanded: the label is on screen and the state text agrees.
  expect(app.texts()).toContain("Send");
  expect(app.texts()).toContain("expanded");
  await app.press("id:f-expand-collapse");
  await app.waitFor("text:collapsed");
  // Collapsed: the label unmounts (androidx drops it once fully
  // collapsed); the FAB itself stays pressable.
  expect(app.texts()).not.toContain("Send");
  await app.press("id:f-expand-collapse");
  await app.waitFor("text:expanded");
  expect(app.texts()).toContain("Send");
});

test("animated fab: the morph endpoints are the unit circle and the official Cookie9Sided", () => {
  // The circle endpoint is the trivial r(θ) = 1 table on the shared grid.
  expect(ANIMATED_FAB_SHAPES.circle.length).toBe(VERTEX_COUNT);
  for (const r of ANIMATED_FAB_SHAPES.circle) expect(r).toBe(1);
  // The cookie endpoint IS the official sequence's Cookie9Sided (index 1
  // of the loading-indicator cycle — ../loading-indicator/tokens.json
  // officialSequence; construction src/foundation/tokens/material-shapes.json, verbatim
  // androidx MaterialShapes.kt).
  expect(ANIMATED_FAB_SHAPES.cookie).toEqual(LOADING_INDICATOR_SHAPES[1]);
  // Both endpoints sit on the shared 72-vertex grid, so the per-vertex
  // radius lerp bends edges and can never self-intersect.
  expect(ANIMATED_FAB_SHAPES.cookie.length).toBe(VERTEX_COUNT);
});

test("animated fab: presses land through the canvas-drawn container", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  await app.press("id:f-animated");
  await app.press("id:f-animated");
  // Two presses landed (each toggles the silhouette: circle → cookie →
  // circle — the rendered shape itself is canvas pixels, verified by the
  // geometry pins above, not by headless reads).
  expect(app.texts()).toContain("2");
});

test("animated fab: the draw points fill the canvas, centered — not corner-clustered", () => {
  // The draw-origin regression pin: the canvas points of BOTH endpoints
  // must be canvas-space coordinates. Points left in shape space
  // (centered on the origin: negative AND positive) draw the silhouette
  // in the top-left corner, clipped — exactly the bug this test exists
  // to catch (the earlier radius-table pins could not).
  const CANVAS = 56; // SIZES.medium — the component's footprint
  for (const shape of ["circle", "cookie"] as const) {
    const pts = animatedFabPoints(shape, CANVAS);
    expect(pts.length).toBe(VERTEX_COUNT);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    for (const [x, y] of pts) {
      // Fully inside the canvas (the half-point inset keeps the
      // anti-aliased edge in).
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(CANVAS);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(CANVAS);
    }
    // Centered: the silhouette straddles the canvas middle on BOTH
    // axes — a corner draw (the regression) has min ≈ max on some axis.
    expect(Math.min(...xs)).toBeLessThan(CANVAS / 2);
    expect(Math.max(...xs)).toBeGreaterThan(CANVAS / 2);
    expect(Math.min(...ys)).toBeLessThan(CANVAS / 2);
    expect(Math.max(...ys)).toBeGreaterThan(CANVAS / 2);
  }
  // The circle reaches the canvas edge on every extreme (radius table 1
  // scaled with the half-point inset: ≈0.5) and its midpoints are the
  // canvas center exactly.
  const circle = animatedFabPoints("circle", CANVAS);
  const cxs = circle.map((p) => p[0]);
  const cys = circle.map((p) => p[1]);
  expect(Math.abs(Math.min(...cxs) - 0.5) < 0.05).toBe(true);
  expect(Math.abs(Math.max(...cxs) - (CANVAS - 0.5)) < 0.05).toBe(true);
  expect(Math.abs(Math.min(...cys) - 0.5) < 0.05).toBe(true);
  expect(Math.abs(Math.max(...cys) - (CANVAS - 0.5)) < 0.05).toBe(true);
  // The cookie's own symmetry (construction-true, not an assumption):
  // after its −90° construction rotation the 9-tooth star mirrors about
  // the HORIZONTAL axis only (teeth at 20°/60°/…/340°, a valley on the
  // +x ray — so the x extremes are deliberately asymmetric), and any
  // translate offset would break the mirror. Grid index i sits at i·5°,
  // so the mirror of i is (VERTEX_COUNT − i) % VERTEX_COUNT: same x,
  // negated y. Tolerance 0.05pt: the tangent-arc corners are
  // discretized per corner, so mirrored arc polylines differ by the
  // chord sagitta (~0.02pt) — two orders below the 0.5pt inset a real
  // offset would shift it by.
  const cookie = animatedFabPoints("cookie", CANVAS);
  for (let i = 0; i < VERTEX_COUNT; i++) {
    const m = cookie[(VERTEX_COUNT - i) % VERTEX_COUNT];
    expect(Math.abs(m[0] - cookie[i][0]) < 0.05).toBe(true);
    // Canvas space: the mirror maps y → CANVAS − y (measured dy is
    // exact); 0.05pt tolerates the per-corner arc discretization —
    // two orders below the 0.5pt inset a real offset would shift by.
    expect(Math.abs(m[1] - (CANVAS - cookie[i][1])) < 0.05).toBe(true);
  }
  const kys = cookie.map((p) => p[1]);
  expect(Math.abs((Math.min(...kys) + Math.max(...kys)) / 2 - CANVAS / 2) < 0.5).toBe(true);
});

test("presses: each size reports through onPress", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  await app.press("id:f-size-small");
  await app.press("id:f-size-medium");
  await app.press("id:f-size-large");
  await app.press("id:f-size-extended");
  // each Counter increments only its own count — four "1"s means every
  // size's press landed on its own FAB
  expect(app.texts().filter((t) => t === "1").length).toBe(4);
});

test("disabled: presses are rejected and the label shows the disabled token", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  await expect(() => app.press("id:f-disabled")).rejects.toThrow();
  expect(app.enabled("id:f-disabled")).toBe(false);
  // on-surface (#1d1b20) at 0.38 alpha → #1d1b2061 (md.sys.state defaults;
  // the hub FAB sets define no disabled rows)
  expect(app.spanStyle("id:f-disabled >> text:Create").color).toBe(`${LIGHT.onSurface}61`);
});

test("touch targets: the 40dp small FAB lifts to the 48dp minimum via hitSlop", () => {
  expect(hitSlopForTarget(40, 40)).toBe(4);
  expect(hitSlopForTarget(56, 56)).toBe(undefined);
  expect(hitSlopForTarget(96, 96)).toBe(undefined);
});

test("elevation rows: every applied color set rests at L3, hovers at L4 and stays L3 in focus/pressed", () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, null, FAB_SPEC_TOKEN_NAME);
  for (const variant of ["primary", "secondary", "tertiary", "surface"] as const) {
    const set = fab[FAB_COLOR_SET[variant]];
    // md.comp.fab.<set>.container.elevation = md.sys.elevation.level3 (the dp
    // is the elevation's shadow depth, 6 — the sys row's own value).
    expect(set.container.elevation().dp).toBe(6);
    expect(set.container.elevation().boxShadow).toBe(elevationStyle("level3").boxShadow);
    // <hovered>.container.elevation = level4; focused/pressed stay level3.
    expect(set.hovered.container.elevation().dp).toBe(8);
    expect(set.hovered.container.elevation().boxShadow).toBe(elevationStyle("level4").boxShadow);
    expect(set.focused.container.elevation().boxShadow).toBe(elevationStyle("level3").boxShadow);
    expect(set.pressed.container.elevation().boxShadow).toBe(elevationStyle("level3").boxShadow);
  }
});

test("state rows: per-state opacities are the sys rows; every state-layer/icon color is the content role", () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, null, FAB_SPEC_TOKEN_NAME);
  for (const variant of ["primary", "secondary", "tertiary", "surface"] as const) {
    const set = fab[FAB_COLOR_SET[variant]];
    // md.sys.state.<hover|focus|pressed>.state-layer-opacity
    expect(set.hovered.stateLayer.opacity()).toBe(0.08);
    expect(set.focused.stateLayer.opacity()).toBe(0.1);
    expect(set.pressed.stateLayer.opacity()).toBe(0.1);
    // "the state layer color is the same as the icon color" (hub States), and
    // each per-state icon row is its own addressable leaf.
    for (const state of ["hovered", "focused", "pressed"] as const) {
      expect(set[state].stateLayer.color()).toBe(set.icon.color());
      expect(set[state].icon.color()).toBe(set.icon.color());
    }
  }
});

test("extended-fab color sets: the labeled form owns the SEPARATE 20-row tree", () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, null, FAB_SPEC_TOKEN_NAME);
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, null, EXTENDED_FAB_TOKEN_NAME);
  for (const set of ["primaryContainer", "secondaryContainer", "tertiaryContainer"] as const) {
    const row = ext[set];
    // the container role vs the on-* content role (the extended sets publish
    // both; the label and every state layer ride the content role).
    expect(row.container.color()).not.toBe(row.icon.color());
    expect(row.labelText.color()).toBe(row.icon.color());
    for (const state of ["hovered", "focused", "pressed"] as const) {
      expect(row[state].labelText.color()).toBe(row.labelText.color());
      expect(row[state].icon.color()).toBe(row.icon.color());
      expect(row[state].stateLayer.color()).toBe(row.labelText.color());
      expect(row[state].stateLayer.opacity()).toBe(
        fab[FAB_COLOR_SET.primary][state].stateLayer.opacity(),
      );
    }
  }
  // 3 container rows + labelText + icon + 3 states × (elevation + layer
  // color/opacity + label + icon) = 20 leaves per set.
  const leaves = leafPaths(EXTENDED_FAB_TOKENS as unknown as Record<string, unknown>, [
    "comp",
    "extendedFab",
  ]);
  for (const set of ["primaryContainer", "secondaryContainer", "tertiaryContainer"]) {
    expect(leaves.filter((path) => path.startsWith(`comp.extendedFab.${set}.`)).length).toBe(20);
  }
  // The hub publishes NO md.comp.extended-fab.surface set (the labeled surface
  // form keeps the comp.fab.surface colors — the JSON records the delta).
  expect(leaves.some((path) => path.startsWith("comp.extendedFab.surface."))).toBe(false);
});

test("variant mapping: the API names mean the hub *-container sets, not the plain color sets", () => {
  expect(FAB_COLOR_SET).toEqual({
    primary: "primaryContainer",
    secondary: "secondaryContainer",
    tertiary: "tertiaryContainer",
    surface: "surface",
  });
  // No comp.fab.primary/secondary/tertiary plain set is exposed.
  const leaves = leafPaths(FAB_SPEC_TOKENS as unknown as Record<string, unknown>, ["comp", "fab"]);
  for (const fake of ["primary", "secondary", "tertiary"]) {
    expect(leaves.some((path) => path.startsWith(`comp.fab.${fake}.`))).toBe(false);
  }
});

test("shadow-color: every applied set publishes the scrim substitute, re-tinted through shadowWithColor", () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, null, FAB_SPEC_TOKEN_NAME);
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, null, EXTENDED_FAB_TOKEN_NAME);
  for (const variant of ["primary", "secondary", "tertiary", "surface"] as const) {
    // Hub container.shadow-color = md.sys.color.shadow; scrim is the recorded
    // role substitute (the value the sys elevation strings bake in).
    expect(fab[FAB_COLOR_SET[variant]].container.shadowColor()).toBe("#000000");
  }
  for (const set of ["primaryContainer", "secondaryContainer", "tertiaryContainer"] as const) {
    expect(ext[set].container.shadowColor()).toBe("#000000");
  }
  // The renderer's channel: the baked shadow re-tinted with the row's color.
  const shadow = fab.primaryContainer.container.elevation().boxShadow;
  expect(shadowWithColor(shadow, "#000000")).toContain("rgba(0, 0, 0");
  expect(shadowWithColor(shadow, "#ff0000")).toContain("rgba(255, 0, 0");
});

test("fabColorSources: icon-only reads comp.fab.<set>; labeled reads comp.extendedFab.<set>; surface+label keeps comp.fab.surface", () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, null, FAB_SPEC_TOKEN_NAME);
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, null, EXTENDED_FAB_TOKEN_NAME);
  const iconOnly = fabColorSources(fab, ext, "primary", false);
  expect(iconOnly.container.color()).toBe("#eaddff");
  expect(iconOnly.icon.color()).toBe("#21005d");
  const labeled = fabColorSources(fab, ext, "primary", true);
  expect(labeled.container.color()).toBe("#eaddff");
  expect(labeled.icon.color()).toBe("#21005d");
  expect(labeled.label.color()).toBe("#21005d");
  expect(labeled.hovered.label.color()).toBe("#21005d");
  expect(labeled.hovered.icon.color()).toBe("#21005d");
  // No extended-fab surface set: the labeled surface form keeps the fab
  // surface colors and its icon.color doubles as the label color.
  const surfaceLabel = fabColorSources(fab, ext, "surface", true);
  expect(surfaceLabel.container.color()).toBe("#ece6f0");
  expect(surfaceLabel.icon.color()).toBe("#6750a4");
  expect(surfaceLabel.label.color()).toBe("#6750a4");
});

test("token definitions: the hub row paths ARE the override addresses", () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, null, FAB_SPEC_TOKEN_NAME);
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, null, EXTENDED_FAB_TOKEN_NAME);
  // size sets: comp.fab.{container,icon,small,large}
  expect(tokenPath(fab.container.height)).toBe("comp.fab.container.height");
  expect(tokenPath(fab.container.width)).toBe("comp.fab.container.width");
  expect(tokenPath(fab.container.shape)).toBe("comp.fab.container.shape");
  expect(tokenPath(fab.icon.size)).toBe("comp.fab.icon.size");
  expect(tokenPath(fab.small.container.height)).toBe("comp.fab.small.container.height");
  expect(tokenPath(fab.small.container.shape)).toBe("comp.fab.small.container.shape");
  expect(tokenPath(fab.large.icon.size)).toBe("comp.fab.large.icon.size");
  // color sets: comp.fab.<set>.{container,icon,states}
  expect(tokenPath(fab.primaryContainer.container.color)).toBe(
    "comp.fab.primaryContainer.container.color",
  );
  expect(tokenPath(fab.primaryContainer.container.shadowColor)).toBe(
    "comp.fab.primaryContainer.container.shadowColor",
  );
  expect(tokenPath(fab.primaryContainer.container.elevation)).toBe(
    "comp.fab.primaryContainer.container.elevation",
  );
  expect(tokenPath(fab.primaryContainer.icon.color)).toBe(
    "comp.fab.primaryContainer.icon.color",
  );
  expect(tokenPath(fab.primaryContainer.hovered.icon.color)).toBe(
    "comp.fab.primaryContainer.hovered.icon.color",
  );
  expect(tokenPath(fab.primaryContainer.hovered.container.elevation)).toBe(
    "comp.fab.primaryContainer.hovered.container.elevation",
  );
  expect(tokenPath(fab.primaryContainer.hovered.stateLayer.color)).toBe(
    "comp.fab.primaryContainer.hovered.stateLayer.color",
  );
  expect(tokenPath(fab.primaryContainer.hovered.stateLayer.opacity)).toBe(
    "comp.fab.primaryContainer.hovered.stateLayer.opacity",
  );
  expect(tokenPath(fab.surface.focused.stateLayer.opacity)).toBe(
    "comp.fab.surface.focused.stateLayer.opacity",
  );
  expect(tokenPath(fab.surface.pressed.stateLayer.opacity)).toBe(
    "comp.fab.surface.pressed.stateLayer.opacity",
  );
  // the baseline surface focus-indicator rows
  expect(tokenPath(fab.surface.focus.indicator.color)).toBe(
    "comp.fab.surface.focus.indicator.color",
  );
  expect(tokenPath(fab.surface.focus.indicator.thickness)).toBe(
    "comp.fab.surface.focus.indicator.thickness",
  );
  expect(tokenPath(fab.surface.focus.indicator.outline.offset)).toBe(
    "comp.fab.surface.focus.indicator.outline.offset",
  );
  // the extended-fab size sets: comp.extendedFab.{small,large}
  expect(tokenPath(ext.small.container.height)).toBe("comp.extendedFab.small.container.height");
  expect(tokenPath(ext.small.container.shape)).toBe("comp.extendedFab.small.container.shape");
  expect(tokenPath(ext.small.icon.size)).toBe("comp.extendedFab.small.icon.size");
  expect(tokenPath(ext.small.leadingSpace)).toBe("comp.extendedFab.small.leadingSpace");
  expect(tokenPath(ext.small.iconLabelSpace)).toBe("comp.extendedFab.small.iconLabelSpace");
  expect(tokenPath(ext.small.trailingSpace)).toBe("comp.extendedFab.small.trailingSpace");
  expect(tokenPath(ext.small.labelText.font)).toBe("comp.extendedFab.small.labelText.font");
  expect(tokenPath(ext.small.labelText.size)).toBe("comp.extendedFab.small.labelText.size");
  expect(tokenPath(ext.small.labelText.lineHeight)).toBe(
    "comp.extendedFab.small.labelText.lineHeight",
  );
  expect(tokenPath(ext.small.labelText.tracking)).toBe(
    "comp.extendedFab.small.labelText.tracking",
  );
  expect(tokenPath(ext.small.labelText.weight)).toBe("comp.extendedFab.small.labelText.weight");
  expect(tokenPath(ext.small.labelText.type)).toBe("comp.extendedFab.small.labelText.type");
  expect(tokenPath(ext.large.labelText.type)).toBe("comp.extendedFab.large.labelText.type");
  // the extended-fab COLOR sets: comp.extendedFab.<…-container>.*
  expect(tokenPath(ext.primaryContainer.container.color)).toBe(
    "comp.extendedFab.primaryContainer.container.color",
  );
  expect(tokenPath(ext.primaryContainer.container.shadowColor)).toBe(
    "comp.extendedFab.primaryContainer.container.shadowColor",
  );
  expect(tokenPath(ext.primaryContainer.labelText.color)).toBe(
    "comp.extendedFab.primaryContainer.labelText.color",
  );
  expect(tokenPath(ext.primaryContainer.hovered.labelText.color)).toBe(
    "comp.extendedFab.primaryContainer.hovered.labelText.color",
  );
});

test("token definition kinds: enabled rows are references, the disabled pair and the type aggregate are derivations", () => {
  const kinds = (defaults: Record<string, unknown>, namespace: string[]) => {
    const out: Record<string, string> = {};
    const walk = (group: Record<string, unknown>, prefix: string[]) => {
      for (const key of Object.keys(group)) {
        const value = group[key];
        if (value !== null && typeof value === "object" && !("derive" in value)) {
          walk(value as Record<string, unknown>, [...prefix, key]);
        } else {
          out[prefix.concat(key).join(".")] =
            typeof value === "function"
              ? "reference"
              : value !== null && typeof value === "object" && "derive" in value
                ? "derive"
                : "literal";
        }
      }
    };
    walk(defaults, namespace);
    return out;
  };
  const fab = kinds(FAB_SPEC_TOKENS as unknown as Record<string, unknown>, ["comp", "fab"]);
  const ext = kinds(EXTENDED_FAB_TOKENS as unknown as Record<string, unknown>, [
    "comp",
    "extendedFab",
  ]);
  // live role references
  expect(fab["comp.fab.primaryContainer.container.color"]).toBe("reference");
  expect(fab["comp.fab.primaryContainer.container.shadowColor"]).toBe("reference");
  expect(fab["comp.fab.primaryContainer.container.elevation"]).toBe("reference");
  expect(fab["comp.fab.primaryContainer.hovered.icon.color"]).toBe("reference");
  expect(fab["comp.fab.primaryContainer.hovered.stateLayer.opacity"]).toBe("reference");
  expect(fab["comp.fab.surface.focus.indicator.color"]).toBe("reference");
  expect(ext["comp.extendedFab.primaryContainer.labelText.color"]).toBe("reference");
  expect(ext["comp.extendedFab.primaryContainer.container.shadowColor"]).toBe("reference");
  // the md.sys.state disabled derivation (no hub disabled rows)
  expect(fab["comp.fab.primaryContainer.disabledContainer"]).toBe("derive");
  expect(fab["comp.fab.primaryContainer.disabledContent"]).toBe("derive");
  // the TYPOGRAPHY aggregate is a derivation over its columns; the columns
  // stay addressable references.
  expect(ext["comp.extendedFab.small.labelText.type"]).toBe("derive");
  expect(ext["comp.extendedFab.large.labelText.type"]).toBe("derive");
  for (const path of [
    "comp.extendedFab.small.labelText.font",
    "comp.extendedFab.small.labelText.size",
    "comp.extendedFab.small.labelText.lineHeight",
    "comp.extendedFab.small.labelText.tracking",
    "comp.extendedFab.small.labelText.weight",
  ]) {
    expect(ext[path]).toBe("reference");
  }
  // md.comp.fab has NO label-text row (only the extended-fab sets do)
  expect(Object.keys(fab).some((path) => path.includes(".labelText."))).toBe(false);
});

test("press scale: the non-token Expressive squash stays a recorded measurement", () => {
  const data = fabData as unknown as { behavior: { pressScale: number } };
  expect(data.behavior.pressScale).toBe(0.97);
  // the removed dual-tree/mirror data is gone: geometry lives only in tokens.ts
  expect("size" in (fabData as unknown as Record<string, unknown>)).toBe(false);
  expect("variant" in (fabData as unknown as Record<string, unknown>)).toBe(false);
});

test("focus indicator: the baseline surface set publishes the sys rows; the default is no ring", () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, null, FAB_SPEC_TOKEN_NAME);
  // md.sys.state.focus-indicator.* are null in both snapshots → no ring.
  expect(fabFocusIndicator(fab.surface.focus.indicator)).toEqual({});
});

test("resolver probes: the color sets' container/icon/state-layer rows, the extended sets and the disabled pair (evidence boundary: the token tree, not the nodes)", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  // md.comp.fab.(primary|secondary|tertiary)-container.container.color
  expect(probe(app, "probe-primary-container")).toBe(LIGHT.primaryContainer);
  expect(probe(app, "probe-secondary-container")).toBe(LIGHT.secondaryContainer);
  expect(probe(app, "probe-tertiary-container")).toBe(LIGHT.tertiaryContainer);
  // md.comp.fab.surface.container.color = surface-container-high.
  expect(probe(app, "probe-surface-container")).toBe(LIGHT.surfaceContainerHigh);
  // icon.color = state-layer.color in every state; the per-state icon rows
  // resolve to the same content role.
  expect(probe(app, "probe-primary-icon")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-primary-hover-icon")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-primary-focus-icon")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-primary-pressed-icon")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-primary-state-layer")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-surface-state-layer")).toBe(LIGHT.primary);
  // container.shadow-color references the recorded scrim substitute.
  expect(probe(app, "probe-primary-shadow-color")).toBe("#000000ff");
  // No disabled rows exist in the hub sets: the md.sys.state defaults.
  expect(probe(app, "probe-disabled-container")).toBe(DISABLED.container);
  expect(probe(app, "probe-disabled-content")).toBe(DISABLED.content);
  // The SEPARATE extended-fab color sets.
  expect(probe(app, "probe-ext-primary-container")).toBe(LIGHT.primaryContainer);
  expect(probe(app, "probe-ext-primary-label")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-ext-primary-icon")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-ext-primary-hover-label")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-ext-primary-shadow-color")).toBe("#000000ff");
  expect(probe(app, "probe-ext-tertiary-label")).toBe(LIGHT.onTertiaryContainer);
  // The elevation/opacity/typography rows resolve through the same tree
  // (level3/L4 shadow depths 6/8, the three sys opacities, the 16/8/16 spaces).
  expect(app.texts()).toContain("6");
  expect(app.texts()).toContain("8");
  expect(app.texts()).toContain("0.08");
  expect(app.texts()).toContain("0.1");
  expect(app.texts()).toContain("16/8/16");
});

test("theme overrides: extended column/type, geometry, state, shadow-color, extended label color and focus-indicator rows reach their consumers", async () => {
  const app = await open("../../../playground/fixtures/fab-override.tsx");
  // the derived aggregate sees the overridden extended label size …
  expect(app.texts()).toContain("15");
  // … and the REAL label span carries it while the untouched columns stay at
  // their title-medium rows (24 line, w500).
  const span = app.spanStyle("id:ov-fab >> text:Override label");
  expect(span.fontSize).toBe(15);
  expect(span.fontWeight).toBe(500);
  // The labeled primary FAB paints its Text from comp.extendedFab.primaryContainer
  // .labelText.color …
  expect(span.color).toBe("#123456ff");
  // … while the labeled surface form keeps comp.fab.surface colors (no hub
  // extended surface set), so the extended override cannot leak into it.
  const surface = app.spanStyle("id:ov-surface >> text:Surface label");
  expect(surface.color).toBe(LIGHT.primary);
  // the size row the fabMetrics resolver reads
  expect(app.texts()).toContain("112");
  // the interaction opacity + its withAlpha composition: on-primary-container
  // #21005d @0.2 = #21005d33 (not the default 0.08 → #21005d14)
  expect(app.texts()).toContain("0.2");
  expect(app.texts()).toContain("#21005d33");
  // the per-state icon row + the pressed layer color the ripple/ink takes
  expect(app.texts()).toContain("#0000ff");
  expect(app.texts()).toContain("#00ff00");
  // the extended label color row
  expect(app.texts()).toContain("#123456");
  // the container shadow-color row + the composed boxShadow channel
  expect(app.texts()).toContain("#ff0000");
  expect(app.texts()).toContain(
    shadowWithColor(elevationStyle("level3").boxShadow ?? null, "#ff0000"),
  );
  // the focus-indicator rows composed by fabFocusIndicator
  expect(app.texts()).toContain("2 / 3");
});
