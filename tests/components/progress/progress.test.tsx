/**
 * Targeted validation for the token-stack Progress rebuild (R6a): the
 * press-driven value cycle + indeterminate↔determinate mode flips (real
 * press hosts in the fixture — the indicators themselves are display-
 * only), the probes bound to the component's progress token nodes
 * (fixture probes), theme-switch reactivity, the platform branches, the
 * androidx-exact pure geometry helpers, and the geometry / color / motion
 * / behavior / legacy / not-exposed data pins (field-wise).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only and the indicators render none (they draw on Canvas), so
 * every color assertion runs through fixture probes bound to the
 * component's own token nodes (playground/progress.tsx) — they verify the
 * bound leaves' values and reactivity, NOT that the real nodes
 * visually update. Probes carry every resolved value as the probe text's
 * COLOR — the headless engine does not populate span backgroundColor
 * (coordinator-isolated). Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do). The pure geometry
 * helpers carry no token reads, so test-code calls are safe (values ride
 * probes only; the resolver emits 8-digit hex).
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../../src/foundation/material-theme";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import progressData from "../../../src/components/progress/tokens.json";
import { PROGRESS_TOKENS } from "../../../src/components/progress/tokens";
import {
  circularArcGeometry,
  clamp01,
  linearSegments,
  wavyArcGate,
  wavyArcTopology,
  wavyLinearGeometry,
  wavyRingGeometry,
} from "../../../src/components/progress/index";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  secondaryContainer: "#e8def8ff",
};
const DARK = {
  primary: "#d0bcffff",
  secondaryContainer: "#4a4458ff",
};

const probeStyle = (app: { spanStyle(sel: string): { color: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

/** Epsilon compare (the verified nsh/test Expectation surface has no
 * closeTo matcher — toBe/toEqual/toContain/comparators only): |a − b| ≤ eps. */
function closeTo(actual: number, expected: number, eps = 1e-9): boolean {
  return Math.abs(actual - expected) <= eps;
}

test("value cycle: a press re-renders the determinate linear bar live (dynamic-update smoke)", async () => {
  const app = await open("../../../playground/fixtures/progress.tsx", { clock: {} });
  expect(app.texts()).toContain("linear-det: 25%");
  // One dynamic step proves the value prop drives the bar; the rest of
  // the demo's cycle (and its 100→0 wrap, demo-owned state) adds only
  // capped-press wall time, so it is not walked here. The numeric policy
  // (NaN/infinite clamps) is pinned by the pure `clamp policy` test.
  await app.press("id:cycle-linear-det");
  await app.waitFor("text:linear-det: 60%");
});

test("mode flips: value defined ↔ undefined remounts the internals live (one flip each, linear + circular)", async () => {
  const app = await open("../../../playground/fixtures/progress.tsx", { clock: {} });
  expect(app.texts()).toContain("linear-mode: determinate");
  await app.press("id:toggle-linear-mode");
  await app.waitFor("text:linear-mode: indeterminate");
  expect(app.texts()).toContain("circular-mode: determinate");
  await app.press("id:toggle-circular-mode");
  await app.waitFor("text:circular-mode: indeterminate");
});

test("wavy modes: the determinate wavy bar and ring flip like the flat forms (one flip each)", async () => {
  const app = await open("../../../playground/fixtures/progress.tsx", { clock: {} });
  expect(app.texts()).toContain("wavy-linear-mode: indeterminate");
  await app.press("id:toggle-wavy-linear-mode");
  await app.waitFor("text:wavy-linear-mode: 50%");
  expect(app.texts()).toContain("wavy-ring-mode: indeterminate");
  await app.press("id:toggle-wavy-ring-mode");
  await app.waitFor("text:wavy-ring-mode: 60%");
});

test("resolver probes: the merged common set (active primary, track secondary-container, stop primary)", async () => {
  const app = await open("../../../playground/fixtures/progress.tsx", { clock: {} });
  // md.comp.progress-indicator.{active-indicator,track,stop-indicator}.color
  // = primary / secondary-container / primary (androidx v0_4_0 agrees) —
  // the deprecated linear set's surface-container-highest track is
  // superseded (the legacy change the merged set exists to make).
  expect(probeStyle(app, "probe-active")).toBe(LIGHT.primary);
  expect(probeStyle(app, "probe-track")).toBe(LIGHT.secondaryContainer);
  expect(probeStyle(app, "probe-stop")).toBe(LIGHT.primary);
});

test("theme switching: the resolver is reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/progress.tsx", { clock: {} });
  expect(probeStyle(app, "probe-active")).toBe(LIGHT.primary);
  expect(probeStyle(app, "probe-track")).toBe(LIGHT.secondaryContainer);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probeStyle(app, "probe-active") === DARK.primary);
  await app.waitUntil(() => probeStyle(app, "probe-track") === DARK.secondaryContainer);
  await app.waitUntil(() => probeStyle(app, "probe-stop") === DARK.primary);
  await app.setColorScheme("light");
  await app.waitUntil(() => probeStyle(app, "probe-active") === LIGHT.primary);
});

test("platform branches: android and web mount, press and flip without error", async () => {
  const android = await open("../../../playground/fixtures/progress.tsx", { platform: "android", clock: {} });
  await android.press("id:toggle-linear-mode");
  await android.waitFor("text:linear-mode: indeterminate");
  const web = await open("../../../playground/fixtures/progress.tsx", { platform: "web", clock: {} });
  await web.press("id:toggle-circular-mode");
  await web.waitFor("text:circular-mode: indeterminate");
  await web.press("id:cycle-linear-det");
  await web.waitFor("text:linear-det: 60%");
});

test("data pins: the linear rows (height 4 / wavy 10, thicknesses 4, stop 4, gap 4, trailing 0, waves 3·40/20) are transcribed field-wise", () => {
  const d = progressData as unknown as {
    linear: {
      height: number;
      withWaveHeight: number;
      thickness: number;
      trackThickness: number;
      stopSize: number;
      trackActiveSpace: number;
      stopTrailingSpace: number;
      waveAmplitude: number;
      waveWavelength: number;
      indeterminateWaveWavelength: number;
    };
  };
  // md.comp.progress-indicator.linear.* (androidx LinearProgressIndicatorTokens v0_7_0 agrees).
  expect(d.linear.height).toBe(4);
  expect(d.linear.withWaveHeight).toBe(10);
  expect(d.linear.thickness).toBe(4);
  expect(d.linear.trackThickness).toBe(4);
  expect(d.linear.stopSize).toBe(4);
  expect(d.linear.trackActiveSpace).toBe(4);
  expect(d.linear.stopTrailingSpace).toBe(0);
  expect(d.linear.waveAmplitude).toBe(3);
  expect(d.linear.waveWavelength).toBe(40);
  expect(d.linear.indeterminateWaveWavelength).toBe(20);
});

test("data pins: the circular rows (size 40 / wavy 48, thicknesses 4, space 4, waves 1.6·15) are transcribed field-wise", () => {
  const d = progressData as unknown as {
    circular: {
      size: number;
      withWaveSize: number;
      thickness: number;
      trackThickness: number;
      trackActiveSpace: number;
      waveAmplitude: number;
      waveWavelength: number;
    };
    deprecatedBaselineSets: {
      linearSet: { trackColor?: string };
      circularSet: { size: number };
    };
  };
  // md.comp.progress-indicator.circular.* (androidx CircularProgressIndicatorTokens v0_7_0 agrees).
  expect(d.circular.size).toBe(40);
  expect(d.circular.withWaveSize).toBe(48);
  expect(d.circular.thickness).toBe(4);
  expect(d.circular.trackThickness).toBe(4);
  expect(d.circular.trackActiveSpace).toBe(4);
  expect(d.circular.waveAmplitude).toBe(1.6);
  expect(d.circular.waveWavelength).toBe(15);
  // The superseded per-variant sets stay transcribed, not applied: the
  // legacy size (48) stays; the legacy track color column moved to
  // ./progress-tokens (the merged set's secondary-container).
  expect(d.deprecatedBaselineSets.linearSet.trackColor).toBe(undefined);
  expect(d.deprecatedBaselineSets.circularSet.size).toBe(48);
});

test("data pins: every non-deprecated hub row is addressable under md.comp.progress-indicator.*", () => {
  // The definition's shape and paths are data; the VALUES are asserted
  // through the fixture probes above (the evidence boundary: a token has no
  // value at module scope, and raw resolver calls are unthemed).
  const tokens = componentTokenTree(PROGRESS_TOKENS, null, "progressIndicator");
  expect(tokenPath(tokens.activeIndicator.color)).toBe("comp.progressIndicator.activeIndicator.color");
  expect(tokenPath(tokens.track.color)).toBe("comp.progressIndicator.track.color");
  expect(tokenPath(tokens.stopIndicator.color)).toBe("comp.progressIndicator.stopIndicator.color");
  expect(tokenPath(tokens.linear.height)).toBe("comp.progressIndicator.linear.height");
  expect(tokenPath(tokens.linear.withWave.height)).toBe("comp.progressIndicator.linear.withWave.height");
  expect(tokenPath(tokens.circular.withWave.size)).toBe("comp.progressIndicator.circular.withWave.size");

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
  walk(PROGRESS_TOKENS as unknown as Record<string, unknown>, ["comp", "progressIndicator"]);
  const expected = [
    "activeIndicator.color", "activeIndicator.shape",
    "track.color", "track.shape",
    "stopIndicator.color", "stopIndicator.shape",
    "linear.height", "linear.withWave.height",
    "linear.activeIndicator.thickness",
    "linear.activeIndicator.wave.amplitude",
    "linear.activeIndicator.wave.wavelength",
    "linear.track.thickness",
    "linear.stopIndicator.size", "linear.stopIndicator.trailingSpace",
    "linear.trackActiveIndicatorSpace",
    "linear.indeterminate.activeIndicator.wave.wavelength",
    "circular.size", "circular.withWave.size",
    "circular.activeIndicator.thickness",
    "circular.activeIndicator.wave.amplitude",
    "circular.activeIndicator.wave.wavelength",
    "circular.track.thickness",
    "circular.trackActiveIndicatorSpace",
  ].map((path) => `comp.progressIndicator.${path}`).sort();
  expect(paths.sort()).toEqual(expected);
  expect(paths.length).toBe(23);
  // md.sys.shape.corner.full ×3 (drawn as round caps/joins, not radii).
  const shapes = PROGRESS_TOKENS as unknown as {
    activeIndicator: { shape: string };
    track: { shape: string };
    stopIndicator: { shape: string };
  };
  expect(shapes.activeIndicator.shape).toBe("full");
  expect(shapes.track.shape).toBe("full");
  expect(shapes.stopIndicator.shape).toBe("full");
  // The deprecated common/thick rows and the two baseline sets are recorded
  // but not published.
  const d = progressData as unknown as {
    common: { deprecatedCommonRows?: unknown };
    notExposed: { deprecatedThickVariants?: unknown };
    deprecatedBaselineSets?: unknown;
  };
  expect(d.common.deprecatedCommonRows).not.toBe(undefined);
  expect(d.notExposed.deprecatedThickVariants).not.toBe(undefined);
  expect(d.deprecatedBaselineSets).not.toBe(undefined);
});

test("data pins: the indeterminate choreography (linear 1750 two-line, circular 6000/1080, wavy envelope) is transcribed field-wise", () => {
  const motion = progressData.motion as unknown as {
    linearIndeterminate: {
      cycle: number;
      lines: { headDelay: number; headDuration: number; tailDelay: number; tailDuration: number }[];
      rampEasing: string;
      legacyDelta: string;
    };
    circularIndeterminate: {
      cycle: number;
      globalRotationDegrees: number;
      additionalRotation: number[];
      additionalRotationStepMs: number;
      additionalRotationHoldMs: number;
      additionalRotationEasing: string;
      progressMin: number;
      progressMax: number;
      progressEasing: string;
      trackDefault: string;
    };
    determinateProgress: { spring: string; applied: string };
    wavy: {
      waveSpeed: string;
      determinateEnvelope: {
        flatBelow: number;
        flatAbove: number;
        durationMs: number;
        increaseEasing: string;
        decreaseEasing: string;
      };
      circularIndeterminateApproximation: string;
    };
  };
  // androidx ProgressIndicator.kt: the two-line 1750ms cycle with
  // EmphasizedAccelerate ramps (head/tail pairs 0-1000/250-1250,
  // 650-1500/900-1750).
  expect(motion.linearIndeterminate.cycle).toBe(1750);
  expect(motion.linearIndeterminate.lines).toHaveLength(2);
  expect(motion.linearIndeterminate.lines[0]).toEqual({ headDelay: 0, headDuration: 1000, tailDelay: 250, tailDuration: 1000 });
  expect(motion.linearIndeterminate.lines[1]).toEqual({ headDelay: 650, headDuration: 850, tailDelay: 900, tailDuration: 850 });
  expect(motion.linearIndeterminate.rampEasing).toBe("emphasized.accelerate");
  expect(motion.linearIndeterminate.legacyDelta).toContain("two-line");
  // The 6s circular cycle: 1080° linear + 4×90°/300ms decelerate steps,
  // sweep 0.1→0.87→0.1 (Standard to the max), no track by default.
  expect(motion.circularIndeterminate.cycle).toBe(6000);
  expect(motion.circularIndeterminate.globalRotationDegrees).toBe(1080);
  expect(motion.circularIndeterminate.additionalRotation).toEqual([90, 180, 270, 360]);
  expect(motion.circularIndeterminate.additionalRotationStepMs).toBe(300);
  expect(motion.circularIndeterminate.additionalRotationHoldMs).toBe(1500);
  expect(motion.circularIndeterminate.additionalRotationEasing).toBe("emphasized.decelerate");
  expect(motion.circularIndeterminate.progressMin).toBe(0.1);
  expect(motion.circularIndeterminate.progressMax).toBe(0.87);
  expect(motion.circularIndeterminate.progressEasing).toBe("standard");
  expect(motion.circularIndeterminate.trackDefault).toContain("Transparent");
  // Determinate: the androidx spring is a caller recommendation, not applied.
  expect(motion.determinateProgress.spring).toContain("noBouncy");
  expect(motion.determinateProgress.applied).toContain("NOT applied");
  // Wavy: 1 wavelength/s; the envelope flatlines outside 0.1..0.95 timed
  // DurationLong2/Standard/EmphasizedAccelerate; the closed-loop
  // approximation record stays, marked retired.
  expect(motion.wavy.waveSpeed).toContain("1 wavelength per second");
  expect(motion.wavy.determinateEnvelope.flatBelow).toBe(0.1);
  expect(motion.wavy.determinateEnvelope.flatAbove).toBe(0.95);
  expect(motion.wavy.determinateEnvelope.durationMs).toBe(500);
  expect(motion.wavy.determinateEnvelope.increaseEasing).toBe("standard");
  expect(motion.wavy.determinateEnvelope.decreaseEasing).toBe("emphasized.accelerate");
  expect(motion.wavy.circularIndeterminateApproximation).toContain("RETIRED");
});

test("data pins: the wavy indeterminate topology (rotating wavy arc) retires the closed-loop approximation field-wise", () => {
  const wavy = progressData.motion.wavy as unknown as {
    circularIndeterminateTopology: {
      applied: string;
      residue: string;
      segments: string;
      track: string;
      engineFinding: string;
      evidence: string;
    };
    circularIndeterminateApproximation: string;
  };
  // The replacement: androidx's rotating wavy arc on the flat ring's
  // exact 6s values (one shared source: motion.circularIndeterminate),
  // a static sample grid, arc-length wave anchor, width-gated visibility.
  expect(wavy.circularIndeterminateTopology.applied).toContain("ROTATING WAVY ARC");
  expect(wavy.circularIndeterminateTopology.applied).toContain("motion.circularIndeterminate");
  expect(wavy.circularIndeterminateTopology.applied).toContain("8 samples per wave");
  expect(wavy.circularIndeterminateTopology.applied).toContain("mod 2π");
  expect(wavy.circularIndeterminateTopology.applied).toContain("ARC LENGTH");
  expect(wavy.circularIndeterminateTopology.applied).toContain("globalAlpha");
  // The approximation residue is documented, not hidden.
  expect(wavy.circularIndeterminateTopology.residue).toContain("fade");
  expect(wavy.circularIndeterminateTopology.residue).toContain("round caps");
  expect(wavy.circularIndeterminateTopology.segments).toContain("sub-path");
  expect(wavy.circularIndeterminateTopology.track).toContain("FLAT");
  // The engine finding: zero-width strokes are web-unsafe, the gate rides
  // globalAlpha (alpha 0 renders nothing on every engine).
  expect(wavy.circularIndeterminateTopology.engineFinding).toContain("globalAlpha");
  expect(wavy.circularIndeterminateTopology.engineFinding).toContain("hairline");
  expect(wavy.circularIndeterminateTopology.evidence).toContain("geo-m2-wavy");
  // History kept for provenance: the retired record preserves the
  // original closed-loop rationale verbatim.
  expect(wavy.circularIndeterminateApproximation).toContain("CLOSED-LOOP");
  expect(wavy.circularIndeterminateApproximation).toContain("Kept verbatim");
});

test("data pins: the behavior rules + legacy corrections + not-exposed records are transcribed", () => {
  const d = progressData as unknown as {
    behavior: {
      stopIndicatorRule: string;
      circularSizeRange: string;
      inButton: string;
      rtl: string;
      a11yRole: string;
    };
    legacy: {
      trackColor?: string;
      circularDefaultSize: string;
      linearIndeterminate: string;
      circularIndeterminate: string;
      wavyLinearGeometry: string;
      wavyCircularGeometry: string;
      wavyBreathing: string;
      wavyLinearDeterminate: string;
      wavyRoles: string;
    };
    notExposed: {
      deprecatedThickVariants: { source: string; whyNotExposed: string };
      fourColorSets: { whyNotExposed: string };
      gapSizeProps: { whyNotExposed: string };
      strokeCap: { whyNotExposed: string };
      amplitudeLambda: { whyNotExposed: string };
    };
  };
  // The stop-indicator rule: determinate linear only, required <3:1.
  expect(d.behavior.stopIndicatorRule).toContain("determinate");
  expect(d.behavior.stopIndicatorRule).toContain("3:1");
  expect(d.behavior.stopIndicatorRule).toContain("not used for indeterminate or circular");
  // The 24..240 range is placement guidance (the hard clamp stays
  // [12, 400] for Button's 18dp in-button spinner); RTL is a recorded
  // framework gap, not applied.
  expect(d.behavior.circularSizeRange).toContain("24dp to 240dp");
  expect(d.behavior.circularSizeRange).toContain("18");
  expect(d.behavior.rtl).toContain("no RTL direction signal");
  expect(d.behavior.a11yRole).toContain("progressbar");
  expect(d.behavior.inButton).toContain("remove the track");
  // Legacy corrections (reviewable without git archaeology); the track
  // color note moved to ./progress-tokens with the color table itself.
  expect(d.legacy.trackColor).toBe(undefined);
  expect(d.legacy.circularDefaultSize).toContain("48");
  expect(d.legacy.linearIndeterminate).toContain("1750ms");
  expect(d.legacy.circularIndeterminate).toContain("6s");
  expect(d.legacy.wavyLinearGeometry).toContain("height 10");
  expect(d.legacy.wavyCircularGeometry).toContain("1.6");
  expect(d.legacy.wavyBreathing).toContain("constant amplitude");
  expect(d.legacy.wavyLinearDeterminate).toContain("official configuration");
  expect(d.legacy.wavyRoles).toContain("progressbar");
  // Official rows/params with no API slot (coordinator decisions). The
  // hub's verbatim retirement annotation ('No longer tokenized as a
  // variant, but rather a sample configuration in code') lives on the
  // `source` row — the whyNotExposed prose is ours.
  expect(d.notExposed.deprecatedThickVariants.source).toContain("sample configuration in code");
  expect(d.notExposed.deprecatedThickVariants.whyNotExposed).toContain("retires the variant");
  expect(d.notExposed.fourColorSets.whyNotExposed).toContain("3P-only");
  expect(d.notExposed.gapSizeProps.whyNotExposed).toContain("fork the data");
  expect(d.notExposed.strokeCap.whyNotExposed).toContain("Round");
  expect(d.notExposed.amplitudeLambda.whyNotExposed).toContain("envelope");
});

test("geometry helpers: the linear gap/stop math is androidx-exact (round caps, gap+stroke, track follows the head)", () => {
  // 240 wide (androidx LinearIndicatorWidth), 4 high, stop on.
  const g = linearSegments(240, 0.25, 4, true);
  expect(g.barStart).toBe(2);
  expect(g.barEnd).toBe(238);
  expect(g.frac).toBe(0.25);
  // adjustedGapSize = gapSize + strokeWidth = 8 → fraction of the width.
  expect(closeTo(g.gapFraction, 8 / 240)).toBe(true);
  expect(g.activeStart).toBe(2);
  expect(closeTo(g.activeEnd, 2 + 236 * 0.25)).toBe(true);
  // androidx trackStartFraction = progress + min(progress, gapFraction).
  expect(closeTo(g.trackStart, 2 + 236 * (0.25 + Math.min(0.25, 8 / 240)))).toBe(true);
  // The stop dot: 4dp at the trailing end, 0 trailing space.
  expect(g.stopCenterX).toBe(238);
  expect(g.stopRadius).toBe(2);
  // Before the head clears the gap the track hugs the start (androidx
  // min(progress, gap) term → 0 at progress 0).
  const zero = linearSegments(240, 0, 4, true);
  expect(closeTo(zero.trackStart, 2)).toBe(true);
  // Past ~95% the track clamps before the stop dot (never under it).
  const late = linearSegments(240, 0.95, 4, true);
  expect(late.trackStart).toBeLessThanOrEqual(late.stopCenterX - late.stopRadius - 4);
  // Without the stop dot the clamp is the bar end only.
  const noStop = linearSegments(240, 0.95, 4, false);
  expect(noStop.trackStart).toBeLessThanOrEqual(noStop.barEnd);
});

test("geometry helpers: the token rows are parameters, so an override reaches the draw math", () => {
  // The renderer passes the resolved md.comp.progress-indicator.* rows; the
  // pure helper must consume them instead of re-reading the JSON defaults.
  const themed = linearSegments(240, 0.25, 4, true, {
    gap: 12,
    stopSize: 8,
    trailingSpace: 6,
  });
  expect(closeTo(themed.gapFraction, (12 + 4) / 240)).toBe(true);
  expect(themed.stopRadius).toBe(4);
  expect(themed.stopCenterX).toBe(240 - 4 - 6);
  expect(themed.trackStart).toBeLessThanOrEqual(themed.stopCenterX - themed.stopRadius - 12);
  // A wider circular gap retreats both track ends further.
  const base = circularArcGeometry(40, 0.25, 4);
  const wider = circularArcGeometry(40, 0.25, 4, 12);
  expect(wider.trackStartDeg).toBeGreaterThan(base.trackStartDeg);
  expect(wider.trackSweepDeg).toBeLessThan(base.trackSweepDeg);
});

test("geometry helpers: the circular gap sweep is androidx-exact (270° start, gap+stroke sweep, both track ends retreat)", () => {
  const a = circularArcGeometry(40, 0.25, 4);
  expect(a.radius).toBe(18);
  expect(a.center).toBe(20);
  expect(a.startDeg).toBe(270);
  expect(a.sweepDeg).toBe(90);
  // gapSweep = (gap + stroke)/(π·diameter)·360°.
  const gapDeg = ((4 + 4) / (Math.PI * 40)) * 360;
  expect(closeTo(a.trackStartDeg, 270 + 90 + Math.min(90, gapDeg))).toBe(true);
  expect(closeTo(a.trackSweepDeg, 360 - 90 - Math.min(90, gapDeg) * 2)).toBe(true);
  // Full circle: no track remains.
  const full = circularArcGeometry(40, 1, 4);
  expect(full.trackSweepDeg).toBeLessThanOrEqual(0);
  // Zero: the full track (the gap term vanishes with the sweep).
  const zero = circularArcGeometry(40, 0, 4);
  expect(zero.trackStartDeg).toBe(270);
  expect(closeTo(zero.trackSweepDeg, 360)).toBe(true);
});

test("geometry helpers: wavy defaults resolve from the token rows; the invalid-input policy holds", () => {
  // Indeterminate wavy linear: height 10, amplitude 3, wavelength 20,
  // stroke min(4, 10 − 6) = 4.
  const indet = wavyLinearGeometry(undefined, undefined, undefined, false);
  expect(indet.height).toBe(10);
  expect(indet.amplitude).toBe(3);
  expect(indet.wavelength).toBe(20);
  expect(indet.stroke).toBe(4);
  // Determinate wavelength row: 40.
  expect(wavyLinearGeometry(undefined, undefined, undefined, true).wavelength).toBe(40);
  // Wavy ring: size 48, stroke 4, amplitude 1.6, radius 20.4, waves =
  // round(2π·20.4 / 15) = 9 (the legacy fixed 7 becomes a derivation).
  const ring = wavyRingGeometry(undefined, undefined, undefined, undefined, undefined);
  expect(ring.size).toBe(48);
  expect(ring.strokeWidth).toBe(4);
  expect(ring.amplitude).toBe(1.6);
  expect(closeTo(ring.radius, 20.4)).toBe(true);
  expect(ring.waves).toBe(9);
  // An explicit `waves` override stays (clamped 3..24); a NaN input takes
  // the documented default.
  expect(wavyRingGeometry(undefined, undefined, undefined, 7, undefined).waves).toBe(7);
  expect(wavyRingGeometry(Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN)).toEqual({
    size: 48,
    strokeWidth: 4,
    amplitude: 1.6,
    radius: 20.4,
    waves: 9,
  });
  // The wavy-linear amplitude clamp keeps the wave inside the bar.
  expect(wavyLinearGeometry(10, 99, undefined, false).amplitude).toBe(4); // h/2 − 1
  expect(wavyLinearGeometry(10, Number.NaN, undefined, false).amplitude).toBe(3);
});

test("wavy arc topology: the sample grid + boundary gate are the draw's exact spec", () => {
  // 9 waves (the default wavelength derivation) → 72 samples, 8 per wave,
  // the boundary fade ≈ 2.5 samples of arc length.
  const t = wavyArcTopology(9);
  expect(t.samples).toBe(72);
  expect(t.samplesPerWave).toBe(8);
  expect(closeTo(t.fadeTurns, 2.5 / 72)).toBe(true);
  // The gate (pure spec of the draw's sub/div/interpolate globalAlpha
  // chain): 0 beyond the arc end, 1 one fade in, linear between.
  expect(wavyArcGate(0.87, 0.5, t.fadeTurns)).toBe(1);
  expect(wavyArcGate(0.1, 0.2, t.fadeTurns)).toBe(0);
  expect(closeTo(wavyArcGate(0.3, 0.3, t.fadeTurns), 0)).toBe(true);
  expect(closeTo(wavyArcGate(0.3, 0.3 - t.fadeTurns / 2, t.fadeTurns), 0.5)).toBe(true);
  expect(closeTo(wavyArcGate(0.3, 0.3 - t.fadeTurns, t.fadeTurns), 1)).toBe(true);
  // The wrap seam (d just under 1 turn) is always gated off — the arc
  // progress peaks at 0.87 (motion.circularIndeterminate.progressMax).
  expect(wavyArcGate(0.87, 0.99, t.fadeTurns)).toBe(0);
  // A non-integer/override wave count rounds through the same grid.
  expect(wavyArcTopology(7).samples).toBe(56);
  expect(wavyArcTopology(9.6).samples).toBe(80);
});

test("clamp policy: NaN reports 0, infinite values coerce (androidx progressBarRangeInfo)", () => {
  expect(clamp01(Number.NaN)).toBe(0);
  expect(clamp01(-0.5)).toBe(0);
  expect(clamp01(0.42)).toBe(0.42);
  expect(clamp01(1.5)).toBe(1);
  expect(clamp01(Number.POSITIVE_INFINITY)).toBe(1);
  expect(clamp01(Number.NEGATIVE_INFINITY)).toBe(0);
});
