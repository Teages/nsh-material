/**
 * Targeted validation for the token-stack LoadingIndicator rebuild
 * (R6b): the variant flip and footprint cycle through the real component
 * (press-driven prop changes re-resolving), the containment colors
 * through the exported `loadingIndicatorColors` resolver (fixture
 * probes), theme-switch reactivity, the platform branches, and the
 * geometry / color / shape / motion / behavior / legacy / notExposed
 * data pins (field-wise).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only and the loading indicator renders none (its morph is a
 * Canvas) — every color assertion runs through fixture probes bound to
 * the component's own `loadingIndicatorColors` RESOLVER
 * (loading-indicator.demo.tsx); they verify the RESOLVER's values and
 * reactivity, NOT that the real nodes visually update (pending the
 * showcase / CDP runtime verification wave, docs/tokens.md). Probes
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

import { CIRCLE, SQUIRCLE, VERTEX_COUNT } from "./shape";
import loadingIndicatorData from "./tokens/loading-indicator.json";
import { cornerRadius } from "./theme";

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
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

test("variant flip: the press swaps plain ⇄ contained and the indicator stays mounted", async () => {
  const app = await open("../../loading-indicator.demo.tsx");
  expect(app.texts()).toContain("variant: plain");
  expect(app.shows("id:demo-indicator")).toBe(true);
  await app.press("id:variant-toggle");
  await app.waitFor("text:variant: contained");
  // Same testID across the flip — the slot re-rendered with the
  // contained variant (container + inner hidden canvas).
  expect(app.shows("id:demo-indicator")).toBe(true);
  await app.press("id:variant-toggle");
  await app.waitFor("text:variant: plain");
});

test("footprint cycle: presses walk the requested sizes, including out-of-range requests", async () => {
  const app = await open("../../loading-indicator.demo.tsx");
  expect(app.texts()).toContain("size: 48");
  // 48 → 96 → 24 → 300 → 8 (the last two request outside the
  // guidelines' 24–240 range; the component clamps to 240/24 — engine
  // geometry, pinned through the JSON data test + inspection).
  for (const size of [96, 24, 300, 8]) {
    await app.press("id:size-step");
    await app.waitFor(`text:size: ${size}`);
  }
  await app.press("id:size-step");
  await app.waitFor("text:size: 48");
  // The opt-in legacy track ring renders (presence only — its color is a
  // caller color, never a token).
  expect(app.shows("id:demo-tracked")).toBe(true);
  expect(app.texts()).toContain("tracked: present");
});

test("resolver probes: plain = primary indicator, no container; contained = on-primary-container on primary-container (evidence boundary: the RESOLVER, not the nodes)", async () => {
  const app = await open("../../loading-indicator.demo.tsx");
  // Plain set: md.comp.loading-indicator.active-indicator.color = primary;
  // NO container row (the Default configuration draws none).
  expect(probeStyle(app, "probe-indicator")).toBe(LIGHT.primary);
  // Contained set: contained.active-indicator.color = on-primary-container
  // on contained.container.color = primary-container (the guidelines'
  // container-visible color-change rule).
  expect(probeStyle(app, "probe-contained-indicator")).toBe(LIGHT.onPrimaryContainer);
  expect(probeStyle(app, "probe-contained-container")).toBe(LIGHT.primaryContainer);
  // `track` resolves null in BOTH sets (no hub row exists) — pinned in
  // the JSON data test below; the legacy ring is a caller color.
});

test("theme switching: the resolver is reactive to the system appearance", async () => {
  const app = await open("../../loading-indicator.demo.tsx");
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
    const app = await open("../../loading-indicator.demo.tsx", { platform });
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
  expect(d.activeIndicator.scale).toContain("38/48");
  expect(Math.abs(38 / 48 - 0.7916666) <= 1e-6).toBe(true);
  // Guidelines responsive range, rendered as a clamp.
  expect(d.behavior.sizeRange.min).toBe(24);
  expect(d.behavior.sizeRange.max).toBe(240);
  // The stroke corner rounding is engineering (not a token).
  expect(d.activeIndicator.cornerFraction).toBe(0.075);
});

test("data pins: the color rows (plain primary, contained primary-container/on-primary-container) + the deprecated and no-track records", () => {
  const d = loadingIndicatorData as unknown as {
    color: {
      activeIndicator: string;
      activeIndicatorSource: string;
      plainContainer: null;
      track: null;
      trackNote: string;
      contained: { container: string; activeIndicator: string; colorChangeRule: string; captionDelta: string };
    };
    notExposed: {
      deprecatedContainerColor: { source: string; status: string };
    };
  };
  // Plain set (androidx ActiveIndicatorColor = Primary agrees).
  expect(d.color.activeIndicator).toBe("primary");
  expect(d.color.activeIndicatorSource).toContain("md.sys.color.primary");
  // Contained set (androidx ContainedContainerColor/ContainedActiveColor
  // agree row-for-row; the resolver probes above resolve them).
  expect(d.color.contained.container).toBe("primaryContainer");
  expect(d.color.contained.activeIndicator).toBe("onPrimaryContainer");
  expect(d.color.contained.colorChangeRule).toContain("on-primary-container");
  // The hub image alt-text carry-over is recorded, not silently obeyed.
  expect(d.color.contained.captionDelta).toContain("token table wins");
  // No container row for the plain form; NO track row in the set (the
  // legacy ring is opt-in via trackColor, a caller color).
  expect(d.color.plainContainer).toBe(null);
  expect(d.color.track).toBe(null);
  expect(d.color.trackNote).toContain("NO track token");
  // The deprecated secondary-container container row: transcribed, NOT
  // applied (androidx v0_7_0 already dropped it).
  expect(d.notExposed.deprecatedContainerColor.source).toContain("secondary-container");
  expect(d.notExposed.deprecatedContainerColor.source).toContain("[Deprecated]");
  expect(d.notExposed.deprecatedContainerColor.status).toContain("not applied");
});

test("data pins: the shape record — official seven-shape sequence named, the 4-shape approximation documented with its reason", () => {
  const d = loadingIndicatorData as unknown as {
    shapes: { official: string; applied: string; whyApproximate: string; morphSource: string };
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
  // The applied approximation is shape.ts's shared-vertex set (the same
  // tables the component feeds morphKeyframes — bound here via the
  // imported CIRCLE/SQUIRCLE tables).
  expect(d.shapes.applied).toContain("circle → 4-point soft star → squircle → 6-point soft star");
  expect(d.shapes.applied).toContain("4 shapes");
  expect(VERTEX_COUNT).toBe(24);
  expect(CIRCLE.every((r) => r === 1)).toBe(true);
  // The squircle table is normalized to max radius exactly 1 (r/max at
  // the max vertex is IEEE-exact 1).
  expect(Math.max(...SQUIRCLE)).toBe(1);
  // The gap is recorded as infrastructure work, not silently guessed.
  expect(d.shapes.whyApproximate).toContain("shape.ts");
  expect(d.shapes.whyApproximate).toContain("radius interpolation");
  expect(d.shapes.morphSource).toContain("morphKeyframes");
});

test("data pins: the androidx motion evidence (650ms morph interval, d0.6/s200 spring, 4666ms linear spin, 90° per morph) + the applied engine mapping", () => {
  const d = loadingIndicatorData as unknown as {
    motion: {
      morph: {
        morphIntervalMillis: number;
        spring: { dampingRatio: number; stiffness: number; visibilityThreshold: number };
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
  // The applied mapping: linear keyframes over 4 × 650 = 2600ms, the
  // two-timeline rotation summed through AnimatedNode.add.
  expect(d.motion.morph.applied).toContain("LINEAR");
  expect(d.motion.morph.applied).toContain("2600 ms");
  expect(d.motion.morph.applied).toContain("fresh spring per segment");
  expect(d.motion.rotation.applied).toContain("AnimatedNode.add");
  expect(d.motion.rotation.applied).toContain("4666 ms");
  // The legacy 1s-per-morph pace is recorded as corrected.
  expect(d.motion.morph.legacyPace).toContain("650 ms");
  expect(d.motion.morph.legacyPace).toContain("extraLong4");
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
      determinate: { source: string; status: string };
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
  expect(d.legacy.containedIndicatorColor).toContain("md-on-primary-container");
  expect(d.legacy.trackRing).toContain("OPT-IN");
  expect(d.legacy.pace).toContain("4666 ms");
  expect(d.legacy.a11y).toContain("progressSemantics()");
  expect(d.legacy.semanticsDuplication).toContain("accessibilityElementsHidden");
  // Not exposed: the androidx polygons API, the determinate overloads
  // ('Don't transition a loading indicator into a progress indicator'),
  // containerShape (the token pins corner full), the animation policy.
  expect(d.notExposed.polygons.status).toContain("notExposed");
  expect(d.notExposed.determinate.source).toContain("progress indicator");
  expect(d.notExposed.determinate.status).toContain("indeterminate-only");
  expect(d.notExposed.containerShape.status).toContain("notExposed");
  expect(d.notExposed.infiniteAnimationPolicy.status).toContain("cleanup");
});
