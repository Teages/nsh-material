/**
 * MD3 Expressive loading indicator for nsh, rebuilt on the token-data
 * architecture (L1 ./tokens/loading-indicator.json → L2 ./theme.ts → this
 * renderer). The hub's md.comp.loading-indicator set (8 tokens, ONE set,
 * indeterminate-only, Default + Contained configurations) is the
 * authoritative data; the androidx implementation (LoadingIndicator.kt +
 * LoadingIndicatorTokens.kt, vendored) supplies the timing evidence the
 * hub tables leave silent (650 ms morph interval, 4666 ms linear global
 * spin, 90° quarter-turn per morph, the 38/48 ActiveIndicatorScale).
 * Every deviation and legacy correction is cited in
 * ./tokens/loading-indicator.json (apiMapping, color, shapes, motion,
 * behavior, legacy, notExposed).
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
 *   into ./tokens/material-shapes.json (ruling 1), expanded by shape.ts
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

import type { Shape } from "./shape";
import { LOADING_INDICATOR_SHAPES, VERTEX_COUNT, morphKeyframes } from "./shape";
import { cornerRadius, role, type RoleName } from "./theme";
import loadingIndicatorData from "./tokens/loading-indicator.json";

export type LoadingIndicatorProps = {
  /** Component footprint, square edge in points (default 48 — the hub
   * default; clamped to the guidelines' 24–240 range). The morphing shape
   * draws at 38/48 of it, which is where the spec's margin lands. */
  size?: number;
  /** Fill color; defaults to the theme-reactive `md-primary` token
   * (md.comp.loading-indicator.active-indicator.color). */
  color?: string;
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
   * contained.active-indicator.color — the container-visible color rule). */
  color?: string;
  /** Container fill; defaults to the theme-reactive `md-primary-container`
   * token (the official contained.container.color). */
  containerColor?: string;
  /** LEGACY opt-in ring around the container (3pt, the pre-rebuild
   * constant). The hub set defines no track token and androidx draws
   * none — undefined (the default) renders no ring; a color renders the
   * legacy look for backward compatibility. */
  trackColor?: string;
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
  color: {
    activeIndicator: RoleName;
    contained: { container: RoleName; activeIndicator: RoleName };
  };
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
 * seven-shape sequence — constructions tokens/material-shapes.json,
 * resolution shape.ts buildShape, sequence tokens …shapes.officialSequence
 * (the audit-era 4-shape approximation: tokens …shapes.appliedRetired). */
const RADII: readonly Shape[] = LOADING_INDICATOR_SHAPES;
const SHAPE_COUNT = RADII.length; // also the number of morphs per cycle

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

/** The colors of a LoadingIndicator for a containment state, resolved
 * through the theme roles (`null` = nothing drawn — the plain form has no
 * container row, and NO track row exists in the set: the legacy ring is a
 * caller color, never a token). Exported because the headless tests can
 * only read TEXT spans (spanStyle) and the indicator renders none — the
 * fixture binds probe Texts to this same resolver; the CDP probe is the
 * visual cross-check (docs/tokens.md verification status). Pure data
 * resolution: call it inside JSX/computed when it must be reactive. */
export function loadingIndicatorColors(state: LoadingIndicatorColorState = {}): {
  indicator: string;
  container: string | null;
  track: string | null;
} {
  if (state.contained) {
    return {
      indicator: role(DATA.color.contained.activeIndicator),
      container: role(DATA.color.contained.container),
      track: null,
    };
  }
  return {
    indicator: role(DATA.color.activeIndicator),
    container: null,
    track: null,
  };
}

/**
 * The MD3 Expressive loading indicator: a shape-morphing, slowly spinning
 * form on a native two-timeline animation (see the header). Display-only:
 * no press machinery, no state layers.
 */
export function LoadingIndicator(props: LoadingIndicatorProps) {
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
        const color = props.color ?? loadingIndicatorColors().indicator;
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
 * The contained MD3 loading indicator: the same morph on a filled circle
 * container (the hub's Contained configuration — 48dp, corner full,
 * primary-container fill, the indicator swapping to on-primary-container).
 *
 * The container is a BACKGROUND, not a smaller stage: the inner canvas
 * takes the full footprint and its draw shrinks to the 38/48 ratio
 * (androidx renders the same Impl in both variants). The opt-in legacy
 * trackColor ring renders as a 3pt border; the default (undefined) draws
 * none — no track token exists. Role+label ride THIS view; the inner
 * canvas is hidden from the accessibility tree (one announced node).
 */
export function ContainedLoadingIndicator(props: ContainedLoadingIndicatorProps) {
  // Reactive: as in LoadingIndicator above.
  const size = () => clampFootprint(props.size ?? DATA.container.width);
  return (
    <View
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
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
          props.containerColor ?? loadingIndicatorColors({ contained: true }).container!,
        ...props.style,
      }}
    >
      <LoadingIndicator
        size={size()}
        color={props.color ?? loadingIndicatorColors({ contained: true }).indicator}
        accessibilityElementsHidden
      />
    </View>
  );
}
