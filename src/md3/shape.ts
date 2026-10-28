/**
 * MD3 Expressive shared-vertex polygon shapes and their morph math — the
 * geometry behind loading-indicator.tsx's shape-morphing `LoadingIndicator`,
 * extracted (audit P2-12) so other Canvas drawings can reuse it. Shapes are
 * radius tables on a shared vertex grid; because every shape of a morph
 * puts a vertex at the same angles, a morph is a pure per-vertex radius
 * interpolation and can never self-intersect.
 *
 * Spec (M3 Expressive shape morphing — docs/expressive-matrix.md;
 * typography-and-shape.md §215 "Shape Morphing (Expressive)"; conceptually
 * Compose's `RoundedPolygon`, whose corner-arc vertex model we approximate
 * — see the approximation note below). Two entry points:
 * - `morphPolygonPoints(shapeA, shapeB, t, …)` — a static point sequence to
 *   path on a Canvas (JS-driven progress, spring included).
 * - `morphKeyframes(shapes…)` — per-vertex interpolate ranges for a native
 *   `AnimatedValue` timeline (no JS per frame; how loading-indicator draws).
 *
 * DOCUMENTED APPROXIMATIONS (no local numeric spec — same policy as
 * loading-indicator.tsx / motion.ts, noted in the matrix's APPROXIMATE
 * boundary): Compose's default `RoundedPolygon` list is internal to
 * `LoadingIndicatorDefaults` and the skill's shape docs carry no vertex
 * data, so the built-in shapes here (`CIRCLE`, `SOFT_STAR_4`, `SQUIRCLE`,
 * `SOFT_STAR_6` — the LoadingIndicator morph set) are our own documented
 * approximations: sampled every `STEP_DEGREES` (15°) on the unit circle,
 * `VERTEX_COUNT` (24) vertices, normalized to max radius 1. Corner rounding
 * is left to the drawer (loading-indicator fills AND strokes with
 * `lineJoin: "round"` in place of true RoundedPolygon corner arcs).
 *
 * Minimal usage — a checkbox's selected-state icon morphing from the circle
 * to the 4-point soft star at progress `t` (0..1), inside a `Canvas` draw
 * already translated to the shape's center:
 * ```tsx
 * import { CIRCLE, SOFT_STAR_4, morphPolygonPoints } from "../md3/shape";
 *
 * const points = morphPolygonPoints(CIRCLE, SOFT_STAR_4, t, 18);
 * cx.beginPath();
 * points.forEach(([x, y], i) => (i === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y)));
 * cx.closePath();
 * cx.fill();
 * ```
 */

const TWO_PI = Math.PI * 2;

/** Vertices per shape (a 24-gon is visually a circle: ≤0.9% radius error). */
export const VERTEX_COUNT = 24;

/** Angular distance between adjacent vertices of the `VERTEX_COUNT` grid,
 * in degrees — morphPolygonPoints's default sampling step. */
export const STEP_DEGREES = 360 / VERTEX_COUNT;

/** Radius at each vertex angle, normalized so the maximum is 1. Vertex i
 * sits at angle `(i / length) · 360°`. All shapes of one morph must share
 * the vertex count so their vertices line up (morphPolygonPoints resamples
 * mismatched tables). */
export type Shape = readonly number[];

/** One draw point, in Canvas orientation (x right, y down), around the
 * shape's center at the origin. */
export type Vertex = readonly [x: number, y: number];

/** A soft k-point star: radius swings between `valley` and 1, peaking every
 * `360 / petals` degrees; `sharpness` (an exponent) rounds the tips. */
export function star(petals: number, valley: number, sharpness: number): Shape {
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
export function squircle(): Shape {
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

/** Built-in shapes — the LoadingIndicator morph set, in its cycle order:
 * circle, 4-point soft star, rounded square, 6-point soft star. */
export const CIRCLE: Shape = Array.from({ length: VERTEX_COUNT }, () => 1);
export const SOFT_STAR_4: Shape = star(4, 0.55, 1.4);
export const SQUIRCLE: Shape = squircle();
export const SOFT_STAR_6: Shape = star(6, 0.68, 1.2);

/** Polar → Cartesian on the shape's own vertex grid (`radii.length`
 * vertices; the same angle every built-in 24-vertex table was sampled at),
 * y down like Canvas. */
export function toVertices(radii: Shape): readonly Vertex[] {
  return radii.map((r, i) => {
    const theta = (i / radii.length) * TWO_PI;
    return [r * Math.cos(theta), r * Math.sin(theta)] as const;
  });
}

/** `radii` resampled onto a `count`-vertex grid by linearly interpolating
 * the radius over angle (shapes are closed, so the grid wraps). A table
 * already on the grid is returned as-is. */
function resampleRadii(radii: Shape, count: number): Shape {
  if (radii.length === count) return radii;
  const sampled: number[] = [];
  for (let i = 0; i < count; i++) {
    const pos = (i / count) * radii.length;
    const i0 = Math.floor(pos);
    const r0 = radii[i0 % radii.length];
    const r1 = radii[(i0 + 1) % radii.length];
    sampled.push(r0 + (r1 - r0) * (pos - i0));
  }
  return sampled;
}

/**
 * Sample the morph from shape `from` (t = 0) to shape `to` (t = 1) as a
 * closed point sequence ready for `moveTo`/`lineTo`…`closePath`, scaled so
 * the shape's circumscribed circle has diameter `size` points (subtract any
 * stroke/rounding allowance from `size` yourself — loading-indicator draws
 * at `size/2 − corner`). `stepDegrees` sets the angular sampling grid;
 * `t` outside 0..1 linearly extrapolates (e.g. a spring's overshoot) —
 * clamp first for endpoint behavior.
 *
 * Shared-vertex-angle constraint: a linear radius interpolation between two
 * polygons can only bend edges, never self-intersect, when every vertex of
 * `from` lines up with a vertex of `to`. Tables of a different length (or a
 * custom `stepDegrees` off a shape's native grid) are therefore upsampled
 * onto the common `stepDegrees` grid first (resampleRadii); on a shared
 * grid this is the same per-vertex radius lerp the animated keyframe morph
 * performs.
 */
export function morphPolygonPoints(
  from: Shape,
  to: Shape,
  t: number,
  size: number,
  stepDegrees: number = STEP_DEGREES,
): readonly Vertex[] {
  const count = Math.max(3, Math.round(360 / stepDegrees));
  const a = resampleRadii(from, count);
  const b = resampleRadii(to, count);
  const scale = size / 2;
  const points: Vertex[] = [];
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * TWO_PI;
    const r = a[i] + (b[i] - a[i]) * t;
    points.push([r * Math.cos(theta) * scale, r * Math.sin(theta) * scale]);
  }
  return points;
}

/**
 * Per-vertex keyframes for morphing through `shapes` on an animated value
 * that sweeps 0 → shapes.length, shaped for nsh's
 * `AnimatedValue.interpolate({ inputRange, outputRange })`: `inputRange` is
 * `0..n` and `xOutputs`/`yOutputs` hold one output range per vertex, each
 * ending with the first shape's vertex again so the loop closes seamlessly
 * at the wrap. All tables must share a vertex count. For a static sample at
 * progress t use morphPolygonPoints instead.
 */
export function morphKeyframes(shapes: readonly Shape[]): {
  inputRange: number[];
  xOutputs: number[][];
  yOutputs: number[][];
} {
  const vertices = shapes.map(toVertices);
  return {
    inputRange: Array.from({ length: shapes.length + 1 }, (_, i) => i),
    xOutputs: vertices[0].map((_, v) =>
      vertices.map((s) => s[v][0]).concat(vertices[0][v][0]),
    ),
    yOutputs: vertices[0].map((_, v) =>
      vertices.map((s) => s[v][1]).concat(vertices[0][v][1]),
    ),
  };
}
