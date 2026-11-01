/**
 * MD3 progress indicators for nsh, rebuilt on the token-data architecture
 * (L1 component tokens ./tokens.ts + the motion/engineering records in
 * ./tokens.json → L2 ../../foundation/theme.ts → this renderer). Linear and
 * circular, flat and wavy, determinate and indeterminate — the hub's MERGED
 * md.comp.progress-indicator sets (specs.md lastmod 2026-02-27) are the
 * authoritative data; androidx ProgressIndicator.kt / WavyProgressIndicator.kt
 * supply the behavior evidence the hub tables leave silent (draw math,
 * indeterminate choreography, wavy amplitude envelope, wave speed).
 *
 * ── Where every value comes from ───────────────────────────────────────
 * - Colors and the common shape rows: component tokens in ./tokens.ts
 *   (md.comp.progress-indicator.*). Active indicator + stop indicator =
 *   md.sys.color.primary, track = md.sys.color.secondary-container — the
 *   deprecated linear set's surface-container-highest track is superseded
 *   (the legacy change the merged set exists to make). Theme/appearance
 *   switches re-record the canvas (reactive token reads inside the draw
 *   closure). `color`/`trackColor` props override per instance.
 * - Geometry rows are component tokens too (linear/circular sizes, heights,
 *   thicknesses, stop size/trailing space, gap, wave amplitude/wavelength):
 *   the draw reads them from the resolved token tree and passes them through
 *   the token-parameterized geometry helpers below, so a theme override
 *   reaches the canvas. The standalone pure ./geometry helpers keep their
 *   JSON defaults for the public/test surface. Defaults: linear height 4 /
 *   wavy 10; circular size 40 / wavy 48
 *   (LEGACY CHANGE: the old 48 default was the deprecated circular set);
 *   strokes 4; stop indicator 4 (0 trailing space); the Expressive 4dp
 *   track↔active-indicator gap on both forms, with androidx's exact
 *   round-cap adjustment (linear gap+stroke fraction, circular gap sweep).
 * - The linear stop indicator: a 4dp dot at the trailing end of the TRACK
 *   on determinate linear forms (never indeterminate/circular per the
 *   hub); drawn while the track exists, opt-out via `stopIndicator={false}`
 *   for ≥3:1 surfaces (guidelines' contrast rule; androidx draws it
 *   unconditionally — delta recorded in the JSON).
 * - Wavy defaults are the token rows: linear amplitude 3 / wavelength 40
 *   determinate, 20 indeterminate; circular amplitude 1.6 / wavelength 15
 *   (the wave count derives: waves = round(2πr / wavelength); `waves`
 *   stays as an explicit override).
 *
 * ── Indeterminate choreography (androidx evidence; hub-silent) ─────────
 * - Linear: the official TWO-LINE cycle (1750ms): head/tail pairs at
 *   0-1000 / 250-1250 and 650-1500 / 900-1750ms with EmphasizedAccelerate
 *   ramps and explicit holds — four infinite keyframes values; the track
 *   is split around the lines with the 4dp gap. The androidx draw-time
 *   conditionals (`head > 0 ? head+gap`, `tail > gap`, the head passing
 *   1−gap) cannot branch inside a static node graph, so they are emulated
 *   as piecewise-interpolated nodes and the segments vanish through
 *   GATE nodes carried by animated globalAlpha (the web canvas IGNORES a
 *   `lineWidth = 0` assignment and a width gate leaks full-strength
 *   strokes at gate-closed positions — artifacts/linear-hairline/; alpha 0
 *   renders nothing on any engine — no phantom dots at the cycle seams).
 * - Circular: the 6s cycle — global rotation 0→1080° linear, an
 *   additional +360° in four 90°/300ms EmphasizedDecelerate steps (holds
 *   between), and the arc progress sweeping 0.1→0.87→0.1 (Standard easing
 *   to the max). The indeterminate ring draws NO track unless `trackColor`
 *   is passed (androidx default transparent — legacy delta: the old build
 *   always drew one).
 * - Wavy: the wave phase travels one wavelength per second (androidx
 *   waveSpeed default), zero JS per frame (a linear cycle value through
 *   interpolated sine tables). Determinate forms flatline the amplitude
 *   outside 0.1..0.95 (androidx indicatorAmplitude), timed with the
 *   androidx DurationLong2/Standard/EmphasizedAccelerate pair on value
 *   changes.
 * - Wavy indeterminate = the official ROTATING WAVY ARC (retires the
 *   closed-loop approximation): the flat ring's exact 6s rotation/sweep
 *   values drive a STATIC sample grid whose per-sample arc-length
 *   coordinate d_i(t) = ((θ_i − rot(t)) mod 2π)·r moves with the arc, the
 *   wave reads ARC LENGTH from the arc start (androidx anchor), and
 *   per-sample visibility rides animated globalAlpha fading to 0 outside
 *   the arc span (alpha 0 renders nothing on every engine — the
 *   zero-width-stroke trick is not portable to the web canvas, which
 *   ignores a `lineWidth = 0` assignment). Residue: the arc ends soften
 *   through the ~2.5-sample (≈ 12.5°) fade instead of landing crisp
 *   round caps. Recorded in the JSON (motion.wavy.
 *   circularIndeterminateTopology; the closed loop retired in place).
 * - The pre-rebuild wavy BREATHING envelope (sin² pulse) was invented and
 *   is removed: androidx indeterminate amplitude is constant.
 *
 * ── Display-only contract ──────────────────────────────────────────────
 * Progress indicators take no presses (no press machinery, no ripple);
 * every form carries role="progressbar" (the hub accessibility page, and
 * androidx keeps progressSemantics on indeterminate forms too) with
 * accessibilityValue 0..100 on determinate ones; labels default "Loading"
 * (callers pass the process per the labeling guidance).
 *
 * EVIDENCE BOUNDARY: the headless tests read TEXT spans only and the
 * indicators render none — color assertions run through fixture probes that
 * read the bound token nodes; geometry is pinned through the exported pure
 * helpers + JSON data pins.
 *
 * INVALID INPUT POLICY: `value` clamps into 0..1 (NaN/±Infinity report 0,
 * androidx progressBarRangeInfo semantics); the wavy geometry props take
 * the documented defaults for NaN/±Infinity and drawable clamps otherwise
 * (see wavyLinearGeometry / wavyRingGeometry below). The hard circular
 * size clamp stays [12, 400] so escape-hatch uses keep working (Button's
 * 18dp in-button spinner); the hub's 24..240 range is placement guidance
 * (recorded in the JSON's behavior.circularSizeRange).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * — every prop read that may change lives in a JSX expression, the draw
 * closure (which re-records on reactive changes), or an effect.
 */

import type { AnimatedNode, KeyframeValue } from "nsh";
import { Canvas, cleanup, createAnimatedValue, effect } from "nsh";

import {
  EASING_EMPHASIZED_ACCELERATE,
  EASING_EMPHASIZED_DECELERATE,
  EASING_STANDARD,
} from "../../foundation/motion";
import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentTokenTree } from "../../foundation/component-tokens";
import { PROGRESS_TOKENS, type ProgressTokenContract } from "./tokens";
import progressData from "./tokens.json";

export * from "./tokens";

// Public surface of the split-out module (data views stay internal).
export { circularArcGeometry, clamp01, linearSegments, wavyLinearGeometry, wavyRingGeometry } from "./geometry";
export type { CircularArc, LinearSegments, WavyLinearGeometry, WavyRingGeometry } from "./geometry";

// Pure geometry (exported for the tests) and the animated primitives live in
// sibling modules; the geometry surface stays public through the family.
import { DATA, TWO_PI, clamp01, wavyLinearGeometry, wavyRingGeometry } from "./geometry";
import type { CircularArc, LinearSegments } from "./geometry";
import {
  amplitudeEnvelope,
  collapseAfter,
  indeterminateCycle,
  linePositionNode,
  segmentEndBefore,
  segmentStartAfter,
  segmentWidth,
  sinNode,
  sinTurns,
  wavePhase,
} from "./animated";

/* ═══════════════════════ token data (L1 → typed view) ═════════════════ */

/* ═══════════════════════ resolution (L2) ══════════════════════════════ */

/* ═══════════════════════ pure geometry (exported for tests) ═══════════ */

/** Clamps a progress value into 0..1; NaN reports 0 and infinite values
 * coerce into the range (androidx progressBarRangeInfo: coerceIn + the
 * "if NaN then 0" guard). */

/* ═══════════════════════ public props + components (L4) ═══════════════ */

export type ProgressShape = "flat" | "wavy";

export type LinearProgressProps = {
  /** Progress from 0 to 1; leave out for the indeterminate animation. */
  value?: number;
  /** Track thickness in points (default 4; the hub's wavy height 10
   * applies when `shape` is "wavy" and no height is given). */
  height?: number;
  /** Active-indicator shape — the hub Configuration table's flat (default)
   * / wavy axis. */
  shape?: ProgressShape;
  /** The 4dp stop-indicator dot at the track's end (determinate only;
   * default true — required below 3:1 track contrast, removable above). */
  stopIndicator?: boolean;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

export type CircularProgressProps = {
  /** Progress from 0 to 1; leave out for the indeterminate animation. */
  value?: number;
  /** Rendered square edge in points (default 40; the wavy row 48 applies
   * when `shape` is "wavy" and no size is given). */
  size?: number;
  /** Stroke thickness in points (default 4). */
  strokeWidth?: number;
  /** Arc color; defaults to the theme-reactive active-indicator role. */
  color?: string;
  /** Track color. The indeterminate ring draws NO track unless this is
   * passed (androidx default transparent — pass a color to restore one). */
  trackColor?: string;
  /** Active-indicator shape — the hub Configuration table's flat (default)
   * / wavy axis. */
  shape?: ProgressShape;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

export type WavyLinearProgressProps = {
  /** Progress from 0 to 1 (determinate wavy — an official hub
   * configuration); leave out for the indeterminate two-line wavy loop. */
  value?: number;
  /** Full drawn height in points (default the 10dp with-wave row).
   * NaN/±Infinity → default; finite values < 4 → 4. */
  height?: number;
  /** Wave color; defaults to the theme-reactive active-indicator role. */
  color?: string;
  /** Track color; defaults to the theme-reactive track role. */
  trackColor?: string;
  /** Wave height above/below the centerline in points (default the 3dp
   * row). NaN/±Infinity → default; otherwise clamped to
   * [0.5, height/2 − 1] so the wave always fits the bar. */
  amplitude?: number;
  /** Distance between wave crests in points (default the 40dp determinate
   * / 20dp indeterminate rows). NaN/±Infinity → default; otherwise
   * clamped to [8, 400]. */
  wavelength?: number;
  /** The 4dp stop-indicator dot at the track's end (determinate only;
   * default true). */
  stopIndicator?: boolean;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

export type CircularWavyProgressProps = {
  /** Rendered square edge in points — the ring's outer diameter (default
   * the 48dp with-wave row). NaN/±Infinity → default; finite values
   * clamped to [12, 400]. */
  size?: number;
  /** Wave color; defaults to the theme-reactive active-indicator role. */
  color?: string;
  /** Track color; the indeterminate loop draws NO track unless this is
   * passed (androidx default transparent). */
  trackColor?: string;
  /** Radial wave depth above/below the base radius in points (default the
   * 1.6dp row). NaN/±Infinity → default; otherwise clamped to
   * [0.5, size/4 − strokeWidth/4]. */
  amplitude?: number;
  /** Wave count around the ring — an explicit override (clamped 3..24);
   * when absent the count derives from `wavelength`
   * (waves = round(2πr / wavelength)). */
  waves?: number;
  /** Distance between wave crests in points (default the 15dp row); the
   * wave count derives from it when `waves` is not given. */
  wavelength?: number;
  /** Stroke thickness in points (default 4). NaN/±Infinity → default;
   * otherwise clamped to [1, size/4]. */
  strokeWidth?: number;
  /** Leave true (the default) for the looping wavy ring — the wavy family
   * is indeterminate first. `false` renders the determinate wavy arc
   * spanning `value` (0..1) with the amplitude envelope. */
  indeterminate?: boolean;
  /** Determinate progress from 0 to 1; only used when `indeterminate` is
   * false. */
  value?: number;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

/** The MD3 linear progress indicator: the 4dp flat bar (determinate with
 * gap + stop dot, or the official two-line indeterminate cycle), or the
 * Expressive wavy form via `shape="wavy"` (the hub's Shape configuration —
 * the same renderers `WavyLinearProgress` drives). */
export function LinearProgress(props: LinearProgressProps) {
  const wavy = props.shape === "wavy";
  const height = props.height;
  const stop = props.stopIndicator ?? true;
  return (
    <>
      {props.value === undefined ? (
        wavy ? (
          <IndeterminateWavyLinear
            height={height}
            testID={props.testID}
            accessibilityLabel={props.accessibilityLabel}
            class={props.class}
            style={props.style}
          />
        ) : (
          <IndeterminateLinear
            height={height}
            testID={props.testID}
            accessibilityLabel={props.accessibilityLabel}
            class={props.class}
            style={props.style}
          />
        )
      ) : wavy ? (
        <DeterminateWavyLinear
          value={props.value}
          height={height}
          stop={stop}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          class={props.class}
          style={props.style}
        />
      ) : (
        <DeterminateLinear
          value={props.value}
          height={height}
          stop={stop}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          class={props.class}
          style={props.style}
        />
      )}
    </>
  );
}

/** The MD3 circular progress indicator: the 40dp flat ring (determinate
 * with gap, or the 6s rotation/sweep indeterminate cycle), or the
 * Expressive wavy form via `shape="wavy"` (48dp default — the same
 * renderers `CircularWavyProgress` drives). */
export function CircularProgress(props: CircularProgressProps) {
  const wavy = props.shape === "wavy";
  const size = props.size;
  const strokeWidth = props.strokeWidth;
  return (
    <>
      {props.value === undefined ? (
        wavy ? (
          <IndeterminateWavyRing
            size={size}
            strokeWidth={strokeWidth}
            color={props.color}
            trackColor={props.trackColor}
            testID={props.testID}
            accessibilityLabel={props.accessibilityLabel}
            class={props.class}
            style={props.style}
          />
        ) : (
          <IndeterminateRing
            size={size}
            strokeWidth={strokeWidth}
            color={props.color}
            trackColor={props.trackColor}
            testID={props.testID}
            accessibilityLabel={props.accessibilityLabel}
            class={props.class}
            style={props.style}
          />
        )
      ) : wavy ? (
        <DeterminateWavyRing
          value={props.value}
          size={size}
          strokeWidth={strokeWidth}
          color={props.color}
          trackColor={props.trackColor}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          class={props.class}
          style={props.style}
        />
      ) : (
        <DeterminateRing
          value={props.value}
          size={size}
          strokeWidth={strokeWidth}
          color={props.color}
          trackColor={props.trackColor}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          class={props.class}
          style={props.style}
        />
      )}
    </>
  );
}

/** The Expressive wavy linear indicator (the hub's wavy Shape at the wavy
 * geometry): indeterminate by default; pass `value` for the determinate
 * wavy bar (gap + stop dot + the 0.1/0.95 amplitude flatline). */
export function WavyLinearProgress(props: WavyLinearProgressProps) {
  const height = props.height;
  const stop = props.stopIndicator ?? true;
  return (
    <>
      {props.value !== undefined ? (
        <DeterminateWavyLinear
          value={props.value}
          height={height}
          amplitude={props.amplitude}
          wavelength={props.wavelength}
          color={props.color}
          trackColor={props.trackColor}
          stop={stop}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          class={props.class}
          style={props.style}
        />
      ) : (
        <IndeterminateWavyLinear
          height={height}
          amplitude={props.amplitude}
          wavelength={props.wavelength}
          color={props.color}
          trackColor={props.trackColor}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          class={props.class}
          style={props.style}
        />
      )}
    </>
  );
}

/** The Expressive wavy ring (the hub's circular wavy geometry): the
 * indeterminate rotating wavy arc by default (the flat ring's exact 6s
 * choreography with the wave riding the arc); `indeterminate={false}`
 * renders the determinate wavy arc spanning `value`. */
export function CircularWavyProgress(props: CircularWavyProgressProps) {
  return (
    <>
      {props.indeterminate === false ? (
        <DeterminateWavyRing
          value={props.value ?? 0}
          size={props.size}
          strokeWidth={props.strokeWidth}
          amplitude={props.amplitude}
          waves={props.waves}
          wavelength={props.wavelength}
          color={props.color}
          trackColor={props.trackColor}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          class={props.class}
          style={props.style}
        />
      ) : (
        <IndeterminateWavyRing
          size={props.size}
          strokeWidth={props.strokeWidth}
          amplitude={props.amplitude}
          waves={props.waves}
          wavelength={props.wavelength}
          color={props.color}
          trackColor={props.trackColor}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel}
          class={props.class}
          style={props.style}
        />
      )}
    </>
  );
}

/* ═══════════════════════ internal implementations ═════════════════════ */

/** Shared props of the internal implementations: the color overrides stay
 * `undefined` when unset (the draw resolves the roles); the wavy geometry
 * props stay raw (possibly undefined) so the guard policy applies
 * reactively. */
interface ImplProps {
  color?: string;
  trackColor?: string;
  testID?: string;
  accessibilityLabel?: string;
  class?: string;
  style?: any;
}

/** The ink/track colors for a draw: the per-instance overrides win, else
 * the merged common roles resolve (reactive — the draw re-records on
 * theme/appearance changes). The stop dot has no per-instance override
 * (no legacy prop) — it rides the common row. */
function drawColors(
  props: ImplProps,
  tokens: ComponentTokenTree<ProgressTokenContract>,
): { ink: AnimatedColor; track: AnimatedColor; stop: AnimatedColor } {
  return {
    ink: props.color ?? tokens.activeIndicator.color(),
    track: props.trackColor ?? tokens.track.color(),
    stop: tokens.stopIndicator.color(),
  };
}

/** A shape row → the canvas cap it draws: corner-full is the round cap; the
 * deprecated corner-none rows would be butt caps. Non-none corners still ride
 * the round cap (nsh strokes have no per-corner radius). */
function capForShape(shape: string): "round" | "butt" {
  return shape === "none" ? "butt" : "round";
}

/** Token-parameterized linear draw geometry — the same androidx math as the
 * exported pure ./geometry helper, but every row (gap / stop size / trailing
 * space) comes from the component's resolved token tree instead of the JSON
 * defaults, so a theme override reaches the draw. */
function tokenLinearSegments(
  width: number,
  value: number,
  stroke: number,
  stop: boolean,
  gap: number,
  stopSize: number,
  trailingSpace: number,
): LinearSegments {
  const cap = stroke / 2;
  const barStart = cap;
  const barEnd = Math.max(barStart, width - cap);
  const span = barEnd - barStart;
  const frac = clamp01(value);
  const gapFraction = width > 0 ? (gap + stroke) / width : 0;
  const activeStart = barStart;
  const activeEnd = barStart + span * frac;
  const stopRadius = stopSize / 2;
  const stopCenterX = width - stopRadius - trailingSpace;
  const trackLimit = stop
    ? stopCenterX - stopRadius - gap
    : barEnd;
  const trackStart = Math.min(
    barStart + span * (frac + Math.min(frac, gapFraction)),
    barEnd,
    trackLimit,
  );
  return { barStart, barEnd, frac, gapFraction, activeStart, activeEnd, trackStart, stopCenterX, stopRadius };
}

/** Token-parameterized circular draw geometry (the ./geometry helper's math
 * with the gap row supplied by the resolved token tree). */
function tokenCircularArc(
  size: number,
  value: number,
  stroke: number,
  gap: number,
): CircularArc {
  const radius = Math.max(0, size / 2 - stroke / 2);
  const frac = clamp01(value);
  const startDeg = 270;
  const sweepDeg = frac * 360;
  const gapDeg = size > 0 ? ((gap + stroke) / (Math.PI * size)) * 360 : 0;
  const gapAppliedDeg = Math.min(sweepDeg, gapDeg);
  return {
    radius,
    center: size / 2,
    startDeg,
    sweepDeg,
    trackStartDeg: startDeg + sweepDeg + gapAppliedDeg,
    trackSweepDeg: 360 - sweepDeg - gapAppliedDeg * 2,
  };
}

/** The stop dot: the hub's corner-full row draws a circle; a corner-none
 * override draws the square marker instead (no current token uses it). */
function fillStopMarker(
  cx: any,
  x: number,
  y: number,
  radius: number,
  shape: string,
): void {
  cx.beginPath();
  if (shape === "full") {
    cx.arc(x, y, radius, 0, TWO_PI);
  } else {
    cx.rect(x - radius, y - radius, radius * 2, radius * 2);
  }
  cx.fill();
}

/* ── linear · flat ─────────────────────────────────────────────────────── */

function DeterminateLinear(
  props: ImplProps & { value: number; height?: number; stop: boolean },
) {
  const tokens = useCompTokens<ProgressTokenContract>("progressIndicator", PROGRESS_TOKENS);
  const height = () => props.height ?? tokens.linear.height();
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`w-full ${props.class ?? ""}`}
      style={{ height: height(), ...props.style }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens);
        const h = height();
        const mid = h / 2;
        const activeStroke = props.height ?? tokens.linear.activeIndicator.thickness();
        const trackStroke = props.height ?? tokens.linear.track.thickness();
        const seg = tokenLinearSegments(
          width,
          props.value,
          activeStroke,
          props.stop,
          tokens.linear.trackActiveIndicatorSpace(),
          tokens.linear.stopIndicator.size(),
          tokens.linear.stopIndicator.trailingSpace(),
        );
        cx.lineCap = capForShape(tokens.track.shape());
        if (seg.frac < 1 && seg.trackStart < seg.barEnd - 0.5) {
          cx.lineWidth = trackStroke;
          cx.strokeStyle = colors.track;
          cx.beginPath();
          cx.moveTo(seg.trackStart, mid);
          cx.lineTo(seg.barEnd, mid);
          cx.stroke();
        }
        if (props.stop && seg.frac < 1) {
          cx.fillStyle = colors.stop;
          fillStopMarker(cx, seg.stopCenterX, mid, seg.stopRadius, tokens.stopIndicator.shape());
        }
        if (seg.frac > 0) {
          cx.lineCap = capForShape(tokens.activeIndicator.shape());
          cx.lineWidth = activeStroke;
          cx.strokeStyle = colors.ink;
          cx.beginPath();
          cx.moveTo(seg.activeStart, mid);
          cx.lineTo(seg.activeEnd, mid);
          cx.stroke();
        }
      }}
    />
  );
}

/** The official indeterminate linear: two EmphasizedAccelerate lines
 * chasing each other over the 1750ms cycle, the track split around them
 * with the 4dp gap (androidx drawIndeterminateLinearIndicator; the
 * presence conditionals are the node emulations above). */
function IndeterminateLinear(props: ImplProps & { height?: number }) {
  const tokens = useCompTokens<ProgressTokenContract>("progressIndicator", PROGRESS_TOKENS);
  const motion = DATA.motion.linearIndeterminate;
  const l1 = motion.lines[0];
  const l2 = motion.lines[1];
  const head1 = linePositionNode({ delay: l1.headDelay, duration: l1.headDuration }, motion.cycle);
  const tail1 = linePositionNode({ delay: l1.tailDelay, duration: l1.tailDuration }, motion.cycle);
  const head2 = linePositionNode({ delay: l2.headDelay, duration: l2.headDuration }, motion.cycle);
  const tail2 = linePositionNode({ delay: l2.tailDelay, duration: l2.tailDuration }, motion.cycle);
  const height = () => props.height ?? tokens.linear.height();
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      class={`w-full ${props.class ?? ""}`}
      style={{ height: height(), ...props.style }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens);
        const h = height();
        const mid = h / 2;
        const activeStroke = tokens.linear.activeIndicator.thickness();
        const trackStroke = tokens.linear.track.thickness();
        const gap = tokens.linear.trackActiveIndicatorSpace();
        const gapFraction = tokenLinearSegments(
          width,
          0,
          activeStroke,
          false,
          gap,
          tokens.linear.stopIndicator.size(),
          tokens.linear.stopIndicator.trailingSpace(),
        ).gapFraction;
        const span = width - activeStroke; // barEnd − barStart (round caps inset)
        const at = (f: AnimatedNode) => f.mul(span).add(activeStroke / 2);
        // Track segment 1: from line 1's head to the end (full width at
        // the cycle start, collapsing once the head nears the end).
        cx.lineCap = capForShape(tokens.track.shape());
        cx.lineWidth = trackStroke;
        cx.globalAlpha = collapseAfter(head1, gapFraction, activeStroke).div(activeStroke);
        cx.strokeStyle = colors.track;
        cx.beginPath();
        cx.moveTo(at(segmentStartAfter(head1, gapFraction)), mid);
        cx.lineTo(width - activeStroke / 2, mid);
        cx.stroke();
        cx.globalAlpha = 1;
        // Line 1.
        cx.lineCap = capForShape(tokens.activeIndicator.shape());
        cx.lineWidth = activeStroke;
        cx.strokeStyle = colors.ink;
        cx.beginPath();
        cx.moveTo(at(tail1), mid);
        cx.lineTo(at(head1), mid);
        cx.stroke();
        // Track segment 2: between the lines (right of line 2's head, left
        // of line 1's tail).
        cx.lineCap = capForShape(tokens.track.shape());
        cx.lineWidth = trackStroke;
        cx.globalAlpha = segmentWidth(tail1, head2, gapFraction, activeStroke).div(activeStroke);
        cx.strokeStyle = colors.track;
        cx.beginPath();
        cx.moveTo(at(segmentStartAfter(head2, gapFraction)), mid);
        cx.lineTo(at(segmentEndBefore(tail1, gapFraction)), mid);
        cx.stroke();
        cx.globalAlpha = 1;
        // Line 2.
        cx.lineCap = capForShape(tokens.activeIndicator.shape());
        cx.lineWidth = activeStroke;
        cx.strokeStyle = colors.ink;
        cx.beginPath();
        cx.moveTo(at(tail2), mid);
        cx.lineTo(at(head2), mid);
        cx.stroke();
        // Track segment 3: left of line 2's tail (no following head).
        cx.lineCap = capForShape(tokens.track.shape());
        cx.lineWidth = trackStroke;
        cx.globalAlpha = segmentWidth(tail2, null, gapFraction, activeStroke).div(activeStroke);
        cx.strokeStyle = colors.track;
        cx.beginPath();
        cx.moveTo(activeStroke / 2, mid);
        cx.lineTo(at(segmentEndBefore(tail2, gapFraction)), mid);
        cx.stroke();
        cx.globalAlpha = 1;
      }}
    />
  );
}

/* ── circular · flat ───────────────────────────────────────────────────── */

function DeterminateRing(
  props: ImplProps & { value: number; size?: number; strokeWidth?: number },
) {
  const tokens = useCompTokens<ProgressTokenContract>("progressIndicator", PROGRESS_TOKENS);
  const size = () => props.size ?? tokens.circular.size();
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: size(), height: size(), ...props.style }}
      draw={(cx) => {
        const colors = drawColors(props, tokens);
        const s = size();
        const activeStroke = props.strokeWidth ?? tokens.circular.activeIndicator.thickness();
        const trackStroke = tokens.circular.track.thickness();
        const arc = tokenCircularArc(
          s,
          props.value,
          activeStroke,
          tokens.circular.trackActiveIndicatorSpace(),
        );
        const c = arc.center;
        const rad = Math.PI / 180;
        if (arc.trackSweepDeg > 0.5) {
          cx.lineWidth = trackStroke;
          cx.lineCap = capForShape(tokens.track.shape());
          cx.strokeStyle = colors.track;
          cx.beginPath();
          cx.arc(c, c, arc.radius, arc.trackStartDeg * rad, (arc.trackStartDeg + arc.trackSweepDeg) * rad);
          cx.stroke();
        }
        if (arc.sweepDeg > 0) {
          cx.lineWidth = activeStroke;
          cx.lineCap = capForShape(tokens.activeIndicator.shape());
          cx.strokeStyle = colors.ink;
          cx.beginPath();
          cx.arc(c, c, arc.radius, arc.startDeg * rad, (arc.startDeg + arc.sweepDeg) * rad);
          cx.stroke();
        }
      }}
    />
  );
}

/** The official indeterminate ring: the 6s cycle — global rotation 1080°
 * linear, an additional +360° in four 90°/300ms decelerate steps (holds
 * between), and the arc progress sweeping 0.1→0.87→0.1 (Standard easing
 * to the max). The whole canvas rotation composes into the start angle;
 * no track unless `trackColor` is passed (androidx default transparent). */
function IndeterminateRing(props: ImplProps & { size?: number; strokeWidth?: number }) {
  const tokens = useCompTokens<ProgressTokenContract>("progressIndicator", PROGRESS_TOKENS);
  const { rotationDeg, progress } = indeterminateCycle();
  const size = () => props.size ?? tokens.circular.size();
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: size(), height: size(), ...props.style }}
      draw={(cx) => {
        const colors = drawColors(props, tokens);
        const s = size();
        const activeStroke = props.strokeWidth ?? tokens.circular.activeIndicator.thickness();
        const trackStroke = tokens.circular.track.thickness();
        const c = s / 2;
        const r = Math.max(0, c - activeStroke / 2);
        // The arc starts at 12 o'clock and sweeps clockwise; androidx
        // rotates the whole canvas (global + additional) — composed here
        // into the start angle.
        const startRad = rotationDeg.add(270).mul(Math.PI / 180);
        const sweepRad = progress.mul(TWO_PI);
        if (props.trackColor !== undefined) {
          // androidx draws the (normally transparent) track behind the
          // arc with the same gap sweep as the determinate form;
          // min(sweep, gap) rides a piecewise node on the progress value.
          const gapRad =
            ((tokens.circular.trackActiveIndicatorSpace() + activeStroke) / (Math.PI * s)) * TWO_PI;
          const gapApplied = progress.interpolate({
            inputRange: [0, gapRad / TWO_PI, 1],
            outputRange: [0, gapRad, gapRad],
          });
          const trackStart = startRad.add(sweepRad).add(gapApplied);
          cx.lineWidth = trackStroke;
          cx.lineCap = capForShape(tokens.track.shape());
          cx.strokeStyle = colors.track;
          cx.beginPath();
          cx.arc(c, c, r, trackStart, trackStart.add(TWO_PI).sub(sweepRad).sub(gapApplied.mul(2)));
          cx.stroke();
        }
        cx.lineWidth = activeStroke;
        cx.lineCap = capForShape(tokens.activeIndicator.shape());
        cx.strokeStyle = colors.ink;
        cx.beginPath();
        cx.arc(c, c, r, startRad, startRad.add(sweepRad));
        cx.stroke();
      }}
    />
  );
}

/* ── linear · wavy ─────────────────────────────────────────────────────── */

function DeterminateWavyLinear(
  props: ImplProps & {
    value: number;
    height?: number;
    stop: boolean;
    amplitude?: number;
    wavelength?: number;
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>("progressIndicator", PROGRESS_TOKENS);
  // The wave phase (2π/s) and the amplitude envelope (timed on value
  // changes) are nodes; the vertices re-record when `value` changes.
  const phase = wavePhase();
  const env = amplitudeEnvelope(() => props.value);
  const height = () => props.height ?? tokens.linear.withWave.height();
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`w-full ${props.class ?? ""}`}
      style={{ height: height(), ...props.style }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens);
        const base = wavyLinearGeometry(
          height(),
          props.amplitude ?? tokens.linear.activeIndicator.wave.amplitude(),
          props.wavelength ?? tokens.linear.activeIndicator.wave.wavelength(),
          true,
        );
        const g = {
          ...base,
          stroke: Math.max(
            2,
            Math.min(tokens.linear.activeIndicator.thickness(), base.height - 2 * base.amplitude),
          ),
        };
        const trackStroke = Math.max(
          2,
          Math.min(tokens.linear.track.thickness(), base.height - 2 * base.amplitude),
        );
        const mid = g.height / 2;
        const seg = tokenLinearSegments(
          width,
          props.value,
          g.stroke,
          props.stop,
          tokens.linear.trackActiveIndicatorSpace(),
          tokens.linear.stopIndicator.size(),
          tokens.linear.stopIndicator.trailingSpace(),
        );
        const k = TWO_PI / g.wavelength;
        cx.lineJoin = "round";
        if (seg.frac < 1 && seg.trackStart < seg.barEnd - 0.5) {
          cx.lineCap = capForShape(tokens.track.shape());
          cx.lineWidth = trackStroke;
          cx.strokeStyle = colors.track;
          cx.beginPath();
          cx.moveTo(seg.trackStart, mid);
          cx.lineTo(seg.barEnd, mid);
          cx.stroke();
        }
        if (props.stop && seg.frac < 1) {
          cx.fillStyle = colors.stop;
          fillStopMarker(cx, seg.stopCenterX, mid, seg.stopRadius, tokens.stopIndicator.shape());
        }
        if (seg.frac > 0) {
          cx.lineCap = capForShape(tokens.activeIndicator.shape());
          cx.lineWidth = g.stroke;
          cx.strokeStyle = colors.ink;
          cx.beginPath();
          const steps = Math.max(8, Math.ceil((seg.activeEnd - seg.activeStart) / 2));
          const amp = env.mul(g.amplitude);
          for (let i = 0; i <= steps; i++) {
            const x = seg.activeStart + ((seg.activeEnd - seg.activeStart) * i) / steps;
            const y = sinNode(phase.mul(-TWO_PI).add(k * x)).mul(amp).add(mid);
            if (i === 0) {
              cx.moveTo(x, y);
            } else {
              cx.lineTo(x, y);
            }
          }
          cx.stroke();
        }
      }}
    />
  );
}

/** The indeterminate wavy linear: the SAME two-line choreography as the
 * flat form, each line a wave sampled at fixed fractional positions
 * between its node endpoints (the phase is anchored to absolute x, so the
 * shape travels through the moving segment at the official 1 λ/s).
 * Amplitude is constant (androidx) — the pre-rebuild breathing is gone. */
function IndeterminateWavyLinear(
  props: ImplProps & { height?: number; amplitude?: number; wavelength?: number },
) {
  const tokens = useCompTokens<ProgressTokenContract>("progressIndicator", PROGRESS_TOKENS);
  const motion = DATA.motion.linearIndeterminate;
  const l1 = motion.lines[0];
  const l2 = motion.lines[1];
  const head1 = linePositionNode({ delay: l1.headDelay, duration: l1.headDuration }, motion.cycle);
  const tail1 = linePositionNode({ delay: l1.tailDelay, duration: l1.tailDuration }, motion.cycle);
  const head2 = linePositionNode({ delay: l2.headDelay, duration: l2.headDuration }, motion.cycle);
  const tail2 = linePositionNode({ delay: l2.tailDelay, duration: l2.tailDuration }, motion.cycle);
  const phase = wavePhase();
  const height = () => props.height ?? tokens.linear.withWave.height();
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      class={`w-full ${props.class ?? ""}`}
      style={{ height: height(), ...props.style }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens);
        const base = wavyLinearGeometry(
          height(),
          props.amplitude ?? tokens.linear.activeIndicator.wave.amplitude(),
          props.wavelength ?? tokens.linear.indeterminate.activeIndicator.wave.wavelength(),
          false,
        );
        const g = {
          ...base,
          stroke: Math.max(
            2,
            Math.min(tokens.linear.activeIndicator.thickness(), base.height - 2 * base.amplitude),
          ),
        };
        const trackStroke = Math.max(
          2,
          Math.min(tokens.linear.track.thickness(), base.height - 2 * base.amplitude),
        );
        const mid = g.height / 2;
        const gapFraction = tokenLinearSegments(
          width,
          0,
          g.stroke,
          false,
          tokens.linear.trackActiveIndicatorSpace(),
          tokens.linear.stopIndicator.size(),
          tokens.linear.stopIndicator.trailingSpace(),
        ).gapFraction;
        const span = width - g.stroke; // barEnd − barStart
        const barStart = g.stroke / 2;
        const k = TWO_PI / g.wavelength;
        cx.lineJoin = "round";
        // The straight track segments (androidx splits the track around
        // the lines with the gap — the same node emulations as flat).
        const trackSeg = (from: AnimatedNode, to: AnimatedNode | number, gateNode: AnimatedNode) => {
          cx.lineCap = capForShape(tokens.track.shape());
          cx.lineWidth = trackStroke;
          cx.globalAlpha = gateNode.div(g.stroke);
          cx.strokeStyle = colors.track;
          cx.beginPath();
          cx.moveTo(atX(from, barStart, span), mid);
          if (typeof to === "number") {
            cx.lineTo(barStart + span * to, mid);
          } else {
            cx.lineTo(atX(to, barStart, span), mid);
          }
          cx.stroke();
          cx.globalAlpha = 1;
        };
        trackSeg(segmentStartAfter(head1, gapFraction), 1, collapseAfter(head1, gapFraction, g.stroke));
        // Line 1 as a wave: vertices at fixed fractions between the moving
        // endpoints; sin(k·x − 2π·phase) through the node tables.
        const waveLine = (tail: AnimatedNode, head: AnimatedNode) => {
          cx.lineCap = capForShape(tokens.activeIndicator.shape());
          cx.lineWidth = g.stroke;
          cx.strokeStyle = colors.ink;
          cx.beginPath();
          const steps = 24;
          for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            const x = tail
              .mul(span * (1 - f))
              .add(head.mul(span * f))
              .add(barStart);
            const y = sinNode(x.mul(k).sub(phase.mul(TWO_PI))).mul(g.amplitude).add(mid);
            if (i === 0) {
              cx.moveTo(x, y);
            } else {
              cx.lineTo(x, y);
            }
          }
          cx.stroke();
        };
        waveLine(tail1, head1);
        cx.lineCap = capForShape(tokens.track.shape());
        cx.lineWidth = trackStroke;
        cx.globalAlpha = segmentWidth(tail1, head2, gapFraction, g.stroke).div(g.stroke);
        cx.strokeStyle = colors.track;
        cx.beginPath();
        cx.moveTo(atX(segmentStartAfter(head2, gapFraction), barStart, span), mid);
        cx.lineTo(atX(segmentEndBefore(tail1, gapFraction), barStart, span), mid);
        cx.stroke();
        cx.globalAlpha = 1;
        waveLine(tail2, head2);
        cx.lineCap = capForShape(tokens.track.shape());
        cx.lineWidth = trackStroke;
        cx.globalAlpha = segmentWidth(tail2, null, gapFraction, g.stroke).div(g.stroke);
        cx.strokeStyle = colors.track;
        cx.beginPath();
        cx.moveTo(barStart, mid);
        cx.lineTo(atX(segmentEndBefore(tail2, gapFraction), barStart, span), mid);
        cx.stroke();
        cx.globalAlpha = 1;
      }}
    />
  );
}

/** A track-segment fraction → x (shared by the indeterminate forms). */
function atX(f: AnimatedNode, barStart: number, span: number): AnimatedNode {
  return f.mul(span).add(barStart);
}

/* ── circular · wavy ───────────────────────────────────────────────────── */

/** Samples per wave around the ring: 8 keeps the polyline smooth at any
 * wave count (all vertices evaluated natively). Shared by the determinate
 * ring's steps and the indeterminate arc's sample grid. */
const RING_SAMPLES_PER_WAVE = 8;

/** The indeterminate wavy-arc sample topology (pure; the draw and the
 * tests share this one spec): the ring splits into `samples`
 * single-sample stroked sub-paths (8 per wave — the closed-loop grid),
 * and the moving arc boundary fades over `fadeTurns` of arc length
 * (≈ 2.5 samples) through per-sample animated globalAlpha. */
export function wavyArcTopology(waves: number): {
  samples: number;
  samplesPerWave: number;
  fadeTurns: number;
} {
  const samples = Math.max(1, Math.round(waves)) * RING_SAMPLES_PER_WAVE;
  return { samples, samplesPerWave: RING_SAMPLES_PER_WAVE, fadeTurns: 2.5 / samples };
}

/** The per-sample visibility gate (pure spec of the draw's node chain —
 * the draw expresses exactly this as sub/div/interpolate on globalAlpha):
 * 0 when the sample sits beyond the arc end (`dTurns > progress`), 1 one
 * fade in, linear in between (the interpolate clamps both sides). The
 * gate rides globalAlpha, NOT stroke width: the web canvas IGNORES a
 * `lineWidth = 0` assignment (the Canvas2D spec keeps the previous
 * value), leaving a hairline — alpha 0 renders nothing on every engine. */
export function wavyArcGate(progress: number, dTurns: number, fadeTurns: number): number {
  return Math.min(1, Math.max(0, (progress - dTurns) / fadeTurns));
}

/** The indeterminate wavy ring: androidx's ROTATING WAVY ARC on the flat
 * ring's exact 6s values (shared indeterminateCycle — internal/
 * CircularWavyProgressModifiers.kt), zero JS per frame. The sample grid
 * is static; the ARC lives in the node math: each sample's arc-length
 * coordinate d_i = ((θ_i − rot) mod 2π)·r moves with the rotation, the
 * wave reads ARC LENGTH from the arc start (androidx anchor,
 * sin(waves·2π·d_i − 2π·phase) through the sine tables at the official
 * 1 λ/s), and per-sample visibility gates the sweep through ANIMATED
 * globalAlpha (wavyArcGate — alpha 0 renders nothing on every engine;
 * the linear form's zero-width trick is NOT portable to the web canvas,
 * which ignores a `lineWidth = 0` assignment and leaves a hairline).
 * Residue (JSON motion.wavy.circularIndeterminateTopology): the arc ends
 * FADE through the ~2.5-sample alpha gate instead of crisp round caps;
 * single-sample sub-paths meet in overlapping round caps (no joins,
 * sub-pixel bumps). No track unless `trackColor` is passed (then the
 * FLAT track arc, as androidx draws). */
function IndeterminateWavyRing(
  props: ImplProps & {
    size?: number;
    strokeWidth?: number;
    amplitude?: number;
    waves?: number;
    wavelength?: number;
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>("progressIndicator", PROGRESS_TOKENS);
  const cycle = indeterminateCycle();
  const phase = wavePhase();
  const geo = () =>
    wavyRingGeometry(
      props.size ?? tokens.circular.withWave.size(),
      props.strokeWidth ?? tokens.circular.activeIndicator.thickness(),
      props.amplitude ?? tokens.circular.activeIndicator.wave.amplitude(),
      props.waves,
      props.wavelength ?? tokens.circular.activeIndicator.wave.wavelength(),
    );
  const trackStroke = () => tokens.circular.track.thickness();
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens);
        const { strokeWidth, amplitude, waves, radius: r } = geo();
        const c = width / 2;
        const { samples, fadeTurns } = wavyArcTopology(waves);
        cx.lineCap = capForShape(tokens.activeIndicator.shape());
        cx.lineJoin = "round";
        // The arc start: 12 o'clock (0.75 turns) + the composed rotation,
        // in turns; negated once so every sample resolves
        // (θ_i − rot) mod 1 with a single static add.
        const negRotTurns = cycle.rotationDeg.div(360).add(0.75).mul(-1);
        if (props.trackColor !== undefined) {
          // androidx draws the (normally transparent) FLAT track behind
          // the wavy arc with the same gap sweep as the flat form.
          const size = geo().size;
          const rotRad = negRotTurns.mul(-TWO_PI);
          const sweepRad = cycle.progress.mul(TWO_PI);
          const gapRad =
            ((tokens.circular.trackActiveIndicatorSpace() + strokeWidth) / (Math.PI * size)) * TWO_PI;
          const gapApplied = cycle.progress.interpolate({
            inputRange: [0, gapRad / TWO_PI, 1],
            outputRange: [0, gapRad, gapRad],
          });
          const trackStart = rotRad.add(sweepRad).add(gapApplied);
          cx.lineWidth = trackStroke();
          cx.lineCap = capForShape(tokens.track.shape());
          cx.strokeStyle = colors.track;
          cx.beginPath();
          cx.arc(c, c, r, trackStart, trackStart.add(TWO_PI).sub(sweepRad).sub(gapApplied.mul(2)));
          cx.stroke();
        }
        // One node chain per sample: d_i in turns (moves with the arc),
        // the wave radius off the arc length, the xy vertex, the alpha
        // gate. The node chain mirrors the pure wavyArcGate spec above.
        const xs: AnimatedNode[] = [];
        const ys: AnimatedNode[] = [];
        const alphas: AnimatedNode[] = [];
        for (let i = 0; i < samples; i++) {
          const theta = (TWO_PI * i) / samples;
          const d = negRotTurns.add(i / samples).mod(1);
          const radial = sinTurns(d.mul(waves).sub(phase))
            .mul(amplitude)
            .add(r);
          xs.push(radial.mul(Math.cos(theta)).add(c));
          ys.push(radial.mul(Math.sin(theta)).add(c));
          alphas.push(
            cycle.progress
              .sub(d)
              .div(fadeTurns)
              .interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
          );
        }
        // Single-sample stroked sub-paths: adjacent ones share the vertex
        // and their round caps overlap into a continuous stroke wherever
        // their alphas agree (mid-arc); the boundary fades per sample.
        cx.lineWidth = strokeWidth;
        cx.strokeStyle = colors.ink;
        for (let i = 0; i < samples; i++) {
          const j = (i + 1) % samples;
          cx.globalAlpha = alphas[i];
          cx.beginPath();
          cx.moveTo(xs[i], ys[i]);
          cx.lineTo(xs[j], ys[j]);
          cx.stroke();
        }
        cx.globalAlpha = 1;
      }}
    />
  );
}

/** The determinate wavy arc: spans `value` from the top with the
 * amplitude envelope flatlining outside 0.1..0.95 (androidx
 * indicatorAmplitude), the 4dp-gap track behind, the wave traveling at
 * 1 λ/s. The wave number is waves/radius (exact closure for the derived
 * count). */
function DeterminateWavyRing(
  props: ImplProps & {
    value: number;
    size?: number;
    strokeWidth?: number;
    amplitude?: number;
    waves?: number;
    wavelength?: number;
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>("progressIndicator", PROGRESS_TOKENS);
  const phase = wavePhase();
  const env = amplitudeEnvelope(() => props.value);
  const geo = () =>
    wavyRingGeometry(
      props.size ?? tokens.circular.withWave.size(),
      props.strokeWidth ?? tokens.circular.activeIndicator.thickness(),
      props.amplitude ?? tokens.circular.activeIndicator.wave.amplitude(),
      props.waves,
      props.wavelength ?? tokens.circular.activeIndicator.wave.wavelength(),
    );
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx) => {
        const colors = drawColors(props, tokens);
        const { strokeWidth, amplitude, waves, radius: r } = geo();
        const size = geo().size;
        const frac = clamp01(props.value);
        const c = size / 2;
        cx.lineWidth = strokeWidth;
        cx.lineCap = capForShape(tokens.activeIndicator.shape());
        cx.lineJoin = "round";
        const arc = tokenCircularArc(
          size,
          props.value,
          strokeWidth,
          tokens.circular.trackActiveIndicatorSpace(),
        );
        const rad = Math.PI / 180;
        if (arc.trackSweepDeg > 0.5) {
          cx.lineWidth = tokens.circular.track.thickness();
          cx.lineCap = capForShape(tokens.track.shape());
          cx.strokeStyle = colors.track;
          cx.beginPath();
          cx.arc(c, c, r, arc.trackStartDeg * rad, (arc.trackStartDeg + arc.trackSweepDeg) * rad);
          cx.stroke();
        }
        if (frac > 0) {
          const sweep = frac * TWO_PI;
          const steps = Math.max(8, waves * RING_SAMPLES_PER_WAVE);
          const amp = env.mul(amplitude);
          const k = waves / r;
          cx.strokeStyle = colors.ink;
          cx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            const theta = -Math.PI / 2 + sweep * f;
            const arcLen = sweep * r * f;
            const radial = sinNode(phase.mul(-TWO_PI).add(k * arcLen)).mul(amp).add(r);
            const x = radial.mul(Math.cos(theta)).add(c);
            const y = radial.mul(Math.sin(theta)).add(c);
            if (i === 0) {
              cx.moveTo(x, y);
            } else {
              cx.lineTo(x, y);
            }
          }
          cx.stroke();
        }
      }}
    />
  );
}
