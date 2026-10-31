/**
 * MD3 Expressive loading indicator for nsh, rebuilt on the token-data
 * architecture (L1 ./tokens.json + the color rows as
 * component tokens in ./loading-indicator/tokens.ts → L2 ./theme.ts → this
 * renderer). The hub's md.comp.loading-indicator set (8 tokens, ONE set,
 * indeterminate-only, Default + Contained configurations) is the
 * authoritative data; the androidx implementation (LoadingIndicator.kt +
 * LoadingIndicatorTokens.kt, vendored) supplies the timing evidence the
 * hub tables leave silent (650 ms morph interval, 4666 ms linear global
 * spin, 90° quarter-turn per morph, the 38/48 ActiveIndicatorScale).
 * Every deviation and legacy correction is cited in
 * ./tokens.json (apiMapping, shapes, motion, behavior,
 * legacy, notExposed) and ./loading-indicator/tokens.ts (the color rows).
 *
 * ── Where every value comes from ───────────────────────────────────────
 * - Footprint: the `size` prop is the COMPONENT footprint (default 48 —
 *   androidx sizes its Box to ContainerWidth/Height in BOTH variants,
 *   container visible or not; specs Measurements: "To ensure sufficient
 *   margins, the size is 48dp while the shape container is 38dp"),
 *   clamped to the guidelines' 24–240dp range. The morphing shape draws
 *   at 38/48 of the footprint (ActiveIndicatorScale) — the ratio the
 *   guidelines pin across resizes.
 * - Colors: plain = primary indicator, no container;
 *   contained = on-primary-container indicator on primary-container
 *   ("When the container is visible, the active indicator should change
 *   color from primary to on-primary-container"). No track token exists —
 *   the legacy 3pt ring renders only when a caller passes `trackColor`.
 * - Shapes: the official morph sequence is SEVEN Material shapes
 *   (SoftBurst, Cookie9Sided, Pentagon, Pill, Sunny, Cookie4Sided, Oval
 *   — guidelines + androidx IndeterminateIndicatorPolygons) and the
 *   applied set IS that sequence: constructions transcribed verbatim
 *   into src/foundation/tokens/material-shapes.json (ruling 1), expanded by shape.ts
 *   buildShape into 72-vertex radius tables (tangent-arc corners — all
 *   7 shapes use smoothing 0 — sampled on the shared 5° grid,
 *   max radius 1; plan §2.4 Option A). The audit-era 4-shape
 *   approximation's record: tokens …shapes.appliedRetired/whyApproximate.
 *
 * ── Motion (androidx evidence; hub-silent) ─────────────────────────────
 * TWO native animation timelines, summed and bound to the canvas (no JS
 * per frame): the morph value runs 0 → 7 as per-morph ramp+plateau
 * keyframes at the androidx 650 ms cadence — rise + settle cubic-Béziers
 * empirically fitted to the official d0.6/stiffness-200 spring (peak
 * +9.48% at 278 ms, settled at 473 ms; ruling 2, tokens
 * …motion.morph.springRamp) then a 176 ms hold, cycle 4550 ms — and the
 * spin value turns 360° linearly per GlobalRotationDurationMillis
 * (4666 ms). Rotation = 90° × morph + accumulator + spin: the accumulator
 * reproduces androidx's unbounded morphRotationTargetAngle (7 quarter-turns
 * = 630° ≢ 0 mod 360°, so a wrapped infinite timeline would snap at the
 * seam) — the morph timeline restarts per cycle through a minimal JS loop
 * (ONE wakeup per 4550 ms; zero JS per frame) and steps the accumulator
 * +630° in the same task as the restart, keeping ramps at exact 90°/morph
 * and plateaus at exact snapped quarter-turns. Both loops stop on unmount
 * (cleanup), like every looping indicator.
 *
 * ── Determinate mode (androidx evidence; hub-silent) ───────────────────
 * The OPTIONAL `progress` prop (0..1, coerced, NaN → 0; undefined = the
 * indeterminate loop above) renders the androidx determinate overloads:
 * the morph sequence is the TWO-shape Circle → SoftBurst pair
 * (DeterminateIndicatorPolygons — the Circle is
 * RoundedPolygon.Companion.circle(numVertices = 10), the graphics.shapes
 * circle factory's CIRCULAR silhouette per the official KDoc ("approxim-
 * ating the rounding of the shape around the underlying polygon
 * vertices" — the audit-era decagon reading is retired), rotated
 * 360/20 = 18° — a no-op on the rotation-invariant radius table, kept
 * verbatim; resolved by shape.ts buildShape kind "circle"; the
 * foundation library holds exactly the 7-cycle shapes), ONE morph with
 * no wrap (morphSequence,
 * circularSequence = false), so
 * progress maps to it through the identity — the drawn shape is the
 * per-vertex radius lerp AT progress: STATIC geometry, no timeline, no
 * spring, and the rotation is −progress × 180° counterclockwise with the
 * global spin absent (androidx draw: rotate(-progressValue * 180),
 * 'Rotate counterclockwise'). Semantics announce the VALUE
 * (ProgressBarRangeInfo(coerced, 0..1)) as nsh accessibilityValue
 * 0..100 (progress.tsx determinate precedent) — vs the indeterminate
 * role-only. The guidelines' 'Don't transition a loading indicator into
 * a progress indicator' is recorded verbatim as the usage rule it is
 * (tokens …determinate.source), not a ban on the overload — the
 * coordinator directed the catalog's determinate examples.
 *
 * ── Accessibility ──────────────────────────────────────────────────────
 * The hub accessibility page requires the PROGRESS BAR role ("It should
 * use the progress bar accessibility role") with a purpose label; androidx
 * agrees (progressSemantics → ProgressBarRangeInfo.Indeterminate — the
 * role, no value promised). The legacy build set no role; corrected (see
 * tokens …legacy.a11y). The contained variant announces ONE node: the
 * role+label sit on the container, the inner canvas is
 * accessibilityElementsHidden.
 *
 * EVIDENCE BOUNDARY: the headless tests read TEXT spans only and this
 * component renders none — color assertions run against the exported
 * `loadingIndicatorColors` resolver through fixture probes (switch/slider
 * precedent); they verify the RESOLVER + token data, not the rendered
 * visuals (pending the CDP runtime verification wave, docs/tokens.md).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every props/signal read sits inside a
 * JSX expression, so `size`/`color` changes and theme switches re-resolve
 * everything (the draw closure re-runs when signals it reads change).
 */

import { Canvas, cleanup, createAnimatedValue, View } from "nsh";
import type { KeyframeValue } from "nsh";

import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor } from "../../foundation/component-tokens";
import {
  LOADING_INDICATOR_TOKENS,
  type LoadingIndicatorTokenTree,
} from "./tokens";
import { clamp01 } from "../progress";
import type { Shape } from "../../foundation/shape";
import { VERTEX_COUNT, buildShape, morphKeyframes, morphPolygonPoints } from "../../foundation/shape";
import { LOADING_INDICATOR_SHAPES } from "./shapes";
import { cornerRadius } from "../../foundation/theme";
import loadingIndicatorData from "./tokens.json";

import type { LoadingIndicatorTokenContract } from "./tokens";

export * from "./tokens";
export * from "./shapes";

export type LoadingIndicatorProps = {
  /** Component footprint, square edge in points (default 48 — the hub
   * default; clamped to the guidelines' 24–240 range). The morphing shape
   * draws at 38/48 of it, which is where the spec's margin lands. */
  size?: number;
  /** Fill color; defaults to the theme-reactive `md-primary` token
   * (md.comp.loading-indicator.active-indicator.color). Consumed as a
   * Canvas paint (`fillStyle`/`strokeStyle` — `CanvasPaint` accepts an
   * `AnimatedNode`), so an animated color binds unchanged. */
  color?: AnimatedColor;
  /** DETERMINATE progress, 0..1 (androidx's determinate overload): the
   * morph freezes into the progress-driven Circle → SoftBurst geometry
   * (determinateShape) with the −progress·180° counterclockwise rotation
   * and no global spin — no timeline runs, the value is announced through
   * the progressbar semantics (accessibilityValue 0..100). Coerced into
   * 0..1 (NaN reports 0). Omit for the indeterminate morph loop (the
   * default). The guidelines' 'Don't transition a loading indicator into
   * a progress indicator' is a usage rule: don't morph an in-flight
   * loading indicator into progress semantics mid-wait (tokens
   * …determinate.source). */
  progress?: number;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"); renders
   * with the progressbar role the hub accessibility page requires.
   * Describe the purpose ("loading news article"), not the component. */
  accessibilityLabel?: string;
  /** Hides this canvas from the accessibility tree (nsh View prop,
   * .nsh/types HostProps). Internal wiring: ContainedLoadingIndicator
   * sets it on the morph it wraps so the container is the ONE announced
   * node (role progressbar + label ride the container; tokens
   * loading-indicator.json legacy.semanticsDuplication). */
  accessibilityElementsHidden?: boolean;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

export type ContainedLoadingIndicatorProps = {
  /** Container footprint, square edge in points (default 48 — the hub
   * container width AND height; clamped to the guidelines' 24–240 range).
   * The morph draws at 38/48 of it inside. */
  size?: number;
  /** Morphing shape color; defaults to the theme-reactive
   * `md-on-primary-container` token (the official
   * contained.active-indicator.color — the container-visible color rule).
   * Consumed as the inner indicator's Canvas paint (animated-capable —
   * see LoadingIndicatorProps.color). */
  color?: AnimatedColor;
  /** Container fill; defaults to the theme-reactive `md-primary-container`
   * token (the official contained.container.color). */
  containerColor?: string;
  /** LEGACY opt-in ring around the container (3pt, the pre-rebuild
   * constant). The hub set defines no track token and androidx draws
   * none — undefined (the default) renders no ring; a color renders the
   * legacy look for backward compatibility. */
  trackColor?: string;
  /** DETERMINATE progress, 0..1 (androidx's determinate contained
   * overload): the inner morph freezes into the progress-driven Circle →
   * SoftBurst geometry with no looping; the container announces the value
   * (accessibilityValue 0..100 — the inner canvas stays hidden). Coerced
   * into 0..1 (NaN reports 0). Omit for the indeterminate morph loop. */
  progress?: number;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"); the role
   * and label ride the container (the inner canvas is hidden). */
  accessibilityLabel?: string;
  /** Extra classes, merged after the container's own (later classes win). */
  class?: string;
  style?: any;
};

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface LoadingIndicatorTokenData {
  container: { width: number; height: number; shape: "full" };
  activeIndicator: { size: number };
  motion: {
    morph: {
      morphIntervalMillis: number;
      springRamp: {
        riseMillis: number;
        riseBezier: [number, number, number, number];
        settleMillis: number;
        settleBezier: [number, number, number, number];
        overshoot: number;
      };
    };
    rotation: { globalRotationMillis: number; quarterTurnDegrees: number };
  };
  behavior: { sizeRange: { min: number; max: number } };
}

const DATA = loadingIndicatorData as unknown as LoadingIndicatorTokenData;

/** The morph cycle, in draw order (wraps back to SoftBurst): the OFFICIAL
 * seven-shape sequence — constructions src/foundation/tokens/material-shapes.json,
 * resolution shape.ts buildShape, sequence tokens …shapes.officialSequence
 * (the audit-era 4-shape approximation: tokens …shapes.appliedRetired). */
const RADII: readonly Shape[] = LOADING_INDICATOR_SHAPES;
const SHAPE_COUNT = RADII.length; // also the number of morphs per cycle

/** The determinate sequence (androidx DeterminateIndicatorPolygons): the
 * Circle — RoundedPolygon.Companion.circle(numVertices = 10), the
 * graphics.shapes circle factory's CIRCULAR silhouette (official KDoc:
 * "approximating the rounding of the shape around the underlying polygon
 * vertices"; the audit-era unrounded-decagon reading is RETIRED, tokens
 * loading-indicator.json …shapes.circle carries the correction record) —
 * rotated 360/20 = 18° ('Rotating the circle gets us a smoother morphing
 * to the soft-burst shapes'): a no-op on the rotation-invariant radius
 * table, kept verbatim. Morphing into SoftBurst — ONE morph, NO wrap
 * (androidx morphSequence, circularSequence = false). The circle is not
 * a foundation-library row (material-shapes.json holds exactly the
 * 7-cycle shapes) — its construction is resolved by buildShape kind
 * "circle" at module load. */
const DETERMINATE_RADII: readonly Shape[] = [
  buildShape({ shape: { kind: "circle" }, transform: { rotateDeg: 360 / 20 } }),
  RADII[0],
];

/**
 * The determinate morph's shape at `progress` (0..1 — coerced, NaN reports
 * 0, androidx fastCoerceIn + the NaN guard): the per-vertex radius lerp
 * from the Circle (0) to SoftBurst (1) — androidx's activeMorphIndex /
 * adjustedProgress draw math collapses to the identity over its ONE
 * determinate morph (tokens …determinate.geometry). Static: no animation
 * runs in determinate mode. Pure data-in/data-out; exported because the
 * headless tests can only read TEXT spans and the indicator renders none
 * (the evidence-boundary pattern: pin the geometry-from-progress mapping
 * here, structural presence through the fixture).
 */
export function determinateShape(progress: number): Shape {
  const p = clamp01(progress);
  const circle = DETERMINATE_RADII[0];
  const burst = DETERMINATE_RADII[1];
  return circle.map((r, v) => r + ((burst[v] ?? r) - r) * p);
}

/** The determinate whole-shape rotation at `progress`, in degrees:
 * −progress × 180 COUNTerclockwise (androidx draw rotate(-progressValue *
 * 180); the indeterminate's quarter-turns + global spin are absent).
 * Clamped like determinateShape. */
export function determinateRotationDegrees(progress: number): number {
  return -clamp01(progress) * 180;
}

/** Per-vertex interpolate keyframes over 0 → SHAPE_COUNT: one output range
 * per vertex, ending with shape 0 again so the loop closes seamlessly at
 * the wrap. */
const KEYS = morphKeyframes(RADII);

/** androidx ActiveIndicatorScale = IndicatorSize / min(ContainerWidth,
 * ContainerHeight) = 38/48 — the guidelines' resize invariant. */
const INDICATOR_SCALE =
  DATA.activeIndicator.size / Math.min(DATA.container.width, DATA.container.height);

/** One morph lasts the androidx MorphIntervalMillis (650) → a 4550 ms
 * cycle over the official 7-shape set (7 × 650). */
const MORPH_PERIOD = DATA.motion.morph.morphIntervalMillis * SHAPE_COUNT;

/** The quarter-turn per morph, in radians (androidx QuarterRotation). */
const QUARTER_TURN = (DATA.motion.rotation.quarterTurnDegrees / 360) * Math.PI * 2;

/** Corner polish, as a fraction of the DRAWN shape's size — a 0.01
 * residual round-join stroke over the real tangent-arc corners (ruling 3;
 * the audit-era 0.075 stand-in is retired in the tokens JSON). */
const CORNER_FRACTION = 0.01;

/** The per-morph ramp+plateau keyframes over 0 → SHAPE_COUNT (ruling 2):
 * rise (Bézier fitted to the spring's 0 → +9.48% peak), settle (peak → 1.0
 * exact — the plateau lands ON the target with no snap), hold. The final
 * plateau frame at offset 1 keeps the wrap on shape 0. */
const MORPH_FRAMES: KeyframeValue[] = (() => {
  const ramp = DATA.motion.morph.springRamp;
  const interval = DATA.motion.morph.morphIntervalMillis;
  const riseEnd = ramp.riseMillis / MORPH_PERIOD;
  const settleEnd = (ramp.riseMillis + ramp.settleMillis) / MORPH_PERIOD;
  const frames: KeyframeValue[] = [{ offset: 0, value: 0, easing: ramp.riseBezier }];
  for (let m = 0; m < SHAPE_COUNT; m++) {
    const start = (m * interval) / MORPH_PERIOD;
    frames.push({ offset: start + riseEnd, value: m + 1 + ramp.overshoot, easing: ramp.settleBezier });
    frames.push({ offset: start + settleEnd, value: m + 1 });
    if (m < SHAPE_COUNT - 1) {
      frames.push({ offset: start + interval / MORPH_PERIOD, value: m + 1, easing: ramp.riseBezier });
    }
  }
  frames.push({ offset: 1, value: SHAPE_COUNT });
  return frames;
})();

/** Track ring thickness of the opt-in legacy ring, in points. */
const TRACK_WIDTH = 3;

const TWO_PI = Math.PI * 2;

/** The guidelines' size bounds (24–240), rendered as a clamp. */
function clampFootprint(size: number): number {
  return Math.max(
    DATA.behavior.sizeRange.min,
    Math.min(DATA.behavior.sizeRange.max, size),
  );
}

/** The state a resolver call resolves. */
export interface LoadingIndicatorColorState {
  /** The contained (container-backed) set; default the plain one. */
  contained?: boolean;
}

/** The colors of a LoadingIndicator for a containment state, read from the
 * component token tree (md.comp.loading-indicator.*; `null` = nothing drawn —
 * the plain form has no container row, and NO track row exists in the set: the
 * legacy ring is a caller color, never a token).
 *
 * The tree is a REQUIRED parameter: the component passes the tree it bound in
 * its body, so a caller cannot observe a different value than the one painted.
 * Exported because the headless tests can only read TEXT spans (spanStyle) and
 * the indicator renders none — the fixture binds probe Texts to this same
 * resolver; the CDP probe is the visual cross-check (docs/tokens.md
 * verification status). Pure data resolution: call it inside JSX/computed when
 * it must be reactive. */
export function loadingIndicatorColors(
  state: LoadingIndicatorColorState,
  tokens: LoadingIndicatorTokenTree,
): {
  indicator: AnimatedColor;
  container: AnimatedColor | null;
  track: AnimatedColor | null;
} {
  if (state.contained) {
    return {
      indicator: tokens.contained.activeIndicator(),
      container: tokens.contained.container(),
      track: null,
    };
  }
  return {
    indicator: tokens.activeIndicator(),
    container: null,
    track: null,
  };
}

/**
 * The INDETERMINATE MD3 Expressive loading indicator: a shape-morphing,
 * slowly spinning form on a native two-timeline animation (see the
 * header). Display-only: no press machinery, no state layers. Mounted by
 * the public LoadingIndicator below when `progress` is undefined (the
 * impl split mirrors progress.tsx: the mode branch is a JSX expression —
 * a live flip unmounts these loops via cleanup).
 */
function MorphingIndicator(props: LoadingIndicatorProps) {
  /** The indicator's own component tokens (md.comp.loading-indicator.*),
   * bound to the nearest theme (an UNREGISTERED indicator still renders —
   * the defaults live in the component definition). */
  const tokens = useCompTokens<LoadingIndicatorTokenContract>(LOADING_INDICATOR_TOKENS, "loading-indicator");
  // Timeline 1 — the morph: 0 → SHAPE_COUNT through per-morph ramp+plateau
  // keyframes (rise+settle Béziers fitted to the official d0.6/s200 spring,
  // ruling 2) at the androidx 650 ms cadence. The timeline RESTARTS per
  // cycle through a minimal JS loop (ONE wakeup per 4550 ms — zero JS per
  // frame) because 7 quarter-turns (630°) don't close a 360° multiple: the
  // restart steps the rotation accumulator +630° in the same task, emulating
  // androidx's unbounded morphRotationTargetAngle (tokens …rotation.applied).
  const morph = createAnimatedValue(0);
  // Timeline 2 — the global spin: 360° per GlobalRotationDurationMillis
  // (4666 ms), linear, restarting (androidx infiniteRepeatable tween).
  const spin = createAnimatedValue(0);
  // The accumulator: +90° per completed morph, mod-free (androidx's angle
  // grows unboundedly; f64 radians stay precise for years of spinning).
  const turns = createAnimatedValue(0);
  let accumulatedTurns = 0;
  let cycling = true;
  cleanup(() => {
    cycling = false;
    void morph.stop();
    void spin.stop();
  });
  void (async () => {
    let pending = morph.keyframes(MORPH_FRAMES, { duration: MORPH_PERIOD, iterations: 1 });
    while (cycling) {
      const finished = await pending;
      if (!cycling || !finished) break;
      // Restart FIRST, step the accumulator SECOND — both synchronous in
      // this task, so no frame can observe (morph = 7, turns stepped) or
      // (morph = 0, turns not stepped): the effective rotation is continuous
      // across the seam either way.
      pending = morph.keyframes(MORPH_FRAMES, { duration: MORPH_PERIOD, iterations: 1 });
      accumulatedTurns += QUARTER_TURN * SHAPE_COUNT;
      turns.set(accumulatedTurns);
    }
  })();
  void spin.keyframes([0, 360], {
    duration: DATA.motion.rotation.globalRotationMillis,
    easing: "linear",
    iterations: "infinite",
  });

  // Rotation = a 90° quarter-turn per morph + the cycle accumulator + the
  // global spin (androidx draw: rotate(progress·90 + morphRotationTargetAngle
  // + globalRotation) — the ramp rides the same spring-shaped morph value,
  // so it overshoots +8.5° at each peak exactly like androidx's). Static
  // node algebra, built once; the values themselves animate.
  const rotation = morph
    .mul(QUARTER_TURN)
    .add(turns)
    .add(spin.mul(TWO_PI / 360));

  // Reactive: a closure so a later `size` change resizes the canvas (a
  // captured const would keep the first size forever).
  const size = () => clampFootprint(props.size ?? DATA.container.width);

  return (
    <Canvas
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      accessibilityElementsHidden={props.accessibilityElementsHidden}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: size(), height: size(), ...props.style }}
      draw={(cx, { width }) => {
        const center = width / 2;
        // The spec shape: 38/48 of the footprint (the margin note baked
        // in), re-derived from the measured width so resizes hold the
        // ratio (guidelines ratio invariant).
        const shapeSize = width * INDICATOR_SCALE;
        // The stroke straddles the path by half its width, so keep the
        // shape inside the canvas by the rounding radius.
        const corner = shapeSize * CORNER_FRACTION;
        const pathRadius = Math.max(0, shapeSize / 2 - corner);
        const color = props.color ?? loadingIndicatorColors({}, tokens).indicator;
        cx.fillStyle = color;
        cx.strokeStyle = color;
        cx.lineWidth = 2 * corner;
        cx.lineJoin = "round";
        cx.save();
        cx.translate(center, center);
        cx.rotate(rotation);
        cx.beginPath();
        for (let v = 0; v < VERTEX_COUNT; v++) {
          const x = morph
            .interpolate({ inputRange: KEYS.inputRange, outputRange: KEYS.xOutputs[v] })
            .mul(pathRadius);
          const y = morph
            .interpolate({ inputRange: KEYS.inputRange, outputRange: KEYS.yOutputs[v] })
            .mul(pathRadius);
          if (v === 0) {
            cx.moveTo(x, y);
          } else {
            cx.lineTo(x, y);
          }
        }
        cx.closePath();
        // Fill + the 0.01 residual round-join stroke (polish over the
        // sampled corners — the real corner arcs come from buildShape).
        cx.fill();
        cx.stroke();
        cx.restore();
      }}
    />
  );
}

/**
 * The DETERMINATE MD3 Expressive loading indicator (androidx's determinate
 * overload, mounted by the public LoadingIndicator when `progress` is
 * given): the Circle → SoftBurst morph frozen AT progress — STATIC
 * geometry, no timeline (the impl split from MorphingIndicator exists so
 * none is even created), the whole shape rotated −progress·180°
 * counterclockwise (tokens …determinate), the value announced through the
 * progressbar semantics. Display-only.
 */
function DeterminateMorphingIndicator(
  props: LoadingIndicatorProps & { progress: number },
) {
  /** The indicator's own component tokens (md.comp.loading-indicator.*) —
   * the static form draws the same rows as the loop. */
  const tokens = useCompTokens<LoadingIndicatorTokenContract>(LOADING_INDICATOR_TOKENS, "loading-indicator");
  // Reactive: a closure so a later `size` change resizes the canvas.
  const size = () => clampFootprint(props.size ?? DATA.container.width);
  return (
    <Canvas
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.progress) * 100),
      }}
      accessibilityElementsHidden={props.accessibilityElementsHidden}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: size(), height: size(), ...props.style }}
      draw={(cx, { width }) => {
        const center = width / 2;
        // The spec shape: 38/48 of the footprint, as in the indeterminate
        // impl (androidx determinate scales by the same ActiveIndicatorScale
        // — its extra calculateScaleFactor term is the bounds centering the
        // radius tables' max-radius-1 normalization already covers, tokens
        // …determinate.scale).
        const shapeSize = width * INDICATOR_SCALE;
        const corner = shapeSize * CORNER_FRACTION;
        const pathRadius = Math.max(0, shapeSize / 2 - corner);
        const color = props.color ?? loadingIndicatorColors({}, tokens).indicator;
        const p = clamp01(props.progress);
        cx.fillStyle = color;
        cx.strokeStyle = color;
        cx.lineWidth = 2 * corner;
        cx.lineJoin = "round";
        cx.save();
        cx.translate(center, center);
        // androidx draw: rotate(-progressValue * 180) — counterclockwise.
        cx.rotate((determinateRotationDegrees(p) * Math.PI) / 180);
        cx.beginPath();
        // The Circle → SoftBurst radius lerp AT progress — androidx's
        // activeMorphIndex/adjustedProgress math collapses to the identity
        // over its ONE determinate morph (no wrap), with progress = 1
        // landing exactly ON SoftBurst (the source pins the mod-1
        // snap-to-zero case to 1.0; morphPolygonPoints extrapolates only
        // outside 0..1, already clamped).
        const points = morphPolygonPoints(
          DETERMINATE_RADII[0],
          DETERMINATE_RADII[1],
          p,
          pathRadius * 2,
        );
        for (let v = 0; v < VERTEX_COUNT; v++) {
          const [x, y] = points[v];
          if (v === 0) {
            cx.moveTo(x, y);
          } else {
            cx.lineTo(x, y);
          }
        }
        cx.closePath();
        // Fill + the same 0.01 residual polish stroke as the loop.
        cx.fill();
        cx.stroke();
        cx.restore();
      }}
    />
  );
}

/**
 * The public MD3 Expressive loading indicator: the indeterminate
 * shape-morph loop by default; passing `progress` renders the androidx
 * determinate overload instead (header "Determinate mode"). The mode
 * branch is a JSX expression over the live prop — a progress ↔ undefined
 * flip unmounts one impl and mounts the other (the loops die via
 * cleanup, like every looping indicator).
 */
export function LoadingIndicator(props: LoadingIndicatorProps) {
  return (
    <>
      {props.progress === undefined ? (
        <MorphingIndicator
          size={props.size}
          color={props.color}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          accessibilityElementsHidden={props.accessibilityElementsHidden}
          class={props.class}
          style={props.style}
        />
      ) : (
        <DeterminateMorphingIndicator
          progress={props.progress}
          size={props.size}
          color={props.color}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          accessibilityElementsHidden={props.accessibilityElementsHidden}
          class={props.class}
          style={props.style}
        />
      )}
    </>
  );
}
/**
 * The contained MD3 loading indicator: the same morph (the indeterminate
 * loop, or the progress-frozen Circle → SoftBurst when `progress` is
 * given — the mode split rides the inner LoadingIndicator) on a filled
 * circle container (the hub's Contained configuration — 48dp, corner
 * full, primary-container fill, the indicator swapping to
 * on-primary-container).
 *
 * The container is a BACKGROUND, not a smaller stage: the inner canvas
 * takes the full footprint and its draw shrinks to the 38/48 ratio
 * (androidx renders the same Impl in both variants). The opt-in legacy
 * trackColor ring renders as a 3pt border; the default (undefined) draws
 * none — no track token exists. Role+label — and the determinate VALUE
 * (androidx's ProgressBarRangeInfo rides the Box) — ride THIS view; the
 * inner canvas is hidden from the accessibility tree (one announced
 * node).
 */
export function ContainedLoadingIndicator(props: ContainedLoadingIndicatorProps) {
  /** The indicator's own component tokens (md.comp.loading-indicator.*) —
   * the contained rows are `contained.container` / `contained.activeIndicator`. */
  const tokens = useCompTokens<LoadingIndicatorTokenContract>(LOADING_INDICATOR_TOKENS, "loading-indicator");
  // Reactive: as in LoadingIndicator above.
  const size = () => clampFootprint(props.size ?? DATA.container.width);
  return (
    <View
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      accessibilityValue={
        props.progress === undefined
          ? undefined
          : { min: 0, max: 100, now: Math.round(clamp01(props.progress) * 100) }
      }
      class={`shrink-0 items-center justify-center ${props.class ?? ""}`}
      style={{
        width: size(),
        height: size(),
        // corner full → half the side (an exact number keeps CSS
        // transitions interpolating if a caller ever animates the size).
        borderRadius: cornerRadius(DATA.container.shape, size()),
        borderWidth: props.trackColor === undefined ? 0 : TRACK_WIDTH,
        borderColor: props.trackColor ?? "transparent",
        backgroundColor:
          props.containerColor ?? loadingIndicatorColors({ contained: true }, tokens).container!,
        ...props.style,
      }}
    >
      <LoadingIndicator
        size={size()}
        color={props.color ?? loadingIndicatorColors({ contained: true }, tokens).indicator}
        progress={props.progress}
        accessibilityElementsHidden
      />
    </View>
  );
}
