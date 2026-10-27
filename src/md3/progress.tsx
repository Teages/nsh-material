/**
 * MD3 progress indicators — linear and circular, determinate and
 * indeterminate (material-3 component-catalog.md §Progress Indicator), plus
 * the M3 Expressive wavy indicators: the linear WavyLinearProgress bar and
 * the circular CircularWavyProgress ring.
 *
 * Both indicators draw on a `<Canvas>`: the track is a full-width/full-circle
 * stroke in `md-surface-container-highest` and the active indicator is a
 * `md-primary` stroke starting at the top (-90°) / left. On
 * `CircularProgress` both colors can be overridden per instance with
 * `color` (arc) and `trackColor` (track) — when left out, the reactive
 * theme tokens above apply. Determinate redraws
 * natively when `value` (0..1) or the theme changes; the canvas exposes
 * `role="progressbar"` with the percentage for assistive technologies.
 *
 * Indeterminate approximations (per plan; the full MD3 two-phase dash/dwell
 * cycle is out of scope):
 * - linear — a 30%-of-width rounded bar sweeps left→right over the track
 *   (one-way loop, linear, 1.8 s), driven by an animated value the canvas
 *   reads while drawing (canvas.md §Driving drawings with animated values) —
 *   no JS per frame;
 * - circular — a 270° arc rotates a full turn (linear, 1.4 s) the same way;
 * - circular wavy — the wave's phase travels around the ring on the shared
 *   seamless 2.4 s cycle while the amplitude breathes (CircularWavyProgress
 *   below); the determinate-arc form (`indeterminate={false}`) is static.
 *
 * WavyLinearProgress is the Expressive companion to the straight linear
 * indicator (keep using LinearProgress for the standard 4 pt bar and for any
 * determinate value — the linear wavy form is indeterminate only). Its wave
 * travels left→right while the amplitude breathes with an eased pulse — the
 * flattens-and-swells signature of M3 Expressive.
 *
 * CircularWavyProgress wraps the same idea around a ring: the stroke follows
 * r(θ) = R + amplitude·sin(waves·θ + φ) — a closed wavy path with round
 * joins over the straight circular track — while φ advances two 2π turns per
 * the shared seamless cycle and the amplitude breathes with the same eased
 * envelope. Indeterminate by default: like LoadingIndicator, the wavy loop
 * promises no value, so it sets no `progressbar` role and announces only its
 * label. `indeterminate={false}` renders a determinate arc that spans
 * `value` with the wave frozen at full amplitude — an approximation, since
 * the official determinate form was never fetched (see DOCUMENTED
 * APPROXIMATION below).
 *
 * INVALID INPUT POLICY (CircularWavyProgress): `size`, `strokeWidth`,
 * `amplitude` and `waves` follow the same discipline — defaults for
 * NaN/±Infinity (48 / 4 / 2.5 / 7), drawable clamps otherwise:
 * - size        → clamped to [12, 400];
 * - strokeWidth → clamped to [1, size/4];
 * - amplitude   → clamped to [0.5, size/4 − strokeWidth/4];
 * - waves       → clamped to 3..24, fractional counts rounded.
 * The base radius is derived, never given: R = size/2 − strokeWidth/2 −
 * amplitude, so a crest (+ amplitude, plus half the stroke) exactly reaches
 * the canvas edge while a valley (− amplitude) never crosses the center.
 *
 * INVALID INPUT POLICY (WavyLinearProgress): `height`, `amplitude` and
 * `wavelength` must be drawable numbers. NaN/±Infinity → the documented
 * defaults (8 / 2.5 / 16); finite values are clamped into drawable ranges —
 * height to ≥ 4 (the straight bar's own minimum), amplitude to
 * [0.5, height/2 − 1] (a visible wave that always fits: the stroke is
 * min(4, h − 2·amp), which needs h − 2·amp ≥ 2, and 2·amp ≤ h − 2
 * guarantees it), wavelength to [8, 400] (a crest spacing the 2-pt wave
 * sampler can represent, and never a division by zero in k = 2π/λ).
 * The determinate/straight indicators are unchanged: they draw fine at any
 * finite height and stay ungoverned.
 *
 * DOCUMENTED APPROXIMATION: the official `LinearWavyProgressIndicator` and
 * `CircularWavyProgressIndicator` API pages were never fetched. Only their
 * presence in the live Compose package summary is verified
 * (docs/expressive-matrix.md §Sources, presence list); the behavior and
 * every default here — the bar's 8 pt height, 2.5 pt amplitude, 16 pt
 * wavelength and pacing, and the ring's 48 pt size, 7 waves, 2.5 pt
 * amplitude, 4 pt stroke and pacing — are modeled on announcement-level
 * M3 Expressive material, not on a fetched spec page.
 */

import { Canvas, cleanup, createAnimatedValue, token } from "nsh";

export type LinearProgressProps = {
  /** Progress from 0 to 1; leave out for the indeterminate animation. */
  value?: number;
  /** Track thickness in points (default 4). */
  height?: number;
  testID?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

export type CircularProgressProps = {
  /** Progress from 0 to 1; leave out for the indeterminate animation. */
  value?: number;
  /** Rendered square edge in points (default 48). */
  size?: number;
  /** Stroke thickness in points (default 4). */
  strokeWidth?: number;
  /** Arc color, for both the determinate and the indeterminate indicator;
   * defaults to the theme-reactive `md-primary` token. */
  color?: string;
  /** Track color (hidden at full progress); defaults to the theme-reactive
   * `md-surface-container-highest` token. */
  trackColor?: string;
  testID?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

export function LinearProgress(props: LinearProgressProps) {
  return (
    <>
      {props.value === undefined ? (
        <IndeterminateLinear
          height={props.height ?? 4}
          testID={props.testID}
          class={props.class}
          style={props.style}
        />
      ) : (
        <DeterminateLinear
          value={props.value}
          height={props.height ?? 4}
          testID={props.testID}
          class={props.class}
          style={props.style}
        />
      )}
    </>
  );
}

export function CircularProgress(props: CircularProgressProps) {
  return (
    <>
      {props.value === undefined ? (
        <IndeterminateRing
          size={props.size ?? 48}
          strokeWidth={props.strokeWidth ?? 4}
          color={props.color}
          trackColor={props.trackColor}
          testID={props.testID}
          class={props.class}
          style={props.style}
        />
      ) : (
        <DeterminateRing
          value={props.value}
          size={props.size ?? 48}
          strokeWidth={props.strokeWidth ?? 4}
          color={props.color}
          trackColor={props.trackColor}
          testID={props.testID}
          class={props.class}
          style={props.style}
        />
      )}
    </>
  );
}

/** Shared props of the four internal implementations. The ring colors are
 * `undefined` for the linear indicators, which always draw the tokens. */
type ImplProps = {
  color?: string;
  trackColor?: string;
  testID?: string;
  class?: string;
  style?: any;
};

/** Clamps a progress value to 0..1. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Clamps one wavy-geometry prop into its drawable range (the invalid-input
 * policy in the header): `undefined` and non-finite values (NaN / ±Infinity)
 * take the documented default; finite values are clamped to [min, max]. */
function clampWavy(value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

const TWO_PI = Math.PI * 2;

/** One wavy cycle in ms: the wave travels exactly two wavelengths while the
 * amplitude breathes flat→full→flat→full→flat. Both motions return to their
 * start values, so the infinite loop is seamless. */
const WAVY_CYCLE_MS = 2400;

/** Samples per cycle for the interpolated tables below (≥32 per sine turn
 * keeps the linear-interpolation error under ~0.5% of the amplitude). */
const WAVY_TABLE_STEPS = 64;

const WAVY_INPUT: number[] = Array.from(
  { length: WAVY_TABLE_STEPS + 1 },
  (_, i) => i / WAVY_TABLE_STEPS,
);
/** cos/sin of the wave phase (two full 2π turns per cycle). sin(kx − φ) is
 * split with the identity sin(kx)cosφ − cos(kx)sinφ so the whole wave is
 * three interpolated nodes plus constant per-vertex coefficients — no sine
 * of an animated node is ever needed. */
const WAVY_COS = WAVY_INPUT.map((s) => Math.cos(2 * TWO_PI * s));
const WAVY_SIN = WAVY_INPUT.map((s) => Math.sin(2 * TWO_PI * s));
/** Amplitude envelope sin²(2πs): an eased pulse, 0 at s = 0, ½, 1. */
const WAVY_ENVELOPE = WAVY_INPUT.map((s) => Math.sin(2 * Math.PI * s) ** 2);

export type WavyLinearProgressProps = {
  /** Full drawn height in points (default 8 — intentionally taller than the
   * straight bar's 4 so the wave has room to bulge; a documented divergence).
   * NaN/±Infinity → default; finite values < 4 → 4. */
  height?: number;
  /** Wave color; defaults to the theme-reactive `md-primary` token. */
  color?: string;
  /** Track color; defaults to the theme-reactive
   * `md-surface-container-highest` token. */
  trackColor?: string;
  /** Wave height above/below the centerline in points (default 2.5).
   * NaN/±Infinity → default; otherwise clamped to [0.5, height/2 − 1] so
   * the wave always fits the bar. */
  amplitude?: number;
  /** Distance between wave crests in points (default 16). NaN/±Infinity →
   * default; otherwise clamped to [8, 400]. */
  wavelength?: number;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

export function WavyLinearProgress(props: WavyLinearProgressProps) {
  // The single driver: 0 → 1 over one seamless cycle. The canvas derives the
  // traveling phase, the eased amplitude envelope and both phase quadratures
  // from it by table interpolation — zero JS per frame.
  const cycle = createAnimatedValue(0);
  void cycle.keyframes([0, 1], {
    duration: WAVY_CYCLE_MS,
    easing: "linear",
    iterations: "infinite",
  });
  // The infinite loop must not outlive the indicator.
  cleanup(() => void cycle.stop());

  // Reactive closures so later prop changes re-shape the canvas. All three
  // pass the invalid-input policy in the header: defaults for NaN/±Infinity,
  // drawable clamps otherwise (never a degenerate wave or a zero division).
  const height = () => clampWavy(props.height, 8, 4, Number.POSITIVE_INFINITY);
  const amplitude = () => clampWavy(props.amplitude, 2.5, 0.5, height() / 2 - 1);
  const wavelength = () => clampWavy(props.wavelength, 16, 8, 400);

  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      class={`w-full ${props.class ?? ""}`}
      style={{ height: height(), ...props.style }}
      draw={(cx, { width }) => {
        const h = height();
        const mid = h / 2;
        // The guard guarantees 0.5 ≤ amp ≤ h/2 − 1, so the stroke
        // min(4, h − 2·amp) stays ≥ 2 pt and the bulging wave (plus half
        // the stroke) never leaves the canvas.
        const amp = amplitude();
        const stroke = Math.max(2, Math.min(4, h - 2 * amp));
        const capR = stroke / 2;
        const x0 = capR;
        const x1 = Math.max(x0, width - capR); // keep the round caps in-bounds
        cx.lineWidth = stroke;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        // Straight track along the centerline, as on the straight indicator.
        cx.strokeStyle = props.trackColor ?? token("md-surface-container-highest");
        cx.beginPath();
        cx.moveTo(x0, mid);
        cx.lineTo(x1, mid);
        cx.stroke();
        // Wave: phase advances two 2π turns per cycle (two wavelengths).
        const cosPhi = cycle.interpolate({ inputRange: WAVY_INPUT, outputRange: WAVY_COS });
        const sinPhi = cycle.interpolate({ inputRange: WAVY_INPUT, outputRange: WAVY_SIN });
        const envelope = cycle.interpolate({
          inputRange: WAVY_INPUT,
          outputRange: WAVY_ENVELOPE,
        });
        const k = TWO_PI / wavelength();
        cx.strokeStyle = props.color ?? token("md-primary");
        cx.beginPath();
        // Sample points every ~2 pt (record-time only; the canvas re-records
        // on resize), then run a quadratic through the midpoints so the
        // polyline reads as a smooth wave.
        const steps = Math.max(16, Math.ceil((x1 - x0) / 2));
        const xs: number[] = [];
        const ys: any[] = [];
        for (let i = 0; i <= steps; i++) {
          const x = x0 + ((x1 - x0) * i) / steps;
          const a = k * x; // constant per vertex: sin a, cos a fold into nodes
          xs.push(x);
          ys.push(
            cosPhi
              .mul(Math.sin(a))
              .sub(sinPhi.mul(Math.cos(a))) // = sin(kx − φ)
              .mul(envelope) // eased 0↔amp pulse
              .mul(amp)
              .add(mid),
          );
        }
        cx.moveTo(xs[0], ys[0]);
        for (let i = 1; i < steps; i++) {
          cx.quadraticCurveTo(
            xs[i],
            ys[i],
            (xs[i] + xs[i + 1]) / 2,
            ys[i].add(ys[i + 1]).div(2),
          );
        }
        cx.lineTo(xs[steps], ys[steps]);
        cx.stroke();
      }}
    />
  );
}

export type CircularWavyProgressProps = {
  /** Rendered square edge in points — the ring's outer diameter (default
   * 48). NaN/±Infinity → default; finite values clamped to [12, 400]. */
  size?: number;
  /** Wave color; defaults to the theme-reactive `md-primary` token. */
  color?: string;
  /** Track color; defaults to the theme-reactive
   * `md-surface-container-highest` token. */
  trackColor?: string;
  /** Radial wave depth above/below the base radius in points (default 2.5).
   * NaN/±Infinity → default; otherwise clamped to
   * [0.5, size/4 − strokeWidth/4] so a crest fits the canvas and a valley
   * never reaches the center. */
  amplitude?: number;
  /** Wave count around the ring (default 7). NaN/±Infinity → default;
   * otherwise clamped to 3..24 (fractional counts round to the nearest
   * whole wave). */
  waves?: number;
  /** Stroke thickness in points (default 4). NaN/±Infinity → default;
   * otherwise clamped to [1, size/4]. */
  strokeWidth?: number;
  /** Leave true (the default) for the looping wavy ring — the wavy family
   * is indeterminate first. `false` renders a determinate arc that spans
   * `value` (0..1) with the wave frozen at full amplitude; a documented
   * approximation, since the official determinate form was never fetched. */
  indeterminate?: boolean;
  /** Determinate progress from 0 to 1; only used when `indeterminate` is
   * false. */
  value?: number;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"). The
   * indeterminate loop sets no role — it promises no value, exactly like
   * LoadingIndicator; the determinate form is a `progressbar` reporting the
   * percentage. */
  accessibilityLabel?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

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
          color={props.color}
          trackColor={props.trackColor}
          testID={props.testID}
          class={props.class}
          style={props.style}
        />
      ) : (
        <IndeterminateWavyRing
          size={props.size}
          strokeWidth={props.strokeWidth}
          amplitude={props.amplitude}
          waves={props.waves}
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

/** Internal wavy-ring props: the four geometry props stay raw (possibly
 * undefined) so the internals can apply the guard policy reactively. */
type WavyRingProps = ImplProps & {
  size?: number;
  strokeWidth?: number;
  amplitude?: number;
  waves?: number;
};

/** Samples per wave around the ring: 8 keeps the midpoint-quadratic
 * polyline smooth at any wave count (7 waves → 56 vertices, 24 → 192, all
 * evaluated natively per frame). */
const RING_SAMPLES_PER_WAVE = 8;

/** CircularWavyProgress guard policy (the header's INVALID INPUT POLICY):
 * resolves the four wavy-ring props into drawable geometry. NaN/±Infinity
 * take the defaults (48 / 4 / 2.5 / 7); finite values are clamped — size to
 * [12, 400], strokeWidth to [1, size/4], amplitude to
 * [0.5, size/4 − strokeWidth/4], waves to an integer 3..24. The base radius
 * is derived, never given: R = size/2 − strokeWidth/2 − amplitude, so a
 * crest (+ amplitude, plus half the stroke) exactly reaches the canvas edge
 * while a valley (− amplitude) never crosses the center. */
function wavyRingGeometry(
  size?: number,
  strokeWidth?: number,
  amplitude?: number,
  waves?: number,
) {
  const s = clampWavy(size, 48, 12, 400);
  const stroke = clampWavy(strokeWidth, 4, 1, s / 4);
  const amp = clampWavy(amplitude, 2.5, 0.5, s / 4 - stroke / 4);
  return {
    size: s,
    strokeWidth: stroke,
    amplitude: amp,
    waves: Math.round(clampWavy(waves, 7, 3, 24)),
    radius: s / 2 - stroke / 2 - amp,
  };
}

function IndeterminateWavyRing(props: WavyRingProps & { accessibilityLabel?: string }) {
  // The same seamless driver as WavyLinearProgress: 0 → 1 over one cycle;
  // the canvas derives the wave phase (two 2π turns) and the eased amplitude
  // envelope from it by table interpolation — zero JS per frame.
  const cycle = createAnimatedValue(0);
  void cycle.keyframes([0, 1], {
    duration: WAVY_CYCLE_MS,
    easing: "linear",
    iterations: "infinite",
  });
  // The infinite loop must not outlive the indicator.
  cleanup(() => void cycle.stop());

  // Reactive closures so later prop changes re-shape the canvas (guards in
  // wavyRingGeometry, header policy).
  const geo = () =>
    wavyRingGeometry(props.size, props.strokeWidth, props.amplitude, props.waves);

  return (
    <Canvas
      testID={props.testID}
      // No progressbar role: the wavy loop promises no value, exactly like
      // LoadingIndicator — only the label is announced.
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx, { width }) => {
        const { strokeWidth, amplitude, waves, radius: r } = geo();
        const c = width / 2;
        cx.lineWidth = strokeWidth;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        // Straight circular track underneath (as on the straight ring).
        cx.strokeStyle = props.trackColor ?? token("md-surface-container-highest");
        cx.beginPath();
        cx.arc(c, c, r, 0, TWO_PI);
        cx.stroke();
        // Phase quadratures + envelope, shared by every vertex (the tables
        // from WavyLinearProgress).
        const cosPhi = cycle.interpolate({ inputRange: WAVY_INPUT, outputRange: WAVY_COS });
        const sinPhi = cycle.interpolate({ inputRange: WAVY_INPUT, outputRange: WAVY_SIN });
        const envelope = cycle.interpolate({
          inputRange: WAVY_INPUT,
          outputRange: WAVY_ENVELOPE,
        });
        // r(θ) = r + amplitude·envelope·sin(waves·θ + φ). The identity
        // sin(waves·θ + φ) = sin(waves·θ)cosφ − cos(waves·θ)sinφ folds the
        // per-vertex sine/cosine into record-time constants, leaving only
        // the three shared phase/envelope nodes to evaluate per frame.
        const n = waves * RING_SAMPLES_PER_WAVE;
        const xs: any[] = [];
        const ys: any[] = [];
        for (let i = 0; i < n; i++) {
          const theta = (TWO_PI * i) / n;
          const radial = envelope
            .mul(
              cosPhi
                .mul(Math.sin(waves * theta))
                .sub(sinPhi.mul(Math.cos(waves * theta))),
            )
            .mul(amplitude)
            .add(r);
          xs.push(radial.mul(Math.cos(theta)).add(c));
          ys.push(radial.mul(Math.sin(theta)).add(c));
        }
        // Midpoint quadratics close the loop seamlessly: the last curve's
        // endpoint is mid(vertex n−1, vertex 0), the moveTo point.
        const midX = (i: number, j: number) => xs[i].add(xs[j]).div(2);
        const midY = (i: number, j: number) => ys[i].add(ys[j]).div(2);
        cx.strokeStyle = props.color ?? token("md-primary");
        cx.beginPath();
        cx.moveTo(midX(n - 1, 0), midY(n - 1, 0));
        for (let i = 0; i < n; i++) {
          cx.quadraticCurveTo(xs[i], ys[i], midX(i, (i + 1) % n), midY(i, (i + 1) % n));
        }
        cx.closePath();
        cx.stroke();
      }}
    />
  );
}

function DeterminateWavyRing(props: WavyRingProps & { value: number }) {
  // Reactive closures, same as the indeterminate ring; a determinate draw
  // creates no animation loop, so there is nothing to clean up.
  const geo = () =>
    wavyRingGeometry(props.size, props.strokeWidth, props.amplitude, props.waves);
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx, { width }) => {
        const { strokeWidth, amplitude, waves, radius: r } = geo();
        const c = width / 2;
        const frac = clamp01(props.value);
        cx.lineWidth = strokeWidth;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        if (frac < 1) {
          cx.strokeStyle = props.trackColor ?? token("md-surface-container-highest");
          cx.beginPath();
          cx.arc(c, c, r, 0, TWO_PI);
          cx.stroke();
        }
        if (frac > 0) {
          // Documented approximation: the wave is frozen at full amplitude
          // (the official determinate form was never fetched) and the arc
          // spans `value` from the top, clockwise — like DeterminateRing.
          const sweep = frac * TWO_PI;
          const steps = Math.max(8, Math.round(waves * RING_SAMPLES_PER_WAVE * frac));
          const xs: number[] = [];
          const ys: number[] = [];
          for (let i = 0; i <= steps; i++) {
            const theta = -Math.PI / 2 + (sweep * i) / steps;
            const radial = r + amplitude * Math.sin(waves * theta);
            xs.push(c + radial * Math.cos(theta));
            ys.push(c + radial * Math.sin(theta));
          }
          cx.strokeStyle = props.color ?? token("md-primary");
          cx.beginPath();
          cx.moveTo(xs[0], ys[0]);
          for (let i = 1; i < steps; i++) {
            cx.quadraticCurveTo(
              xs[i],
              ys[i],
              (xs[i] + xs[i + 1]) / 2,
              (ys[i] + ys[i + 1]) / 2,
            );
          }
          cx.lineTo(xs[steps], ys[steps]);
          cx.stroke();
        }
      }}
    />
  );
}

function DeterminateLinear(
  props: ImplProps & { value: number; height: number },
) {
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`w-full ${props.class ?? ""}`}
      style={{ height: props.height, ...props.style }}
      draw={(cx, { width }) => {
        const h = props.height;
        const r = h / 2;
        const frac = clamp01(props.value);
        cx.lineWidth = h;
        cx.lineCap = "round";
        if (frac < 1) {
          cx.strokeStyle = token("md-surface-container-highest");
          cx.beginPath();
          cx.moveTo(r, r);
          cx.lineTo(width - r, r);
          cx.stroke();
        }
        if (frac > 0) {
          cx.strokeStyle = token("md-primary");
          cx.beginPath();
          cx.moveTo(r, r);
          cx.lineTo(r + (width - 2 * r) * frac, r);
          cx.stroke();
        }
      }}
    />
  );
}

function IndeterminateLinear(props: ImplProps & { height: number }) {
  // 0..1 across one sweep; the canvas evaluates the derived node per frame.
  const sweep = createAnimatedValue(0);
  void sweep.keyframes([0, 1], { duration: 1800, easing: "linear", iterations: "infinite" });
  // The infinite loop must not outlive the indicator.
  cleanup(() => void sweep.stop());
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      class={`w-full ${props.class ?? ""}`}
      style={{ height: props.height, ...props.style }}
      draw={(cx, { width }) => {
        const h = props.height;
        const r = h / 2;
        cx.lineWidth = h;
        cx.lineCap = "round";
        cx.strokeStyle = token("md-surface-container-highest");
        cx.beginPath();
        cx.moveTo(r, r);
        cx.lineTo(width - r, r);
        cx.stroke();
        // The bar (with its round caps) starts fully left of the track and
        // exits fully right of it before the loop restarts.
        const len = Math.max(width * 0.3, 2 * h);
        const x = sweep.mul(width + 2 * h + len).sub(len + h);
        cx.strokeStyle = token("md-primary");
        cx.beginPath();
        cx.moveTo(x, r);
        cx.lineTo(x.add(len), r);
        cx.stroke();
      }}
    />
  );
}

function DeterminateRing(props: ImplProps & { value: number; size: number; strokeWidth: number }) {
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: props.size, height: props.size, ...props.style }}
      draw={(cx, { width }) => {
        const c = width / 2;
        const r = Math.max(0, c - props.strokeWidth / 2);
        const frac = clamp01(props.value);
        cx.lineWidth = props.strokeWidth;
        cx.lineCap = "round";
        if (frac < 1) {
          cx.strokeStyle = props.trackColor ?? token("md-surface-container-highest");
          cx.beginPath();
          cx.arc(c, c, r, 0, Math.PI * 2);
          cx.stroke();
        }
        if (frac > 0) {
          // Starts at the top and sweeps clockwise.
          cx.strokeStyle = props.color ?? token("md-primary");
          cx.beginPath();
          cx.arc(c, c, r, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
          cx.stroke();
        }
      }}
    />
  );
}

function IndeterminateRing(props: ImplProps & { size: number; strokeWidth: number }) {
  // The rotation is a node the canvas reads while drawing, so the arc spins
  // natively without re-recording the drawing or running any JS per frame.
  const rotation = createAnimatedValue(0);
  void rotation.keyframes([0, 360], { duration: 1400, easing: "linear", iterations: "infinite" });
  // The infinite loop must not outlive the indicator.
  cleanup(() => void rotation.stop());
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: props.size, height: props.size, ...props.style }}
      draw={(cx, { width }) => {
        const c = width / 2;
        const r = Math.max(0, c - props.strokeWidth / 2);
        cx.lineWidth = props.strokeWidth;
        cx.lineCap = "round";
        cx.strokeStyle = props.trackColor ?? token("md-surface-container-highest");
        cx.beginPath();
        cx.arc(c, c, r, 0, Math.PI * 2);
        cx.stroke();
        const start = rotation.mul(Math.PI / 180).sub(Math.PI / 2);
        cx.strokeStyle = props.color ?? token("md-primary");
        cx.beginPath();
        cx.arc(c, c, r, start, start.add((270 * Math.PI) / 180));
        cx.stroke();
      }}
    />
  );
}
