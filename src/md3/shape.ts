/**
 * MD3 Expressive shared-vertex polygon shapes and their morph math — the
 * geometry behind loading-indicator.tsx's shape-morphing `LoadingIndicator`,
 * extracted (audit P2-12) so other Canvas drawings can reuse it. Shapes are
 * radius tables on a shared vertex grid; because every shape of a morph
 * puts a vertex at the same angles, a morph is a pure per-vertex radius
 * interpolation and can never self-intersect.
 *
 * ── Official Material shape constructions (expressive-geometry wave m1) ──
 * The LoadingIndicator's morph set is the OFFICIAL seven-shape sequence
 * (SoftBurst → Cookie9Sided → Pentagon → Pill → Sunny → Cookie4Sided →
 * Oval, closing back to SoftBurst — hub guidelines anatomy + androidx
 * `IndeterminateIndicatorPolygons`), transcribed verbatim from androidx
 * MaterialShapes.kt into ./tokens/material-shapes.json (plan
 * docs/expressive-geometry-plan.md §1.2, coordinator ruling 1). All 7 are
 * star-convex about their construction center and use corner smoothing 0,
 * so each IS a radius function r(θ): `buildShape` expands a construction
 * (doRepeat rotation/mirroring → vertices → tangent-arc corners → closed
 * outline) and samples it onto the shared `VERTEX_COUNT` (72 @ 5°) grid,
 * normalized to max radius 1 (plan §2.4 Option A). Two documented
 * engineering notes:
 * - Corner arcs: smoothing 0 degenerates androidx's corner cubics to
 *   tangent circular arcs (first-order geometry; the library's cubic
 *   parametrization is NOT vendored — plan §2.2 [reconstruction — verify]);
 *   `smoothing != 0` THROWS (needs androidx.graphics.shapes, ruling 5).
 * - Normalization: max-radius-1 about the construction center instead of
 *   androidx's bounds-centering `.normalized()` (plan §2.4 divergence).
 * The sequence itself lives in tokens/loading-indicator.json
 * (shapes.officialSequence — ruling 1 keeps the 7-shape cycle in the
 * component token file, pointing here for the constructions).
 *
 * Two entry points for drawing:
 * - `morphPolygonPoints(shapeA, shapeB, t, …)` — a static point sequence to
 *   path on a Canvas (JS-driven progress, spring included).
 * - `morphKeyframes(shapes…)` — per-vertex interpolate ranges for a native
 *   `AnimatedValue` timeline (no JS per frame; how loading-indicator draws).
 * `sampleMorph(shapes, t)` — a static sample of an N-ary morph cycle
 * (tests + preview).
 *
 * Minimal usage — a checkbox's selected-state icon morphing from a circle
 * to the official 4-point cookie at progress `t` (0..1), inside a `Canvas`
 * draw already translated to the shape's center:
 * ```tsx
 * import { buildShape, morphPolygonPoints } from "../md3/shape";
 *
 * const cookie = buildShape(materialShapesData.shapes.cookie4Sided);
 * const points = morphPolygonPoints(CIRCLE, cookie, t, 18);
 * cx.beginPath();
 * points.forEach(([x, y], i) => (i === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y)));
 * cx.closePath();
 * cx.fill();
 * ```
 */

import materialShapesData from "./tokens/material-shapes.json";
import loadingIndicatorData from "./tokens/loading-indicator.json";

/** The L1 library (JSON values arrive widened; the schema is ours and
 * reviewed by tests). Resolution layer for `ref` kinds and for
 * LOADING_INDICATOR_SHAPES. */
const LIBRARY = materialShapesData as unknown as {
  shapes: Record<string, MaterialShapeDef>;
};

const TWO_PI = Math.PI * 2;

/** Vertices per shape — the shared sampling grid (72 @ 5°). Raised from
 * the audit-era 24 @ 15° with the official set: the sharpest corner arcs
 * (Cookie4Sided's ~0.25-radius valleys) need the finer grid to keep the
 * polyline error well under 1% of the 38pt draw size (plan §2.4). */
export const VERTEX_COUNT = 72;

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

// ── L1-backed shape constructions (data lives in tokens JSON) ──────────

/** Corner rounding, verbatim androidx CornerRounding(radius, smoothing).
 * `smoothing` is part of the 35-shape library schema; every indicator
 * shape uses 0 (see tokens/material-shapes.json conventions.smoothing). */
export interface CornerRounding {
  readonly radius: number;
  readonly smoothing?: number;
}

/** One point of a customPolygon half-profile: absolute position in the
 * androidx construction space (y down, center (0.5, 0.5)) + optional
 * corner (absent = CornerRounding.Unrounded). */
export interface ProfilePoint {
  readonly x: number;
  readonly y: number;
  readonly corner?: CornerRounding;
}

/** A Material shape construction, transcribed 1:1 from MaterialShapes.kt
 * (see tokens/material-shapes.json for the per-shape citations). */
export type MaterialShape =
  | {
      /** Vertices on a unit circle (e.g. `RoundedPolygon.circle(10)` —
       * UNROUNDED by default: a decagon, the Oval's base). Vertex 0 at
       * −90°, clockwise winding (y down). */
      readonly kind: "polygon";
      readonly numVertices: number;
      readonly rounding?: CornerRounding;
      readonly perVertexRounding?: readonly (CornerRounding | undefined)[];
    }
  | {
      /** `RoundedPolygon.rectangle(width, height, …)` — corners at
       * (±width/2, ±height/2), starting top-left, clockwise. */
      readonly kind: "rectangle";
      readonly width: number;
      readonly height: number;
      readonly rounding?: CornerRounding;
      readonly perVertexRounding?: readonly (CornerRounding | undefined)[];
    }
  | {
      /** `RoundedPolygon.star(numVerticesPerRadius, innerRadius,
       * rounding)` — 2·n vertices alternating outer (radius 1) and inner;
       * outer vertex 0 at −90° [reconstruction — verify]. */
      readonly kind: "star";
      readonly numVerticesPerRadius: number;
      readonly innerRadius: number;
      readonly rounding?: CornerRounding;
    }
  | {
      /** `customPolygon(points, reps, mirroring)` — the half-profile is
       * repeated by rotation (and mirrored on alternating sections) about
       * (0.5, 0.5); coincident seam duplicates are dropped. */
      readonly kind: "custom";
      readonly points: readonly ProfilePoint[];
      readonly reps: number;
      readonly mirror: boolean;
    }
  | {
      /** Library alias, resolved against tokens/material-shapes.json
       * (schema completeness for the 35-shape library; unused by the 7). */
      readonly kind: "ref";
      readonly name: string;
    };

/** Post-construction transform, verbatim androidx Matrix ops about the
 * shape's center (applied in field order: scale first, then rotate — the
 * Oval's chain order in MaterialShapes.kt). */
export interface ShapeTransform {
  readonly rotateDeg?: number;
  readonly scaleY?: number;
}

/** A full library entry: construction + optional transform + the
 * engineering grid phase (coordinator ruling 7; default 0 = verbatim). */
export interface MaterialShapeDef {
  readonly shape: MaterialShape;
  readonly transform?: ShapeTransform | null;
  readonly gridPhaseDeg?: number;
}

// ── Expansion: construction → vertices → tangent-arc outline → grid ────

/** One expanded outline vertex: position + its corner rounding radius
 * (0 = sharp vertex). */
interface ExpandedPoint {
  readonly x: number;
  readonly y: number;
  readonly rounding: number;
}

/** Validates one CornerRounding: smoothing ≠ 0 needs androidx.graphics.shapes
 * (NOT vendored — coordinator ruling 5) and throws; smoothing 0 returns the
 * radius for the tangent-arc corner math. */
function roundingRadius(rounding: CornerRounding | undefined): number {
  if (rounding === undefined) return 0;
  if (rounding.smoothing !== undefined && rounding.smoothing !== 0) {
    throw new Error(
      `corner smoothing ${rounding.smoothing} needs androidx.graphics.shapes (not vendored — expressive-geometry ruling 5)`,
    );
  }
  return rounding.radius;
}

const CUSTOM_CENTER: Vertex = [0.5, 0.5];

/** Verbatim port of MaterialShapes.kt `doRepeat`: a customPolygon
 * half-profile repeated `reps` times by rotation about (0.5, 0.5), or 2·reps
 * mirrored sections (reflection across the section-start ray; the on-axis
 * point is emitted once — the source's `i > 0 || it % 2 == 0` skip). */
function doRepeat(points: readonly ProfilePoint[], reps: number, mirroring: boolean): ExpandedPoint[] {
  const angleOf = (p: ProfilePoint) =>
    (Math.atan2(p.y - CUSTOM_CENTER[1], p.x - CUSTOM_CENTER[0]) * 180) / Math.PI;
  const distanceOf = (p: ProfilePoint) =>
    Math.hypot(p.x - CUSTOM_CENTER[0], p.y - CUSTOM_CENTER[1]);
  const expand = (p: ProfilePoint, x: number, y: number): ExpandedPoint => ({
    x,
    y,
    rounding: roundingRadius(p.corner),
  });
  if (mirroring) {
    const angles = points.map(angleOf);
    const distances = points.map(distanceOf);
    const actualReps = reps * 2;
    const sectionAngle = 360 / actualReps;
    const out: ExpandedPoint[] = [];
    for (let it = 0; it < actualReps; it++) {
      for (let index = 0; index < points.length; index++) {
        const i = it % 2 === 0 ? index : points.length - 1 - index;
        if (i > 0 || it % 2 === 0) {
          const deg =
            sectionAngle * it +
            (it % 2 === 0 ? angles[i] : sectionAngle - angles[i] + 2 * angles[0]);
          const a = (deg * Math.PI) / 180;
          out.push(
            expand(
              points[i],
              CUSTOM_CENTER[0] + Math.cos(a) * distances[i],
              CUSTOM_CENTER[1] + Math.sin(a) * distances[i],
            ),
          );
        }
      }
    }
    return out;
  }
  const np = points.length;
  const out: ExpandedPoint[] = [];
  for (let it = 0; it < np * reps; it++) {
    const p = points[it % np];
    const a = (Math.floor(it / np) * (360 / reps) * Math.PI) / 180;
    const dx = p.x - CUSTOM_CENTER[0];
    const dy = p.y - CUSTOM_CENTER[1];
    out.push(
      expand(
        p,
        CUSTOM_CENTER[0] + dx * Math.cos(a) - dy * Math.sin(a),
        CUSTOM_CENTER[1] + dx * Math.sin(a) + dy * Math.cos(a),
      ),
    );
  }
  return out;
}

/** Drops consecutive coincident points (including across the wrap) —
 * doRepeat's mirrored sections reproduce the seam corner exactly (Pill's
 * caps), and a zero-length edge would poison the corner-arc math. */
function dedupeRing(points: readonly ExpandedPoint[]): ExpandedPoint[] {
  const out: ExpandedPoint[] = [];
  for (const p of points) {
    const prev = out[out.length - 1];
    if (prev === undefined || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-9) {
      out.push(p);
    }
  }
  while (out.length > 1) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= 1e-9) out.pop();
    else break;
  }
  return out;
}

/** Expands a construction to a closed ring of vertices with per-vertex
 * rounding radii, about its own center (custom shapes center on (0.5, 0.5)
 * per androidx; grid constructors on (0, 0)). */
function expandShape(shape: MaterialShape): { points: ExpandedPoint[]; center: Vertex } {
  switch (shape.kind) {
    case "polygon": {
      const n = shape.numVertices;
      const points: ExpandedPoint[] = [];
      for (let i = 0; i < n; i++) {
        const a = ((-90 + (i * 360) / n) * Math.PI) / 180;
        points.push({
          x: Math.cos(a),
          y: Math.sin(a),
          rounding: roundingRadius(shape.perVertexRounding?.[i] ?? shape.rounding),
        });
      }
      return { points, center: [0, 0] };
    }
    case "rectangle": {
      const { width, height } = shape;
      const corners: Vertex[] = [
        [-width / 2, -height / 2],
        [width / 2, -height / 2],
        [width / 2, height / 2],
        [-width / 2, height / 2],
      ];
      const points = corners.map((c, i) => ({
        x: c[0],
        y: c[1],
        rounding: roundingRadius(shape.perVertexRounding?.[i] ?? shape.rounding),
      }));
      return { points, center: [0, 0] };
    }
    case "star": {
      const n = shape.numVerticesPerRadius * 2;
      const r = roundingRadius(shape.rounding);
      const points: ExpandedPoint[] = [];
      for (let i = 0; i < n; i++) {
        const a = ((-90 + (i * 360) / n) * Math.PI) / 180;
        const radius = i % 2 === 0 ? 1 : shape.innerRadius;
        points.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius, rounding: r });
      }
      return { points, center: [0, 0] };
    }
    case "custom":
      return { points: dedupeRing(doRepeat(shape.points, shape.reps, shape.mirror)), center: CUSTOM_CENTER };
    case "ref":
      // buildShape resolves refs at the def level (with the referenced
      // def's transform + grid phase); this is unreachable through it.
      throw new Error(`unresolved shape ref: ${shape.name}`);
  }
}

/** Resolves a `ref` against the L1 library (recursive; depth-guarded). */
function resolveRef(name: string, depth = 0): MaterialShapeDef {
  if (depth > 4) throw new Error(`shape ref cycle: ${name}`);
  const entry = LIBRARY.shapes[name];
  if (entry === undefined) throw new Error(`unknown shape ref: ${name}`);
  return entry;
}

/** Applies the def's transform about the shape's center (field order:
 * scaleY first, then rotateDeg — androidx's chained Matrix order). */
function applyTransform(
  points: readonly ExpandedPoint[],
  center: Vertex,
  transform: ShapeTransform | null | undefined,
): readonly ExpandedPoint[] {
  let out = points;
  if (transform?.scaleY !== undefined) {
    out = out.map((p) => ({ x: p.x, y: center[1] + (p.y - center[1]) * transform.scaleY!, rounding: p.rounding }));
  }
  if (transform?.rotateDeg !== undefined) {
    const a = (transform.rotateDeg * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    out = out.map((p) => {
      const dx = p.x - center[0];
      const dy = p.y - center[1];
      return { x: center[0] + dx * cos - dy * sin, y: center[1] + dx * sin + dy * cos, rounding: p.rounding };
    });
  }
  return out;
}

/** Tangent-arc corner rounding (smoothing 0): each rounded vertex is
 * replaced by a circular arc tangent to both adjacent edges — the arc
 * center sits on the angle bisector at r/sin(α/2), tangent points at
 * t = r/tan(α/2) along the edges, `t` capped at half the shorter edge
 * (plan §2.3 [reconstruction — verify]; Pill's radius-1.000 caps need it).
 * smoothing != 0 needs androidx.graphics.shapes (NOT vendored — ruling 5)
 * and throws. Returns the closed outline point list (arcs ~7.5° steps). */
function cornerArcOutline(points: readonly ExpandedPoint[]): readonly Vertex[] {
  const n = points.length;
  const out: Vertex[] = [];
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const v = points[i];
    const next = points[(i + 1) % n];
    if (v.rounding > 0) {
      const eax = prev.x - v.x;
      const eay = prev.y - v.y;
      const ebx = next.x - v.x;
      const eby = next.y - v.y;
      const la = Math.hypot(eax, eay);
      const lb = Math.hypot(ebx, eby);
      if (la > 1e-9 && lb > 1e-9) {
        const uax = eax / la;
        const uay = eay / la;
        const ubx = ebx / lb;
        const uby = eby / lb;
        const alpha = Math.acos(Math.min(1, Math.max(-1, uax * ubx + uay * uby)));
        if (alpha > 1e-4 && Math.PI - alpha > 1e-4) {
          let t = v.rounding / Math.tan(alpha / 2);
          const cap = Math.min(la, lb) / 2;
          if (t > cap) t = cap;
          const rEff = t * Math.tan(alpha / 2);
          const p1x = v.x + uax * t;
          const p1y = v.y + uay * t;
          const p2x = v.x + ubx * t;
          const p2y = v.y + uby * t;
          const bx = uax + ubx;
          const by = uay + uby;
          const bl = Math.hypot(bx, by);
          if (bl > 1e-9) {
            const cd = rEff / Math.sin(alpha / 2);
            const cx = v.x + (bx / bl) * cd;
            const cy = v.y + (by / bl) * cd;
            const a1 = Math.atan2(p1y - cy, p1x - cx);
            let sweep = Math.atan2(p2y - cy, p2x - cx) - a1;
            sweep = (((sweep + Math.PI) % TWO_PI) + TWO_PI) % TWO_PI - Math.PI;
            const steps = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 24)));
            for (let s = 0; s <= steps; s++) {
              const ang = a1 + (sweep * s) / steps;
              out.push([cx + rEff * Math.cos(ang), cy + rEff * Math.sin(ang)]);
            }
            continue;
          }
        }
      }
    }
    out.push([v.x, v.y]);
  }
  return out;
}

/** Samples a closed outline (star-convex about `center` — verified for the
 * official set, plan §2.4) onto the shared angular grid: each grid ray
 * crosses the boundary exactly once, found by ray/segment intersection
 * (max hit over all segments); then normalized to max radius 1. */
function sampleOutlineRadii(
  outline: readonly Vertex[],
  center: Vertex,
  count: number,
  phaseRad: number,
): number[] {
  const n = outline.length;
  const radii: number[] = [];
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * TWO_PI + phaseRad;
    const dirX = Math.cos(theta);
    const dirY = Math.sin(theta);
    let best = 0;
    for (let j = 0; j < n; j++) {
      const x1 = outline[j][0] - center[0];
      const y1 = outline[j][1] - center[1];
      const x2 = outline[(j + 1) % n][0] - center[0];
      const y2 = outline[(j + 1) % n][1] - center[1];
      const ex = x2 - x1;
      const ey = y2 - y1;
      const den = dirX * ey - dirY * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = (x1 * ey - y1 * ex) / den;
      const s = (x1 * dirY - y1 * dirX) / den;
      if (t > best && s >= -1e-9 && s <= 1 + 1e-9) best = t;
    }
    radii.push(best);
  }
  const max = Math.max(...radii);
  return max > 0 ? radii.map((r) => r / max) : radii;
}

/**
 * Expands one Material shape construction into a radius table on the
 * shared `vertexCount` grid (default 72): doRepeat expansion →
 * tangent-arc corners → closed outline → grid sampling → normalize max
 * radius 1. Pure data-in/data-out; allocation-light, called once per
 * shape per record (see tokens/material-shapes.json for the constructions
 * and their verbatim citations).
 */
export function buildShape(def: MaterialShapeDef, vertexCount: number = VERTEX_COUNT): Shape {
  const resolved = def.shape.kind === "ref" ? resolveRef(def.shape.name) : def;
  const { points, center } = expandShape(resolved.shape);
  const outline = cornerArcOutline(applyTransform(points, center, resolved.transform));
  return sampleOutlineRadii(
    outline,
    center,
    Math.max(3, vertexCount),
    ((resolved.gridPhaseDeg ?? 0) * Math.PI) / 180,
  );
}

// ── The official LoadingIndicator cycle (L1 sequence → radius tables) ──

/** The official indeterminate sequence as radius tables, in cycle order:
 * SoftBurst → Cookie9Sided → Pentagon → Pill → Sunny → Cookie4Sided →
 * Oval (wrapping back to SoftBurst). Constructions:
 * tokens/material-shapes.json (verbatim MaterialShapes.kt); sequence:
 * tokens/loading-indicator.json shapes.officialSequence (coordinator
 * ruling 1 keeps the 7-shape cycle in the component token file). */
export const LOADING_INDICATOR_SHAPES: readonly Shape[] = (
  (loadingIndicatorData as unknown as { shapes: { officialSequence: readonly string[] } }).shapes
).officialSequence.map((name) => buildShape(resolveRef(name)));

// ── Deprecated built-ins (audit-era approximations) ────────────────────

/** A soft k-point star: radius swings between `valley` and 1, peaking every
 * `360 / petals` degrees; `sharpness` (an exponent) rounds the tips.
 * @deprecated audit-era hand-tuned approximation, superseded by the
 * official constructions (`buildShape` + tokens/material-shapes.json);
 * kept until the last importer migrates (retired in shape.ts's final pass,
 * R13). */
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
 * corners on the diagonals, normalized to the unit circle.
 * @deprecated audit-era hand-tuned approximation, superseded by the
 * official constructions (`buildShape` + tokens/material-shapes.json);
 * kept until the last importer migrates (R13). */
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

/** Built-in audit-era approximation shapes (the pre-official LoadingIndicator
 * morph set), on the shared 72-vertex grid.
 * @deprecated superseded by `LOADING_INDICATOR_SHAPES` (the official
 * seven-shape cycle); kept as documented aliases + test fixtures until R13. */
export const CIRCLE: Shape = Array.from({ length: VERTEX_COUNT }, () => 1);
/** @deprecated see CIRCLE. */
export const SOFT_STAR_4: Shape = star(4, 0.55, 1.4);
/** @deprecated see CIRCLE. */
export const SQUIRCLE: Shape = squircle();
/** @deprecated see CIRCLE. */
export const SOFT_STAR_6: Shape = star(6, 0.68, 1.2);

// ── Morph math (unchanged contracts, now fed the official set) ─────────

/** Polar → Cartesian on the shape's own vertex grid (`radii.length`
 * vertices; the same angle every table was sampled at), y down like
 * Canvas. */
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
 * Static sample of one frame of the N-shape morph cycle: `t` sweeps
 * 0 → shapes.length (t = length ≡ t = 0 — the cycle wraps); per-vertex
 * radius lerp between the bracketing shapes, returned as draw points
 * around the origin at unit scale (the spring's overshoot rides t past
 * the next integer and extrapolates linearly — same as the animated
 * interpolate nodes). For tests and preview; the animated path uses
 * morphKeyframes.
 */
export function sampleMorph(shapes: readonly Shape[], t: number): readonly Vertex[] {
  const n = shapes.length;
  if (n === 0) return [];
  const wrapped = t - Math.floor(t / n) * n;
  const k = Math.floor(wrapped) % n;
  const frac = wrapped - Math.floor(wrapped);
  const a = shapes[k];
  const b = shapes[(k + 1) % n];
  return toVertices(a.map((r, i) => r + ((b[i] ?? r) - r) * frac));
}

/**
 * Per-vertex keyframes for morphing through `shapes` on an animated value
 * that sweeps 0 → shapes.length, shaped for nsh's
 * `AnimatedValue.interpolate({ inputRange, outputRange })`: `inputRange` is
 * `0..n` and `xOutputs`/`yOutputs` hold one output range per vertex, each
 * ending with the first shape's vertex again so the loop closes seamlessly
 * at the wrap. All tables must share a vertex count. For a static sample at
 * progress t use sampleMorph/morphPolygonPoints instead.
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
