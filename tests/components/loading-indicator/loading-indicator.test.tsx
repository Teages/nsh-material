/**
 * Targeted validation for the token-stack LoadingIndicator rebuild
 * (R6b): the variant flip and footprint cycle through the real component
 * (press-driven prop changes re-resolving), the containment colors
 * through fixture probes bound to the component's token nodes (fixture
 * probes), theme-switch reactivity, the platform branches, and the
 * geometry / shape / motion / behavior / legacy / notExposed data pins
 * (field-wise), the COLOR rows as component-token definition pins, plus
 * pure geometry pins over the official shape
 * expansion (shape.ts buildShape/LOADING_INDICATOR_SHAPES are headless-safe
 * pure functions) and over the determinate overload's frozen morph
 * (determinateShape/determinateRotationDegrees — the progress-driven
 * Circle → SoftBurst lerp and the −180°·progress rotation).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only and the loading indicator renders none (its morph is a
 * Canvas) — every color assertion runs through fixture probes bound to
 * the component's own token nodes (playground/loading-indicator.tsx); they
 * verify the bound leaves' values and
 * reactivity, NOT that the real nodes visually update. Probes
 * carry every resolved value as the probe text's COLOR — the headless
 * engine does not populate span backgroundColor (coordinator-isolated).
 * Probes are queried as `id:<probeID> >> text:<probeID>` (a bare
 * top-level Text testID registers no span range — only nested texts do).
 * The ANIMATION (morph interval, global spin) and the geometry (canvas
 * sizes, the 24–240 clamp) are engine-side values no span carries —
 * pinned through the token DATA (field-wise) + inspection, stated per
 * test (fab-menu precedent).
 */

import { expect, open, test } from "nsh/test";

import { determinateRotationDegrees, determinateShape } from "../../../src/components/loading-indicator/index";
import { LOADING_INDICATOR_TOKENS } from "../../../src/components/loading-indicator/tokens";
import { MATERIAL_SHAPES, VERTEX_COUNT, buildShape, sampleMorph, toVertices } from "../../../src/foundation/shape";
import { LOADING_INDICATOR_SHAPES } from "../../../src/components/loading-indicator/shapes";
import type { Shape } from "../../../src/foundation/shape";
import loadingIndicatorData from "../../../src/components/loading-indicator/tokens.json";
import materialShapesData from "../../../src/foundation/tokens/material-shapes.json";
import { cornerRadius } from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimaryContainer: "#21005dff",
  primaryContainer: "#eaddffff",
};
const DARK = {
  primary: "#d0bcffff",
  onPrimaryContainer: "#eaddffff",
  primaryContainer: "#4f378bff",
};

const probeStyle = (app: { spanStyle(sel: string): { color: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

test("variant flip: a press swaps plain → contained and the indicator stays mounted (dynamic-update smoke)", async () => {
  // Manual clock: the indicator's morph/spin are infinite loops that
  // never let the engine's quiet window (100 ms without animation, 2 s
  // cap) settle — every step would burn its 2 s SETTLE on the system
  // clock. Frozen time asserts the same texts/probes instantly.
  const app = await open("../../../playground/fixtures/loading-indicator.tsx", { clock: {} });
  expect(app.texts()).toContain("variant: plain");
  expect(app.shows("id:demo-indicator")).toBe(true);
  await app.press("id:variant-toggle");
  await app.waitFor("text:variant: contained");
  // Same testID across the flip — the slot re-rendered with the
  // contained variant (container + inner hidden canvas).
  expect(app.shows("id:demo-indicator")).toBe(true);
});

test("footprint cycle: a press re-renders a new requested size (dynamic-update smoke)", async () => {
  const app = await open("../../../playground/fixtures/loading-indicator.tsx", { clock: {} });   // manual: infinite loops, see the variant-flip test
  expect(app.texts()).toContain("size: 48");
  // One dynamic step proves the size prop drives the render. The rest of
  // the demo's cycle only echoed the REQUESTED size (the 24–240 clamp is
  // engine geometry the caption never showed) — the clamp is pinned by the
  // `data pins: the geometry block` JSON test (range 24–240).
  await app.press("id:size-step");
  await app.waitFor("text:size: 96");
  // The opt-in legacy track ring renders (presence only — its color is a
  // caller color, never a token).
  expect(app.shows("id:demo-tracked")).toBe(true);
  expect(app.texts()).toContain("tracked: present");
});

test("resolver probes: plain = primary indicator, no container; contained = on-primary-container on primary-container (evidence boundary: the bound token nodes)", async () => {
  const app = await open("../../../playground/fixtures/loading-indicator.tsx", { clock: {} });   // manual: infinite loops, see the variant-flip test
  // Plain set: md.comp.loading-indicator.active-indicator.color = primary;
  // NO container row (the Default configuration draws none).
  expect(probeStyle(app, "probe-indicator")).toBe(LIGHT.primary);
  // Contained set: contained.active-indicator.color = on-primary-container
  // on contained.container.color = primary-container (the guidelines'
  // container-visible color-change rule).
  expect(probeStyle(app, "probe-contained-indicator")).toBe(LIGHT.onPrimaryContainer);
  expect(probeStyle(app, "probe-contained-container")).toBe(LIGHT.primaryContainer);
  // `track` resolves null in BOTH sets (no hub row exists) — pinned in the
  // token-definition test below; the legacy ring is a caller color.
});

test("theme switching: the resolver is reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/loading-indicator.tsx", { clock: {} });   // manual: infinite loops, see the variant-flip test
  expect(probeStyle(app, "probe-indicator")).toBe(LIGHT.primary);
  expect(probeStyle(app, "probe-contained-container")).toBe(LIGHT.primaryContainer);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probeStyle(app, "probe-indicator") === DARK.primary);
  await app.waitUntil(
    () => probeStyle(app, "probe-contained-indicator") === DARK.onPrimaryContainer,
  );
  await app.waitUntil(
    () => probeStyle(app, "probe-contained-container") === DARK.primaryContainer,
  );
  await app.setColorScheme("light");
  await app.waitUntil(() => probeStyle(app, "probe-indicator") === LIGHT.primary);
});

test("platform branches: android and web mount the looping canvases without error", async () => {
  // Display-only component: no press machinery on either platform; the
  // infinite loops must mount, render probes and survive a variant flip.
  for (const platform of ["android", "web"] as const) {
    const app = await open("../../../playground/fixtures/loading-indicator.tsx", { platform, clock: {} });   // manual: infinite loops, see the variant-flip test
    expect(app.shows("id:demo-indicator")).toBe(true);
    expect(probeStyle(app, "probe-contained-container")).toBe(LIGHT.primaryContainer);
    await app.press("id:variant-toggle");
    await app.waitFor("text:variant: contained");
    expect(app.shows("id:demo-indicator")).toBe(true);
  }
});

test("data pins: the geometry block (container 48×48/full, indicator 38, scale 38/48, range 24–240) is transcribed field-wise", () => {
  const d = loadingIndicatorData as unknown as {
    container: { width: number; height: number; shape: "full" };
    activeIndicator: { size: number; scale: string; cornerFraction: number };
    behavior: { sizeRange: { min: number; max: number } };
  };
  // md.comp.loading-indicator.container.{width,height,shape} (androidx
  // ContainerWidth/Height/Shape agree).
  expect(d.container.width).toBe(48);
  expect(d.container.height).toBe(48);
  expect(d.container.shape).toBe("full");
  // Corner full → half the 48dp side (an exact radius, not 9999).
  expect(cornerRadius(d.container.shape, d.container.height)).toBe(24);
  // md.comp.loading-indicator.active-indicator.size = 38dp, riding the
  // 38/48 ActiveIndicatorScale the guidelines pin across resizes
  // (≈ 0.791667; epsilon compare — nsh/test has no toBeCloseTo).
  expect(d.activeIndicator.size).toBe(38);
  // The same rows are addressable token defaults (the draw consumes these).
  const geometry = LOADING_INDICATOR_TOKENS as unknown as {
    container: { width: number; height: number; shape: string };
    activeIndicator: { size: number };
  };
  expect(geometry.container.width).toBe(d.container.width);
  expect(geometry.container.height).toBe(d.container.height);
  expect(geometry.container.shape).toBe(d.container.shape);
  expect(geometry.activeIndicator.size).toBe(d.activeIndicator.size);
  expect(d.activeIndicator.scale).toContain("38/48");
  expect(Math.abs(38 / 48 - 0.7916666) <= 1e-6).toBe(true);
  // Guidelines responsive range, rendered as a clamp.
  expect(d.behavior.sizeRange.min).toBe(24);
  expect(d.behavior.sizeRange.max).toBe(240);
  // The stroke corner rounding is engineering (not a token) — the 0.01
  // residual polish (ruling 3; the 0.075 audit-era stand-in is retired in
  // shapes.cornerRounding).
  expect(d.activeIndicator.cornerFraction).toBe(0.01);
});

test("token definitions: all non-deprecated rows are component tokens under md.comp.loading-indicator.*", () => {
  // The definition is pure data — walkable without a mounted app; the
  // RESOLVED values are probed through the fixture above (a role reference is
  // only themed inside the app's own JSX).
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
  walk(LOADING_INDICATOR_TOKENS as Record<string, unknown>, ["comp", "loadingIndicator"]);
  // Every non-deprecated row of the hub's 8-token set, and nothing else:
  // container.color is [Deprecated] and stays a JSON record.
  const expected = [
    "container.height", "container.width", "container.shape",
    "activeIndicator.color", "activeIndicator.size",
    "contained.container.color", "contained.activeIndicator.color",
  ].map((path) => `comp.loadingIndicator.${path}`).sort();
  expect(paths.sort()).toEqual(expected);
  expect(paths.length).toBe(7);
  // The three color rows are live role references; the geometry rows are
  // literals (androidx ContainerWidth/Height/Shape + ActiveSize agree).
  for (const path of [
    "comp.loadingIndicator.activeIndicator.color",
    "comp.loadingIndicator.contained.container.color",
    "comp.loadingIndicator.contained.activeIndicator.color",
  ]) expect(leafKinds[path]).toBe("reference");
  for (const path of [
    "comp.loadingIndicator.activeIndicator.size",
    "comp.loadingIndicator.container.height",
    "comp.loadingIndicator.container.width",
    "comp.loadingIndicator.container.shape",
  ]) expect(leafKinds[path]).toBe("literal");
  // The deprecated secondary-container container row stays a JSON record,
  // NOT published (androidx v_7_0 already dropped it).
  const d = loadingIndicatorData as unknown as {
    notExposed: {
      deprecatedContainerColor: { source: string; status: string };
    };
  };
  expect(d.notExposed.deprecatedContainerColor.source).toContain("secondary-container");
  expect(d.notExposed.deprecatedContainerColor.source).toContain("[Deprecated]");
  expect(d.notExposed.deprecatedContainerColor.status).toContain("not applied");
});

test("data pins: the shape record — the official sequence APPLIED via material-shapes.json (7 shapes, order-pinned), the approximation retired, the pointer + count + grid pinned", () => {
  const d = loadingIndicatorData as unknown as {
    shapes: {
      official: string;
      library: string;
      officialSequence: string[];
      applied: string;
      appliedRetired: string;
      whyApproximate: string;
      cornerRounding: string;
      morphSource: string;
    };
  };
  const lib = materialShapesData as unknown as {
    shapes: Record<string, unknown>;
  };
  // The official sequence (guidelines anatomy + androidx
  // IndeterminateIndicatorPolygons), named in order.
  expect(d.shapes.official).toContain("seven unique Material 3 shapes");
  expect(d.shapes.official).toContain("SoftBurst");
  expect(d.shapes.official).toContain("Cookie9Sided");
  expect(d.shapes.official).toContain("Pentagon");
  expect(d.shapes.official).toContain("Pill");
  expect(d.shapes.official).toContain("Sunny");
  expect(d.shapes.official).toContain("Cookie4Sided");
  expect(d.shapes.official).toContain("Oval");
  // Ruling 1: the sequence lives HERE, the constructions in the foundation
  // library file — pointer + exact cycle order, and the library defines
  // exactly the 7 named shapes.
  expect(d.shapes.library).toContain("material-shapes.json");
  expect(d.shapes.library).toContain("MaterialShapes.kt");
  expect(d.shapes.officialSequence).toEqual([
    "softBurst",
    "cookie9Sided",
    "pentagon",
    "pill",
    "sunny",
    "cookie4Sided",
    "oval",
  ]);
  expect(Object.keys(lib.shapes).sort()).toEqual([...d.shapes.officialSequence].sort());
  // The APPLIED set is the official one (VERBATIM constructions, star-
  // convex radius tables, 72-vertex shared grid).
  expect(d.shapes.applied).toContain("OFFICIAL");
  expect(d.shapes.applied).toContain("seven");
  expect(d.shapes.applied).toContain("72-vertex");
  expect(VERTEX_COUNT).toBe(72);
  expect(LOADING_INDICATOR_SHAPES.length).toBe(7);
  for (const shape of LOADING_INDICATOR_SHAPES) {
    expect(shape.length).toBe(72);
    expect(Math.max(...shape)).toBe(1);
    // Star-convexity sanity: every sampled radius well inside the unit
    // circle (Cookie4Sided's valley is the deepest, ~0.571).
    expect(Math.min(...shape) > 0.5).toBe(true);
  }
  // The retired approximation is RECORDED, not deleted (provenance), and
  // the old blockers are marked closed.
  expect(d.shapes.appliedRetired).toContain("RETIRED");
  expect(d.shapes.appliedRetired).toContain("circle → 4-point soft star → squircle → 6-point soft star");
  expect(d.shapes.whyApproximate).toContain("RETIRED");
  expect(d.shapes.whyApproximate).toContain("CLOSED");
  expect(d.shapes.cornerRounding).toContain("RETIRED");
  expect(d.shapes.cornerRounding).toContain("tangent-arc");
  expect(d.shapes.morphSource).toContain("morphKeyframes");
});

test("geometry: the official expansion is deterministic, the grid catches every Sunny tip, and sampleMorph wraps + interpolates", () => {
  const d = loadingIndicatorData as unknown as { shapes: { officialSequence: string[] } };
  const lib = materialShapesData as unknown as {
    shapes: Record<string, Parameters<typeof buildShape>[0]>;
  };
  // Rebuilding the sequence from the library data is byte-identical to the
  // module-level tables (pure function, no hidden state).
  const rebuilt = d.shapes.officialSequence.map((n) => buildShape(lib.shapes[n]));
  for (let s = 0; s < 7; s++) {
    expect(rebuilt[s].length).toBe(72);
    for (let v = 0; v < 72; v++) expect(rebuilt[s][v]).toBe(LOADING_INDICATOR_SHAPES[s][v]);
  }
  // Sunny (star 8, outer vertex 0 at −90°) puts all 8 rounded tips ON the
  // shared 5° grid, every 45° (9 indices apart), at the unit radius — the
  // transcription's strongest golden pin (angle convention + rounding +
  // sampling in one assert).
  const sunny = LOADING_INDICATOR_SHAPES[4];
  for (let k = 0; k < 8; k++) expect(sunny[(k * 9) % 72] > 0.999).toBe(true);
  // sampleMorph: t = 0 is exactly shape 0, t = 3.5 the per-vertex radius
  // midpoint of shapes 3|4, t = 7 wraps onto shape 0 again (cycle close).
  const zero = sampleMorph(LOADING_INDICATOR_SHAPES, 0);
  const shape0 = toVertices(LOADING_INDICATOR_SHAPES[0]);
  for (let v = 0; v < 72; v++) {
    expect(zero[v][0]).toBe(shape0[v][0]);
    expect(zero[v][1]).toBe(shape0[v][1]);
  }
  const mid = sampleMorph(LOADING_INDICATOR_SHAPES, 3.5);
  const a = toVertices(LOADING_INDICATOR_SHAPES[3])[0];
  const b = toVertices(LOADING_INDICATOR_SHAPES[4])[0];
  expect(Math.abs(mid[0][0] - (a[0] + b[0]) / 2) <= 1e-12).toBe(true);
  expect(Math.abs(mid[0][1] - (a[1] + b[1]) / 2) <= 1e-12).toBe(true);
  expect(sampleMorph(LOADING_INDICATOR_SHAPES, 7)[0][0]).toBe(zero[0][0]);
});

test("data pins: the androidx motion evidence (650ms morph interval, d0.6/s200 spring, 4666ms linear spin, 90° per morph) + the applied engine mapping (fitted ramp+plateau, accumulator rotation)", () => {
  const d = loadingIndicatorData as unknown as {
    motion: {
      morph: {
        morphIntervalMillis: number;
        spring: { dampingRatio: number; stiffness: number; visibilityThreshold: number };
        springRamp: {
          source: string;
          riseMillis: number;
          riseBezier: number[];
          settleMillis: number;
          settleBezier: number[];
          overshoot: number;
          applied: string;
          approximation: string;
        };
        applied: string;
        legacyPace: string;
      };
      rotation: {
        globalRotationMillis: number;
        quarterTurnDegrees: number;
        source: string;
        applied: string;
        counterclockwiseNote: string;
      };
    };
  };
  // androidx evidence (hub-silent): 650ms interval, spring(0.6, 200,
  // threshold 0.1); 4666ms linear global spin; 90° quarter-turn per morph.
  expect(d.motion.morph.morphIntervalMillis).toBe(650);
  expect(d.motion.morph.spring.dampingRatio).toBe(0.6);
  expect(d.motion.morph.spring.stiffness).toBe(200);
  expect(d.motion.morph.spring.visibilityThreshold).toBe(0.1);
  expect(d.motion.rotation.globalRotationMillis).toBe(4666);
  expect(d.motion.rotation.quarterTurnDegrees).toBe(90);
  expect(d.motion.rotation.source).toContain("morphRotationTargetAngle");
  // The clockwise spin belongs to the INDETERMINATE variant; the
  // counterclockwise −progress·180 rotation is the determinate Impl's
  // (not exposed) — recorded so neither is mis-cited.
  expect(d.motion.rotation.counterclockwiseNote).toContain("Rotate clockwise");
  expect(d.motion.rotation.counterclockwiseNote).toContain("determinate");
  // Ruling 2: the ramp Béziers are an EMPIRICAL FIT to the d0.6/s200
  // spring settle, recorded with the fit numbers (rise to the +9.48%
  // spring peak at 278ms, settle to exactly 1.0 at 473ms; rms ≤ 0.15%).
  const ramp = d.motion.morph.springRamp;
  expect(ramp.source).toContain("empirical fit to spring dampingRatio 0.6 / stiffness 200 settle");
  expect(ramp.riseMillis).toBe(278);
  expect(ramp.riseBezier).toEqual([0.256, 0.032, 0.434, 1.032]);
  expect(ramp.settleMillis).toBe(196);
  expect(ramp.settleBezier).toEqual([0.265, 0.004, 0.54, 0.763]);
  expect(Math.abs(ramp.overshoot - 0.0948) <= 1e-9).toBe(true);
  expect(ramp.applied).toContain("4550 ms");
  expect(ramp.applied).toContain("176 ms");
  // The overshoot rides the single 0→7 timeline as a next-shape lean —
  // documented, not silent (androidx extrapolates its own segment).
  expect(ramp.approximation).toContain("9.48%");
  expect(ramp.approximation).toContain("radially");
  // The applied mapping: ramp+plateau keyframes over 7 × 650 = 4550ms
  // (the audit build's linear 4 × 650 = 2600ms sweep is corrected), and
  // the rotation accumulator for the 630° ≠ 360°·k cycle seam.
  expect(d.motion.morph.applied).toContain("4550 ms");
  expect(d.motion.morph.applied).toContain("fixed easing");
  expect(d.motion.morph.legacyPace).toContain("650 ms");
  expect(d.motion.morph.legacyPace).toContain("extraLong4");
  expect(d.motion.rotation.applied).toContain("AnimatedNode.add");
  expect(d.motion.rotation.applied).toContain("630°");
  expect(d.motion.rotation.applied).toContain("accumulator");
  expect(d.motion.rotation.applied).toContain("4666 ms");
});

test("data pins: behavior/a11y records (progressbar role, purpose label, contrast, pull-to-refresh) + the legacy corrections + notExposed rows", () => {
  const d = loadingIndicatorData as unknown as {
    behavior: {
      sizeRange: { source: string; applied: string };
      ratioInvariant: string;
      a11yRole: string;
      contrast: string;
      pullToRefresh: string;
    };
    legacy: Record<string, string>;
    notExposed: {
      polygons: { status: string };
      containerShape: { status: string };
      infiniteAnimationPolicy: { status: string };
    };
  };
  // The progressbar role is REQUIRED by the hub accessibility page
  // (androidx progressSemantics agrees) — the legacy no-role claim is
  // corrected, not kept.
  expect(d.behavior.a11yRole).toContain("progress bar accessibility role");
  expect(d.behavior.a11yRole).toContain("progressSemantics()");
  expect(d.behavior.sizeRange.source).toContain("24dp to 240dp");
  expect(d.behavior.sizeRange.applied).toContain("CLAMPS");
  expect(d.behavior.ratioInvariant).toContain("38/48");
  expect(d.behavior.contrast).toContain("3:1");
  expect(d.behavior.pullToRefresh).toContain("HOST concern");
  // The legacy corrections (footprint semantic, contained color swap,
  // opt-in ring, pace, a11y role, semantics de-duplication).
  expect(d.legacy.size).toContain("default 40");
  expect(d.legacy.containedSize).toContain("default 56");
  expect(d.legacy.containedRatio).toContain("38/48");
  expect(d.legacy.containedIndicatorColor).toContain("onPrimaryContainer");
  expect(d.legacy.trackRing).toContain("OPT-IN");
  expect(d.legacy.pace).toContain("4666 ms");
  expect(d.legacy.a11y).toContain("progressSemantics()");
  expect(d.legacy.semanticsDuplication).toContain("accessibilityElementsHidden");
  // Not exposed: the androidx polygons API, containerShape (the token
  // pins corner full), the animation policy. The determinate overloads
  // LEFT this block — applied as the progress prop (the determinate
  // data-pin test below).
  expect(d.notExposed.polygons.status).toContain("notExposed");
  expect(d.notExposed.containerShape.status).toContain("notExposed");
  expect(d.notExposed.infiniteAnimationPolicy.status).toContain("cleanup");
});

test("data pins: the determinate record — the androidx overload APPLIED (progress prop, Circle → SoftBurst one-morph identity, counterclockwise rotation, no spin, announced value)", () => {
  const d = loadingIndicatorData as unknown as {
    apiMapping: { progress: string };
    determinate: {
      source: string;
      status: string;
      shapes: { official: string };
      geometry: string;
      rotation: string;
      scale: string;
      a11y: string;
    };
    motion: { rotation: { counterclockwiseNote: string } };
  };
  // The determinate overloads are APPLIED as the optional `progress`
  // prop (coordinator decision — the catalog's determinate examples);
  // the guidelines' usage rule rides the apiMapping verbatim.
  expect(d.apiMapping.progress).toContain("progress` prop");
  expect(d.apiMapping.progress).toContain("Don't transition a loading indicator into a");
  expect(d.determinate.status).toContain("applied");
  expect(d.determinate.source).toContain("ProgressBarRangeInfo");
  // TWO shapes, ONE morph, NO wrap (circularSequence = false) — vs the
  // indeterminate sequence's 7 closing back to the first.
  expect(d.determinate.shapes.official).toContain("DeterminateIndicatorPolygons");
  expect(d.determinate.shapes.official).toContain("SoftBurst");
  expect(d.determinate.shapes.official).toContain("circularSequence = false");
  // (The circle row's source citation stays in the JSON only — prose
  // keyword pins were rejected; the geometry is pinned independently in
  // the oval/circle geometry tests below.)
  // progress drives the morph DIRECTLY — the identity over its ONE
  // morph; STATIC geometry, no timeline, no spring (no loops to settle).
  expect(d.determinate.geometry).toContain("identity");
  expect(d.determinate.geometry).toContain("STATIC");
  // −progress × 180° counterclockwise; the indeterminate machinery
  // (quarter-turns, accumulator, global spin) ABSENT in this mode.
  expect(d.determinate.rotation).toContain("180°");
  expect(d.determinate.rotation).toContain("ounterclockwise");
  expect(d.determinate.rotation).toContain("global spin");
  // Same 38/48 draw ratio; the VALUE is announced (vs the role-only
  // indeterminate), NaN → 0.
  expect(d.determinate.scale).toContain("38/48");
  expect(d.determinate.a11y).toContain("accessibilityValue");
  expect(d.determinate.a11y).toContain("NaN");
  // The motion rotation note now carries BOTH applied directions.
  expect(d.motion.rotation.counterclockwiseNote).toContain("Rotate clockwise");
  expect(d.motion.rotation.counterclockwiseNote).toContain("Rotate counterclockwise");
  expect(d.motion.rotation.counterclockwiseNote).toContain("determinate");
});

test("geometry: the determinate morph pins — circle at 0 → SoftBurst at 1 (per-vertex radius lerp, clamped endpoints), −180°·progress rotation", () => {
  // The circle endpoint: the factory's CIRCULAR silhouette (kind
  // "circle", rotated 360/20 = 18° — a no-op on the rotation-invariant
  // table) on buildShape's shared 72-grid. The normalized table is
  // all-ones to polyline precision (the 1° outline samples within
  // ~4e-5; max 1 exact by normalization) — a FLAT table, unlike the
  // indeterminate set (whose deepest valley, Cookie4Sided's ~0.571, is
  // pinned in the shape-record test above).
  const circle = buildShape({ shape: { kind: "circle" }, transform: { rotateDeg: 360 / 20 } });
  expect(circle.length).toBe(72);
  expect(Math.max(...circle)).toBe(1);
  expect(Math.min(...circle) > 0.999).toBe(true);
  // progress 0 = the circle exactly; 1 = SoftBurst (the official set's
  // shape 0) exactly; 0.5 = the per-vertex midpoint. This is androidx's
  // activeMorphIndex/adjustedProgress math collapsed to the identity
  // over ONE morph (progress = 1 lands ON SoftBurst — the source pins
  // the mod-1 snap-to-zero case to 1.0).
  const at0 = determinateShape(0);
  const at1 = determinateShape(1);
  const half = determinateShape(0.5);
  for (let v = 0; v < 72; v++) {
    expect(at0[v]).toBe(circle[v]);
    expect(at1[v]).toBe(LOADING_INDICATOR_SHAPES[0][v]);
    expect(Math.abs(half[v] - (circle[v] + LOADING_INDICATOR_SHAPES[0][v]) / 2) <= 1e-12).toBe(
      true,
    );
  }
  // The INVALID INPUT POLICY (clamp01): NaN reports 0, out-of-range
  // coerces — the endpoints, not NaN-poisoned geometry.
  const nan = determinateShape(Number.NaN);
  const over = determinateShape(7);
  const under = determinateShape(-3);
  for (let v = 0; v < 72; v++) {
    expect(nan[v]).toBe(circle[v]);
    expect(over[v]).toBe(LOADING_INDICATOR_SHAPES[0][v]);
    expect(under[v]).toBe(circle[v]);
  }
  // The rotation: −progress × 180° counterclockwise, clamped like the
  // shape (=== via boolean to dodge the -0/Object.is trap at NaN → 0).
  expect(determinateRotationDegrees(0)).toBe(-0 + 0);
  expect(determinateRotationDegrees(0.5)).toBe(-90);
  expect(determinateRotationDegrees(1)).toBe(-180);
  expect(determinateRotationDegrees(2)).toBe(-180);
  expect(determinateRotationDegrees(Number.NaN) === 0).toBe(true);
});

test("geometry: the corrected oval (circle-factory silhouette, scaleY 0.64, rotate −45°) matches an independently computed ellipse", () => {
  // Expected values computed INLINE from plain trig — the ellipse with
  // semi-axes a = 1, b = 0.64 rotated φ = −45°; its radial function in
  // grid direction θ (canvas frame, y down) is
  //   r(θ) = a·b / sqrt((b·cos(θ−φ))² + (a·sin(θ−φ))²),
  // so the long axis (θ = 315°/135°) reads a = 1, the short axis
  // (θ = 45°) reads b = 0.64. Neither buildShape's output nor the JSON
  // table feeds the expectation (no self-referential pinning) — this
  // proves scaleY and rotate still apply correctly after the oval's
  // polygon→circle kind swap. The 1°-outline polyline error is
  // ≤ ~4e-5 relative; 1e-4 leaves margin.
  const oval = LOADING_INDICATOR_SHAPES[6];
  const a = 1;
  const b = 0.64;
  const phi = (-45 * Math.PI) / 180;
  const rad = Math.PI / 180;
  const at = (deg: number) =>
    (a * b) / Math.sqrt((b * Math.cos((deg * rad) - phi)) ** 2 + (a * Math.sin((deg * rad) - phi)) ** 2);
  for (const deg of [0, 45, 90, 135]) {
    expect(Math.abs(oval[deg / 5] - at(deg)) <= 1e-4).toBe(true);
  }
  // The axis directions land exactly (sanity on the reference itself):
  expect(at(135)).toBe(a);
  expect(at(45)).toBe(b);
});

test("determinate mode: the static impl mounts (no timeline exists to settle), the mode flip remounts determinate ↔ indeterminate, the progress step re-resolves", async () => {
  // Manual clock (the fixture still carries the indeterminate loops in
  // other rows); the determinate rows draw STATICALLY — structural
  // presence only, the frozen Circle → SoftBurst geometry and the
  // −180°·progress rotation are pinned by the pure tests above (the
  // headless API reads TEXT spans; canvases carry none — the
  // evidence-boundary pattern, stated per test).
  const app = await open("../../../playground/fixtures/loading-indicator.tsx", { clock: {} }); // manual: infinite loops elsewhere
  expect(app.shows("id:demo-determinate")).toBe(true);
  expect(app.shows("id:demo-determinate-contained")).toBe(true);
  // One shared slot flips progress ↔ undefined: the JSX-expression
  // branch unmounts one impl and mounts the other (bodies run once —
  // the reactive rule), the loops dying via cleanup.
  expect(app.shows("id:demo-mode")).toBe(true);
  expect(app.texts()).toContain("mode: determinate");
  await app.press("id:mode-toggle");
  await app.waitFor("text:mode: indeterminate");
  expect(app.shows("id:demo-mode")).toBe(true);
  await app.press("id:mode-toggle");
  await app.waitFor("text:mode: determinate");
  expect(app.shows("id:demo-mode")).toBe(true);
  // The progress step advances the signal the determinate rows read
  // (0.4 → 0.6): the frozen geometry re-resolves per press — same
  // JS-per-redraw class as progress.tsx's determinate forms.
  await app.press("id:progress-step");
  await app.waitFor("text:progress: 0.6");
});

/** FNV-1a over the radius tables — the cycle's identity pin (moved here with
 * the sequence: it is this component's data, not the shape library's). */
function fingerprint(table: Shape): string {
  let hash = 0x811c9dc5;
  const text = table.map((radius) => radius.toFixed(9)).join("|");
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

test("indicator regression: the 7 cycle tables are untouched by the 35-shape library", () => {
  const ordered = ["softBurst", "cookie9Sided", "pentagon", "pill", "sunny", "cookie4Sided", "oval"];
  expect(LOADING_INDICATOR_SHAPES.length).toBe(7);
  const recorded = [
    "399de60b",
    "11ef92d0",
    "c49cb7a3",
    "a4f8a63b",
    "8ddedf2b",
    "0858a88b",
    "f6dd93ab",
  ];
  for (let i = 0; i < ordered.length; i++) {
    const rebuilt = buildShape(MATERIAL_SHAPES[ordered[i]]);
    expect(rebuilt).toEqual(LOADING_INDICATOR_SHAPES[i]);
    expect(fingerprint(rebuilt)).toBe(recorded[i]);
  }
});
