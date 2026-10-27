/**
 * MD3 Expressive loading indicators — the shape-morphing `LoadingIndicator`
 * and its `ContainedLoadingIndicator` wrapper. Indeterminate only: the
 * official component has no determinate form (a determinate progress state
 * belongs on Linear/CircularProgress, see progress.tsx).
 *
 * Spec (fetched live during the Expressive phase — see
 * docs/expressive-matrix.md §Communication, rows LoadingIndicator /
 * ContainedLoadingIndicator):
 * - developer.android.com/reference/kotlin/androidx/compose/material3/
 *   LoadingIndicator.composable — signature `(modifier, color, polygons =
 *   LoadingIndicatorDefaults.IndeterminateIndicatorPolygons)`; doc text:
 *   "This version of the loading indicator animates and morphs between
 *   various shapes as long as the loading indicator is visible."
 * - .../ContainedLoadingIndicator.composable — same morph inside a
 *   `containerShape` filled with `containerColor` (plus track color).
 *
 * DOCUMENTED APPROXIMATIONS (exact official values are not public — same
 * policy as motion.ts, noted in the matrix's APPROXIMATE boundary):
 * - Polygon set: Compose's default `RoundedPolygon` list is internal to
 *   `LoadingIndicatorDefaults`, so this file defines its own four closed
 *   shapes sampled at 15° steps on the unit circle (24 vertices, all
 *   normalized to max radius 1): a circle, a 4-point soft star, a rounded
 *   square (superellipse squircle) and a 6-point soft star. All shapes
 *   share the vertex angles, so a morph is a pure radius interpolation and
 *   can never self-intersect.
 * - Rounding: true RoundedPolygon corner radii are unavailable, so the
 *   path is filled AND stroked with `lineJoin: "round"`; the stroke's
 *   half-width rounds every corner (and swells the outline by that much,
 *   which the draw radius accounts for).
 * - Pacing + rotation: one animated value sweeps 0 → shape count, linear,
 *   `DURATION.extraLong4` (1 s) per morph → a ~4 s cycle, while the form
 *   makes exactly one full turn per cycle (90° per morph). Compose's
 *   exact duration and easing are not in the fetched docs.
 * - Contained variant: fixed circle container (`rounded-md-full` — the
 *   `containerShape` parameter is not exposed), 3 pt track ring drawn as a
 *   border, inner indicator at half the container size; colors map to the
 *   reactive tokens `md-primary-container` / `md-surface-container-highest`.
 * - Accessibility: the official composable declares no semantics, so no
 *   `role` is set (`progressbar` would promise a determinate value); a
 *   plain `accessibilityLabel` (default "Loading") sits on the canvas view.
 */

import { Canvas, cleanup, createAnimatedValue, token, View } from "nsh";
import { DURATION } from "./motion";

export type LoadingIndicatorProps = {
  /** Rendered square edge in points (default 40). */
  size?: number;
  /** Fill color; defaults to the theme-reactive `md-primary` token. */
  color?: string;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"). The official
   * component has no semantics; no role is set on purpose (see header). */
  accessibilityLabel?: string;
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string;
  style?: any;
};

export type ContainedLoadingIndicatorProps = {
  /** Rendered square edge of the container in points (default 56). */
  size?: number;
  /** Morphing shape color; defaults to the theme-reactive `md-primary`
   * token (the official `indicatorColor`). */
  color?: string;
  /** Container fill; defaults to the theme-reactive `md-primary-container`
   * token (the official `containerColor`). */
  containerColor?: string;
  /** Track ring around the container; defaults to the theme-reactive
   * `md-surface-container-highest` token (the official `trackColor`). */
  trackColor?: string;
  testID?: string;
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string;
  /** Extra classes, merged after the container's own (later classes win). */
  class?: string;
  style?: any;
};

/** Vertices per shape (a 24-gon is visually a circle: ≤0.9% radius error). */
const VERTEX_COUNT = 24;
const TWO_PI = Math.PI * 2;

/** Radius at each vertex angle, normalized so the maximum is 1. */
type Shape = readonly number[];

/** A soft k-point star: radius swings between `valley` and 1, peaking every
 * `360 / petals` degrees; `sharpness` (an exponent) rounds the tips. */
function star(petals: number, valley: number, sharpness: number): Shape {
  const radii: number[] = [];
  for (let i = 0; i < VERTEX_COUNT; i++) {
    const theta = (i / VERTEX_COUNT) * TWO_PI;
    const pulse = Math.pow((1 + Math.cos(petals * theta)) / 2, sharpness);
    radii.push(valley + (1 - valley) * pulse);
  }
  return radii;
}

/** Rounded square: superellipse |cos θ|^4 + |sin θ|^4 raised to −¼, with
 * corners on the diagonals, normalized to the unit circle. */
function squircle(): Shape {
  const radii: number[] = [];
  let max = 0;
  for (let i = 0; i < VERTEX_COUNT; i++) {
    const theta = (i / VERTEX_COUNT) * TWO_PI;
    const r = Math.pow(
      Math.pow(Math.abs(Math.cos(theta)), 4) + Math.pow(Math.abs(Math.sin(theta)), 4),
      -0.25,
    );
    radii.push(r);
    if (r > max) max = r;
  }
  return radii.map((r) => r / max);
}

/** The morph cycle, in draw order (wraps back to the circle). */
const RADII: readonly Shape[] = [
  Array.from({ length: VERTEX_COUNT }, () => 1), // circle
  star(4, 0.55, 1.4), // 4-point soft star
  squircle(), // rounded square
  star(6, 0.68, 1.2), // 6-point soft star
];

type Vertex = readonly [x: number, y: number];

function toVertices(radii: Shape): readonly Vertex[] {
  return radii.map((r, i) => {
    const theta = (i / VERTEX_COUNT) * TWO_PI;
    return [r * Math.cos(theta), r * Math.sin(theta)] as const;
  });
}

const SHAPES = RADII.map(toVertices);
const SHAPE_COUNT = SHAPES.length; // also the number of morphs per cycle

/** Keyframe timeline: one segment per shape, wrapping to shape 0. */
const MORPH_INPUT: number[] = Array.from({ length: SHAPE_COUNT + 1 }, (_, i) => i);

/** Per-vertex interpolate output ranges: shape 0..n−1, then shape 0 again
 * so the loop closes seamlessly at the wrap. */
const X_OUTPUTS: number[][] = SHAPES[0].map((_, v) =>
  SHAPES.map((s) => s[v][0]).concat(SHAPES[0][v][0]),
);
const Y_OUTPUTS: number[][] = SHAPES[0].map((_, v) =>
  SHAPES.map((s) => s[v][1]).concat(SHAPES[0][v][1]),
);

/** One morph lasts the expressive extra-long duration (1 s) → a ~4 s cycle. */
const MORPH_PERIOD = DURATION.extraLong4 * SHAPE_COUNT;

/** Corner rounding, as a fraction of the indicator's size. Half of it is
 * the stroke width, so the round line join carves corners of this radius. */
const CORNER_FRACTION = 0.075;

/** Track ring thickness of the contained indicator, in points. */
const TRACK_WIDTH = 3;

export function LoadingIndicator(props: LoadingIndicatorProps) {
  // One timeline drives everything: 0 → SHAPE_COUNT, linear, looping. The
  // canvas interpolates every vertex through it and spins the shape with
  // it, so the animation runs natively with no JS per frame (canvas.md
  // §Driving drawings with animated values).
  const morph = createAnimatedValue(0);
  void morph.keyframes([0, SHAPE_COUNT], {
    duration: MORPH_PERIOD,
    easing: "linear",
    iterations: "infinite",
  });
  // The loop must not outlive the indicator (progress.tsx also stops its
  // loops on unmount; the explicit stop keeps the cleanup local and clear).
  cleanup(() => void morph.stop());

  // Reactive: a closure so a later `size` change resizes the canvas (a
  // captured const would keep the first size forever).
  const size = () => props.size ?? 40;

  return (
    <Canvas
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Loading"}
      class={`shrink-0 ${props.class ?? ""}`}
      style={{ width: size(), height: size(), ...props.style }}
      draw={(cx, { width }) => {
        const center = width / 2;
        // The stroke straddles the path by half its width, so keep the
        // shape inside the canvas by the rounding radius.
        const corner = size() * CORNER_FRACTION;
        const pathRadius = Math.max(0, center - corner);
        const color = props.color ?? token("md-primary");
        cx.fillStyle = color;
        cx.strokeStyle = color;
        cx.lineWidth = 2 * corner;
        cx.lineJoin = "round";
        cx.save();
        cx.translate(center, center);
        // One full turn per cycle: 90° per morph (2π radians per SHAPE_COUNT).
        cx.rotate(morph.mul(TWO_PI / SHAPE_COUNT));
        cx.beginPath();
        for (let v = 0; v < VERTEX_COUNT; v++) {
          const x = morph
            .interpolate({ inputRange: MORPH_INPUT, outputRange: X_OUTPUTS[v] })
            .mul(pathRadius);
          const y = morph
            .interpolate({ inputRange: MORPH_INPUT, outputRange: Y_OUTPUTS[v] })
            .mul(pathRadius);
          if (v === 0) {
            cx.moveTo(x, y);
          } else {
            cx.lineTo(x, y);
          }
        }
        cx.closePath();
        // Fill + round-join stroke: the stroke rounds every corner.
        cx.fill();
        cx.stroke();
        cx.restore();
      }}
    />
  );
}

export function ContainedLoadingIndicator(props: ContainedLoadingIndicatorProps) {
  // Reactive: as in LoadingIndicator above.
  const size = () => props.size ?? 56;
  return (
    <View
      testID={props.testID}
      class={`shrink-0 items-center justify-center rounded-md-full ${props.class ?? ""}`}
      style={{
        width: size(),
        height: size(),
        borderWidth: TRACK_WIDTH,
        borderColor: props.trackColor ?? token("md-surface-container-highest"),
        backgroundColor: props.containerColor ?? token("md-primary-container"),
        ...props.style,
      }}
    >
      <LoadingIndicator
        size={Math.round(size() * 0.5)}
        color={props.color}
        accessibilityLabel={props.accessibilityLabel}
      />
    </View>
  );
}
