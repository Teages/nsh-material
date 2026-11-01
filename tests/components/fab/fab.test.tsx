/**
 * Targeted validation for the token-stack FAB rebuild (beyond the legacy
 * classes): colorway CONTENT colors read through the real label spans and
 * the colorway CONTAINER/state-layer/disabled rows through fixture probes
 * bound to the component token tree (md.comp.fab.*, ./tokens.ts),
 * per-size geometry pinned against fab.json + the theme helpers the
 * component resolves through, the extended form (label text + typescale,
 * with and without an icon), disabled gating/colors, the icon-name
 * contract and presses, the controlled expand/collapse and the
 * AnimatedFab's morph geometry. Theme values asserted here come from
 * src/foundation/tokens/color.json — the test fails if either the data pipeline or the baseline color data
 * drifts.
 *
 * EVIDENCE BOUNDARY: container colors are not carried by any span of the
 * real nodes (icon-only FABs draw no text; an extended FAB's span carries
 * the CONTENT color), so those assertions run through fixture probes bound
 * to the component's own token tree — verifying the token definitions'
 * resolved values, not the rendered nodes.
 */

import { expect, open, test } from "nsh/test";

import { ANIMATED_FAB_SHAPES, animatedFabPoints } from "../../../src/components/fab/index";
import { FAB_TOKENS } from "../../../src/components/fab/tokens";
import { LOADING_INDICATOR_SHAPES } from "../../../src/components/loading-indicator";
import {VERTEX_COUNT} from "../../../src/foundation/shape";
import {
  cornerRadius,
  hitSlopForTarget,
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

test("sizes: fab.json pins the hub height/width/icon/shape tokens per form", () => {
  const size = fabData.size as unknown as Record<
    string,
    { height: number; width?: number; iconSize: number; shape: CornerToken }
  >;
  // small (deprecated set) / medium = the hub REGULAR 56dp FAB / large
  expect(size.small.height).toBe(40);
  expect(size.small.width).toBe(40);
  expect(size.small.iconSize).toBe(24);
  expect(size.medium.height).toBe(56);
  expect(size.medium.iconSize).toBe(24);
  expect(size.large.height).toBe(96);
  expect(size.large.width).toBe(96);
  expect(size.large.iconSize).toBe(36);
  expect(size.large.shape).toBe("extraLarge");
  // extended forms: 56dp (extended-fab.small) and the large labeled form
  expect(size.extended.height).toBe(56);
  expect(size.extendedLarge.height).toBe(96);
  // corner radii resolve through the shape scale: 12 / 16 / 28
  expect(cornerRadius(size.small.shape, size.small.height)).toBe(12);
  expect(cornerRadius(size.medium.shape, size.medium.height)).toBe(16);
  expect(cornerRadius(size.large.shape, size.large.height)).toBe(28);
  expect(cornerRadius(size.extended.shape, size.extended.height)).toBe(16);
  expect(cornerRadius(size.extendedLarge.shape, size.extendedLarge.height)).toBe(28);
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

test("colorway elevation data: every colorway rests at level 3, hovers at level 4 and drops its shadow when disabled", () => {
  const variants = fabData.variant as unknown as Record<
    string,
    {
      elevation: { rest: string; focus: string; pressed: string };
      hoverElevation: { level: string };
      disabledElevation: { level: string };
    }
  >;
  for (const name of ["primary", "secondary", "tertiary", "surface"]) {
    const v = variants[name];
    expect(v.elevation.rest).toBe("level3");
    expect(v.elevation.focus).toBe("level3");
    expect(v.elevation.pressed).toBe("level3");
    expect(v.hoverElevation.level).toBe("level4");
    // No disabled rows exist in the hub FAB sets: level0 follows the
    // Button comp-set precedent (disabledElevationSource in the JSON).
    expect(v.disabledElevation.level).toBe("level0");
  }
});

test("token definitions: the FAB color rows are component tokens whose paths are the override keys", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern); the RESOLVED values are probed
  // through the fixture below (a role reference is only themed inside the
  // app's own JSX).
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
  walk(FAB_TOKENS as Record<string, unknown>, ["comp", "fab"]);
  for (const name of ["primary", "secondary", "tertiary", "surface"]) {
    for (const leaf of ["container", "content", "stateLayer", "disabledContainer", "disabledContent"]) {
      expect(paths).toContain(`comp.fab.${name}.${leaf}`);
    }
  }
  // Four colorways × five leaves — the shape the resolver relies on.
  expect(paths.length).toBe(4 * 5);
  // Enabled rows are live role references; the disabled pair is the
  // on-surface derivation (md.sys.state defaults).
  expect(leafKinds["comp.fab.primary.container"]).toBe("reference");
  expect(leafKinds["comp.fab.surface.content"]).toBe("reference");
  expect(leafKinds["comp.fab.surface.stateLayer"]).toBe("reference");
  expect(leafKinds["comp.fab.primary.disabledContainer"]).toBe("derive");
  expect(leafKinds["comp.fab.primary.disabledContent"]).toBe("derive");
});

test("resolver probes: the colorway containers, the state layer (= content) and the shared disabled pair (evidence boundary: the token tree, not the nodes)", async () => {
  const app = await open("../../../playground/fixtures/fab.tsx");
  // md.comp.fab.(primary|secondary|tertiary)-container.container.color
  expect(probe(app, "probe-primary-container")).toBe(LIGHT.primaryContainer);
  expect(probe(app, "probe-secondary-container")).toBe(LIGHT.secondaryContainer);
  expect(probe(app, "probe-tertiary-container")).toBe(LIGHT.tertiaryContainer);
  // md.comp.fab.surface.container.color = surface-container-high.
  expect(probe(app, "probe-surface-container")).toBe(LIGHT.surfaceContainerHigh);
  // The state layer rides the content color in every set.
  expect(probe(app, "probe-primary-state-layer")).toBe(LIGHT.onPrimaryContainer);
  expect(probe(app, "probe-surface-state-layer")).toBe(LIGHT.primary);
  // No disabled rows exist in the hub FAB sets: the md.sys.state defaults.
  expect(probe(app, "probe-disabled-container")).toBe(DISABLED.container);
  expect(probe(app, "probe-disabled-content")).toBe(DISABLED.content);
});
