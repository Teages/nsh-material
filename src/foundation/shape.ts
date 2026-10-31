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
 * MaterialShapes.kt into src/foundation/tokens/material-shapes.json (plan
 * docs/expressive-geometry-plan.md §1.2, coordinator ruling 1).
 *
 * The full androidx MaterialShapes library (35 public vals) is vendored in
 * the same token file: `shapes` keeps the 7 indicator constructions
 * (pinned by loading-indicator.test.tsx) and `libraryShapes` carries the
 * other 28. All 35 resolve today (MATERIAL_SHAPES reports all 35 with a
 * status): 28 use corner smoothing 0 and keep the byte-pinned tangent-arc
 * expansion, while 7 use smoothing != 0 and are expanded with the official
 * androidx.graphics.shapes corner-cubic parametrization transcribed below
 * from RoundedPolygon.kt (vendored authority:
 * .agents/skills/material-3/references/androidx-graphics-shapes/). The
 * radius-table representation reads every outline as a radial function r(θ)
 * about the construction center (the farthest boundary crossing per ray —
 * exact for the star-shaped indicator set, the radial silhouette for the
 * concave/stair-step library shapes such as PixelCircle/PixelTriangle and
 * Boom's dense spikes). `buildShape` expands a construction (doRepeat
 * rotation/mirroring → vertices → corners → closed outline) and samples it
 * onto the shared `VERTEX_COUNT` (72 @ 5°) grid, normalized to max radius 1
 * (plan §2.4 Option A). Two documented engineering notes:
 * - Corner arcs: smoothing 0 keeps the tangent circular-arc path
 *   (first-order geometry, byte-pinned by src/shape.test.tsx); smoothing
 *   != 0 uses the official three-cubic parametrization (flanking curves +
 *   inner circular arc, RoundedPolygon.kt RoundedCorner).
 * - Normalization: max-radius-1 about the construction center instead of
 *   androidx's bounds-centering `.normalized()` (plan §2.4 divergence).
 * The sequence itself lives in ../loading-indicator/tokens.json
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
 * Minimal usage — a selected-state icon morphing from the Oval to the
 * official 4-point cookie at progress `t` (0..1), inside a `Canvas` draw
 * already translated to the shape's center:
 * ```tsx
 * import { LOADING_INDICATOR_SHAPES, morphPolygonPoints } from "../md3/shape";
 *
 * const points = morphPolygonPoints(
 *   LOADING_INDICATOR_SHAPES[6], // Oval
 *   LOADING_INDICATOR_SHAPES[5], // Cookie4Sided
 *   t,
 *   18,
 * );
 * cx.beginPath();
 * points.forEach(([x, y], i) => (i === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y)));
 * cx.closePath();
 * cx.fill();
 * ```
 */

import materialShapesData from "./tokens/material-shapes.json";
import loadingIndicatorData from "../tokens/loading-indicator.json";

/** The L1 library (JSON values arrive widened; the schema is ours and
 * reviewed by tests). `shapes` holds the 7 indicator cycle constructions
 * (that key set is pinned by loading-indicator.test.tsx); `libraryShapes`
 * holds the other 28 androidx public shapes. */
const SHAPE_DATA = materialShapesData as unknown as {
  shapes: Record<string, MaterialShapeDef>;
  libraryShapes: Record<string, MaterialShapeDef>;
};

/** ALL 35 vendored Material shape constructions — the 7 LoadingIndicator
 * cycle shapes first (src/foundation/tokens/material-shapes.json `shapes`), then the other
 * 28 androidx public shapes in `MaterialShapes` declaration order
 * (`libraryShapes`). Consumers (the catalog shape library, tests) should
 * read this map instead of hardcoding names. All 35 entries are
 * `status: "verified"`; MATERIAL_SHAPE_BLOCKERS stays as the schema's
 * empty safety net for a construction that cannot be expanded. */
export const MATERIAL_SHAPES: Readonly<Record<string, MaterialShapeDef>> = {
  ...SHAPE_DATA.shapes,
  ...SHAPE_DATA.libraryShapes,
};

/** Library names in vendored order: the 7 indicator cycle shapes first,
 * then the other 28 in androidx declaration order. */
export const MATERIAL_SHAPE_NAMES: readonly string[] = Object.keys(MATERIAL_SHAPES);

/** Constructions that cannot resolve: name → the exact blocker (androidx
 * source + reason). Empty for the current all-35-renderable library; kept
 * so a future transcribed-but-unimplemented construction fails loudly. */
const blockers: Record<string, string> = {};
for (const name of MATERIAL_SHAPE_NAMES) {
  const def = MATERIAL_SHAPES[name];
  if (def.status === "blocked") blockers[name] = def.blocker ?? "blocked construction";
}
export const MATERIAL_SHAPE_BLOCKERS: Readonly<Record<string, string>> = blockers;

/** Resolution layer for `ref` kinds and for LOADING_INDICATOR_SHAPES. */
const LIBRARY: { shapes: Record<string, MaterialShapeDef> } = {
  shapes: MATERIAL_SHAPES as Record<string, MaterialShapeDef>,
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
 * shape uses 0 (see src/foundation/tokens/material-shapes.json conventions.smoothing). */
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
 * (see src/foundation/tokens/material-shapes.json for the per-shape citations). */
export type MaterialShape =
  | {
      /** A bare n-gon skeleton on the unit circle — the UNDERLYING
       * polygon of an explicit low-level construction (e.g.
       * `RoundedPolygon.circle(n)`'s substrate; see kind "circle" for
       * the factory's actual rounded output). Edges are straight lines;
       * UNROUNDED unless a corner says otherwise. Vertex 0 at −90°,
       * clockwise winding (y down). Unused by the 7 cycle shapes since
       * the circle-factory correction (the Oval moved to kind
       * "circle") — schema completeness for the 35-shape library. */
      readonly kind: "polygon";
      readonly numVertices: number;
      readonly rounding?: CornerRounding;
      readonly perVertexRounding?: readonly (CornerRounding | undefined)[];
    }
  | {
      /** `RoundedPolygon.Companion.circle(...)` — the graphics.shapes
       * circle factory: "Creates a circular shape, approximating the
       * rounding of the shape around the underlying polygon vertices"
       * (official API reference,
       * developer.android.com/reference/kotlin/androidx/graphics/shapes/
       * RoundedPolygon.Companion, page last updated 2026-06-24) — a
       * CIRCULAR silhouette, NOT the bare polygon. Expanded to a dense
       * unit-circle outline: the sampler reads back the all-ones radius
       * table to polyline precision (~4e-5), and transforms still apply
       * (the Oval is this kind scaled y·0.64 then rotated −45°). */
      readonly kind: "circle";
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
      /** Library alias, resolved against src/foundation/tokens/material-shapes.json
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
 * engineering grid phase (coordinator ruling 7; default 0 = verbatim).
 * `publicName` / `status` / `blocker` are library metadata: the androidx
 * public val name (e.g. "Cookie9Sided"), whether the construction resolves
 * (`status` is `"blocked"` only for a construction that cannot be expanded)
 * and, when blocked, the exact reason `buildShape` throws. */
export interface MaterialShapeDef {
  readonly shape: MaterialShape;
  readonly transform?: ShapeTransform | null;
  readonly gridPhaseDeg?: number;
  readonly publicName?: string;
  readonly status?: "verified" | "blocked";
  readonly blocker?: string;
}

// ── Expansion: construction → vertices → tangent-arc outline → grid ────

/** One expanded outline vertex: position + its full androidx
 * CornerRounding (radius 0 = sharp vertex; smoothing 0 = circular-arc
 * corner; smoothing > 0 = three-cubic smoothed corner). */
interface ExpandedPoint {
  readonly x: number;
  readonly y: number;
  readonly rounding: number;
  readonly smoothing: number;
}

/** Reads a CornerRounding into the expanded-point fields. */
function cornerRounding(rounding: CornerRounding | undefined): {
  rounding: number;
  smoothing: number;
} {
  if (rounding === undefined) return { rounding: 0, smoothing: 0 };
  return { rounding: rounding.radius, smoothing: rounding.smoothing ?? 0 };
}

/** True when any corner requests the androidx three-cubic smoothing path. */
function needsSmoothingCubics(points: readonly ExpandedPoint[]): boolean {
  return points.some((p) => p.smoothing !== 0);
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
  const expand = (p: ProfilePoint, x: number, y: number): ExpandedPoint => {
    const { rounding, smoothing } = cornerRounding(p.corner);
    return { x, y, rounding, smoothing };
  };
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
          ...cornerRounding(shape.perVertexRounding?.[i] ?? shape.rounding),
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
        ...cornerRounding(shape.perVertexRounding?.[i] ?? shape.rounding),
      }));
      return { points, center: [0, 0] };
    }
    case "star": {
      const n = shape.numVerticesPerRadius * 2;
      const rounding = cornerRounding(shape.rounding);
      const points: ExpandedPoint[] = [];
      for (let i = 0; i < n; i++) {
        const a = ((-90 + (i * 360) / n) * Math.PI) / 180;
        const radius = i % 2 === 0 ? 1 : shape.innerRadius;
        points.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius, ...rounding });
      }
      return { points, center: [0, 0] };
    }
    case "circle": {
      // The factory's output is a circular silhouette (official KDoc —
      // the kind doc): a dense 1° unit-circle outline; ray-sampling
      // reads back the all-ones radius table within ~4e-5 (transforms
      // apply first — e.g. the Oval's scaleY/rotate).
      const dense = 360;
      const points: ExpandedPoint[] = [];
      for (let i = 0; i < dense; i++) {
        const a = (i / dense) * TWO_PI;
        points.push({ x: Math.cos(a), y: Math.sin(a), rounding: 0, smoothing: 0 });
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
    out = out.map((p) => ({
      x: p.x,
      y: center[1] + (p.y - center[1]) * transform.scaleY!,
      rounding: p.rounding,
      smoothing: p.smoothing,
    }));
  }
  if (transform?.rotateDeg !== undefined) {
    const a = (transform.rotateDeg * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    out = out.map((p) => {
      const dx = p.x - center[0];
      const dy = p.y - center[1];
      return {
        x: center[0] + dx * cos - dy * sin,
        y: center[1] + dx * sin + dy * cos,
        rounding: p.rounding,
        smoothing: p.smoothing,
      };
    });
  }
  return out;
}

/** Tangent-arc corner rounding (smoothing 0): each rounded vertex is
 * replaced by a circular arc tangent to both adjacent edges — the arc
 * center sits on the angle bisector at r/sin(α/2), tangent points at
 * t = r/tan(α/2) along the edges, `t` capped at half the shorter edge
 * (plan §2.3 [reconstruction — verify]; Pill's radius-1.000 caps need it).
 * This is the byte-pinned smoothing-0 path (src/shape.test.tsx hash). A
 * shape with any smoothing != 0 instead uses the official androidx cubic
 * path below (assembleShapeCubics). Returns the closed outline point list
 * (arcs ~7.5° steps). */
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

// ── androidx.graphics.shapes corner cubics (smoothing authority) ──────
//
// Verbatim transcription of RoundedPolygon.kt's private RoundedCorner.
// Vendored source + provenance: .agents/skills/material-3/references/
// androidx-graphics-shapes/README.md (retrieved 2026-10-30). Every formula
// below cites the official member it mirrors; do not "simplify" values
// (the 1e-4 DistanceEpsilon, the 4/3 arc constant, 2/3 anchor split are
// androidx's, not tunables).

/** androidx `DistanceEpsilon` (Utils.kt). */
const CUBIC_DISTANCE_EPSILON = 1e-4;

/** One cubic Bézier, anchors p0/p1 and controls c0/c1, in the same
 * construction space as the expanded points (y down). Exported so tests
 * can independently evaluate the official parametrization. */
export interface CubicCurve {
  readonly p0: Vertex;
  readonly c0: Vertex;
  readonly c1: Vertex;
  readonly p1: Vertex;
}

const vsub = (a: Vertex, b: Vertex): Vertex => [a[0] - b[0], a[1] - b[1]];
const vadd = (a: Vertex, b: Vertex): Vertex => [a[0] + b[0], a[1] + b[1]];
const vmul = (a: Vertex, k: number): Vertex => [a[0] * k, a[1] * k];
const vdot = (a: Vertex, b: Vertex): number => a[0] * b[0] + a[1] * b[1];
/** Utils.kt `directionVector`: normalize, requiring a non-zero length. */
const vdirection = (a: Vertex): Vertex => {
  const d = Math.hypot(a[0], a[1]);
  if (!(d > 0)) throw new Error("Required distance greater than zero");
  return [a[0] / d, a[1] / d];
};
/** Utils.kt `interpolate(start, stop, fraction)`. */
const vlerp = (a: Vertex, b: Vertex, f: number): Vertex => [
  (1 - f) * a[0] + f * b[0],
  (1 - f) * a[1] + f * b[1],
];
/** Utils.kt `Point.rotate90()`: (−y, x). */
const vrotate90 = (a: Vertex): Vertex => [-a[1], a[0]];

/** RoundedPolygon.kt `Cubic.straightLine`: controls at 1/3 and 2/3. */
function straightLine(p0: Vertex, p1: Vertex): CubicCurve {
  return {
    p0,
    c0: vlerp(p0, p1, 1 / 3),
    c1: vlerp(p0, p1, 2 / 3),
    p1,
  };
}

/** RoundedPolygon.kt `Cubic.circularArc`: the smallest arc between two
 * points equidistant from the center, as a cubic. */
function circularArc(center: Vertex, p0: Vertex, p1: Vertex): CubicCurve {
  const p0d = vdirection(vsub(p0, center));
  const p1d = vdirection(vsub(p1, center));
  const rotatedP0 = vrotate90(p0d);
  const rotatedP1 = vrotate90(p1d);
  const clockwise = vdot(rotatedP0, vsub(p1, center)) >= 0;
  const cosa = vdot(p0d, p1d);
  if (cosa > 0.999) return straightLine(p0, p1);
  const k =
    (Math.hypot(p0[0] - center[0], p0[1] - center[1]) * 4) / 3 *
    ((Math.sqrt(2 * (1 - cosa)) - Math.sqrt(1 - cosa * cosa)) / (1 - cosa)) *
    (clockwise ? 1 : -1);
  return {
    p0,
    c0: vadd(p0, vmul(rotatedP0, k)),
    c1: vsub(p1, vmul(rotatedP1, k)),
    p1,
  };
}

/** RoundedPolygon.kt `RoundedCorner.lineIntersection`: intersection of
 * p0 + d0·k and p1 + d1·l, or null when (near-)parallel. */
function lineIntersection(p0: Vertex, d0: Vertex, p1: Vertex, d1: Vertex): Vertex | null {
  const rotatedD1 = vrotate90(d1);
  const den = vdot(d0, rotatedD1);
  if (Math.abs(den) < CUBIC_DISTANCE_EPSILON) return null;
  const num = vdot(vsub(p1, p0), rotatedD1);
  if (Math.abs(den) < CUBIC_DISTANCE_EPSILON * Math.abs(num)) return null;
  return vadd(p0, vmul(d0, num / den));
}

/** RoundedPolygon.kt `RoundedCorner.computeFlankingCurve`: cubic from the
 * linear edge to the inner circular arc; smoothing interpolates its end
 * from the arc intersection (0) towards the arc midpoint (1). */
function computeFlankingCurve(
  actualRoundCut: number,
  actualSmoothing: number,
  corner: Vertex,
  sideStart: Vertex,
  circleSegmentIntersection: Vertex,
  otherCircleSegmentIntersection: Vertex,
  circleCenter: Vertex,
  actualR: number,
): CubicCurve {
  const sideDirection = vdirection(vsub(sideStart, corner));
  const curveStart = vadd(
    corner,
    vmul(sideDirection, actualRoundCut * (1 + actualSmoothing)),
  );
  const p = vlerp(
    circleSegmentIntersection,
    vmul(vadd(circleSegmentIntersection, otherCircleSegmentIntersection), 0.5),
    actualSmoothing,
  );
  const curveEnd = vadd(circleCenter, vmul(vdirection(vsub(p, circleCenter)), actualR));
  const circleTangent = vrotate90(vsub(curveEnd, circleCenter));
  const anchorEnd =
    lineIntersection(sideStart, sideDirection, curveEnd, circleTangent) ??
    circleSegmentIntersection;
  // "2/3 seems to come from design tools" — RoundedPolygon.kt.
  const anchorStart = vmul(vadd(curveStart, vmul(anchorEnd, 2)), 1 / 3);
  return { p0: curveStart, c0: anchorStart, c1: anchorEnd, p1: curveEnd };
}

/** RoundedPolygon.kt `RoundedCorner` state (init block). */
interface CornerData {
  readonly prev: Vertex;
  readonly v: Vertex;
  readonly next: Vertex;
  readonly radius: number;
  readonly smoothing: number;
  readonly d1: Vertex;
  readonly d2: Vertex;
  readonly cosAngle: number;
  readonly sinAngle: number;
  readonly expectedRoundCut: number;
}

function cornerData(
  prev: Vertex,
  v: Vertex,
  next: Vertex,
  radius: number,
  smoothing: number,
): CornerData {
  const v01 = vsub(prev, v);
  const v21 = vsub(next, v);
  const d01 = Math.hypot(v01[0], v01[1]);
  const d21 = Math.hypot(v21[0], v21[1]);
  if (d01 > 0 && d21 > 0) {
    const d1 = vmul(v01, 1 / d01);
    const d2 = vmul(v21, 1 / d21);
    const cosAngle = vdot(d1, d2);
    const sinAngle = Math.sqrt(1 - cosAngle * cosAngle);
    // tan(A/2) = sinA/(1 + cosA), with tan(A/2) = radius/cut.
    const expectedRoundCut =
      sinAngle > 1e-3 ? (radius * (cosAngle + 1)) / sinAngle : 0;
    return { prev, v, next, radius, smoothing, d1, d2, cosAngle, sinAngle, expectedRoundCut };
  }
  return {
    prev,
    v,
    next,
    radius: 0,
    smoothing: 0,
    d1: [0, 0],
    d2: [0, 0],
    cosAngle: 0,
    sinAngle: 0,
    expectedRoundCut: 0,
  };
}

/** RoundedPolygon.kt `RoundedCorner.expectedCut`: smoothing 1 doubles the
 * cut (space for the two flanking curves). */
const expectedCut = (c: CornerData): number => (1 + c.smoothing) * c.expectedRoundCut;

/** RoundedPolygon.kt `calculateActualSmoothingValue`: use full smoothing
 * only when the side can afford the extra cut; otherwise scale it down. */
function actualSmoothingValue(c: CornerData, allowedCut: number): number {
  const round = c.expectedRoundCut;
  const cut = expectedCut(c);
  if (allowedCut > cut) return c.smoothing;
  if (allowedCut > round) return (c.smoothing * (allowedCut - round)) / (cut - round);
  return 0;
}

/** RoundedPolygon.kt `RoundedCorner.getCubics`: sharp point, or
 * flanking0 + inner circular arc + reverse(flanking2). `allowedCut0/1`
 * are the space available on the previous/next side after the global
 * side-sharing pass. */
function cornerCubics(c: CornerData, allowedCut0: number, allowedCut1: number): CubicCurve[] {
  const allowedCut = Math.min(allowedCut0, allowedCut1);
  if (
    c.expectedRoundCut < CUBIC_DISTANCE_EPSILON ||
    allowedCut < CUBIC_DISTANCE_EPSILON ||
    c.radius < CUBIC_DISTANCE_EPSILON
  ) {
    return [straightLine(c.v, c.v)];
  }
  const actualRoundCut = Math.min(allowedCut, c.expectedRoundCut);
  const actualSmoothing0 = actualSmoothingValue(c, allowedCut0);
  const actualSmoothing1 = actualSmoothingValue(c, allowedCut1);
  const actualR = (c.radius * actualRoundCut) / c.expectedRoundCut;
  const centerDistance = Math.sqrt(actualR * actualR + actualRoundCut * actualRoundCut);
  const center = vadd(c.v, vmul(vdirection(vadd(c.d1, c.d2)), centerDistance));
  const circleIntersection0 = vadd(c.v, vmul(c.d1, actualRoundCut));
  const circleIntersection2 = vadd(c.v, vmul(c.d2, actualRoundCut));
  const flanking0 = computeFlankingCurve(
    actualRoundCut,
    actualSmoothing0,
    c.v,
    c.prev,
    circleIntersection0,
    circleIntersection2,
    center,
    actualR,
  );
  const flanking2Raw = computeFlankingCurve(
    actualRoundCut,
    actualSmoothing1,
    c.v,
    c.next,
    circleIntersection2,
    circleIntersection0,
    center,
    actualR,
  );
  const flanking2: CubicCurve = {
    p0: flanking2Raw.p1,
    c0: flanking2Raw.c1,
    c1: flanking2Raw.c0,
    p1: flanking2Raw.p0,
  };
  const arc = circularArc(center, flanking0.p1, flanking2.p0);
  return [flanking0, arc, flanking2];
}

/** RoundedPolygon.kt's vertices→corners passes: compute every corner's
 * expected cuts, then distribute each side's available length first to
 * rounding, then to smoothing, and finally emit the cubics of every
 * corner in ring order. */
function assembleShapeCubics(points: readonly ExpandedPoint[]): CubicCurve[] {
  const n = points.length;
  const corners: CornerData[] = [];
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const v = points[i];
    const next = points[(i + 1) % n];
    corners.push(cornerData([prev.x, prev.y], [v.x, v.y], [next.x, next.y], v.rounding, v.smoothing));
  }
  const cutAdjusts: { round: number; cut: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % n];
    const expectedRoundCutSide = a.expectedRoundCut + b.expectedRoundCut;
    const expectedCutSide = expectedCut(a) + expectedCut(b);
    const sideSize = Math.hypot(a.v[0] - b.v[0], a.v[1] - b.v[1]);
    if (expectedRoundCutSide > sideSize) {
      cutAdjusts.push({ round: sideSize / expectedRoundCutSide, cut: 0 });
    } else if (expectedCutSide > sideSize) {
      cutAdjusts.push({
        round: 1,
        cut: (sideSize - expectedRoundCutSide) / (expectedCutSide - expectedRoundCutSide),
      });
    } else {
      cutAdjusts.push({ round: 1, cut: 1 });
    }
  }
  const cubics: CubicCurve[] = [];
  for (let i = 0; i < n; i++) {
    const c = corners[i];
    const allowedCuts: number[] = [];
    for (let delta = 0; delta <= 1; delta++) {
      const adjust = cutAdjusts[(i + n - 1 + delta) % n];
      allowedCuts.push(
        c.expectedRoundCut * adjust.round +
          (expectedCut(c) - c.expectedRoundCut) * adjust.cut,
      );
    }
    cubics.push(...cornerCubics(c, allowedCuts[0], allowedCuts[1]));
  }
  return cubics;
}

/** Samples a cubic at parameter t using the official cubic Bézier form
 * (Cubic.kt `pointOnCurve`), exported for tests. */
export function cubicPoint(curve: CubicCurve, t: number): Vertex {
  const u = 1 - t;
  return [
    curve.p0[0] * u * u * u +
      curve.c0[0] * (3 * t * u * u) +
      curve.c1[0] * (3 * t * t * u) +
      curve.p1[0] * t * t * t,
    curve.p0[1] * u * u * u +
      curve.c0[1] * (3 * t * u * u) +
      curve.c1[1] * (3 * t * t * u) +
      curve.p1[1] * t * t * t,
  ];
}

/** Subdivisions per cubic when flattening the official corner cubics into
 * the ray-sampling outline. 16 keeps the flattening error far below the
 * 72-grid step for every vendored shape. */
export const CUBIC_SAMPLES = 16;

function sampleCubics(cubics: readonly CubicCurve[]): readonly Vertex[] {
  const out: Vertex[] = [];
  const push = (p: Vertex) => {
    const last = out[out.length - 1];
    if (last === undefined || Math.hypot(p[0] - last[0], p[1] - last[1]) > 1e-9) out.push(p);
  };
  for (const curve of cubics) {
    for (let s = 0; s <= CUBIC_SAMPLES; s++) push(cubicPoint(curve, s / CUBIC_SAMPLES));
  }
  while (out.length > 1) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-9) out.pop();
    else break;
  }
  return out;
}

/** Resolves a def (including `ref`) and returns the official androidx
 * corner cubics in ring order, before grid sampling. Exported as the
 * testable smoothing authority surface. */
export function buildShapeCubics(def: MaterialShapeDef): {
  cubics: readonly CubicCurve[];
  center: Vertex;
} {
  const resolved = def.shape.kind === "ref" ? resolveRef(def.shape.name) : def;
  const { points, center } = expandShape(resolved.shape);
  const transformed = applyTransform(points, center, resolved.transform);
  return { cubics: assembleShapeCubics(transformed), center };
}

/** The outline actually consumed by buildShape: the byte-pinned tangent
 * arcs when every corner is smoothing 0, otherwise the flattened official
 * cubics. Exported so geometry tests can compare against independently
 * evaluated cubic points. */
export function buildShapeOutline(def: MaterialShapeDef): {
  outline: readonly Vertex[];
  center: Vertex;
} {
  const resolved = def.shape.kind === "ref" ? resolveRef(def.shape.name) : def;
  const { points, center } = expandShape(resolved.shape);
  const transformed = applyTransform(points, center, resolved.transform);
  const outline = needsSmoothingCubics(transformed)
    ? sampleCubics(assembleShapeCubics(transformed))
    : cornerArcOutline(transformed);
  return { outline, center };
}

/** Samples a closed outline onto the shared angular grid: each grid ray's
 * farthest boundary hit is found by ray/segment intersection (max hit over
 * all segments), then normalized to max radius 1. For the star-convex
 * indicator set (plan §2.4) that hit is THE boundary crossing; for the
 * concave / stair-step library constructions it is the radial silhouette
 * (documented approximation, docs/expressive-matrix.md Shape library row). */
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
 * shared `vertexCount` grid (default 72): doRepeat expansion → corners →
 * closed outline → grid sampling → normalize max radius 1. Corners use the
 * byte-pinned tangent-arc path when every corner is smoothing 0, and the
 * official androidx three-cubic smoothing path otherwise (buildShapeOutline).
 * Pure data-in/data-out; allocation-light, called once per shape per record
 * (see src/foundation/tokens/material-shapes.json for the constructions and their verbatim
 * citations).
 */
export function buildShape(def: MaterialShapeDef, vertexCount: number = VERTEX_COUNT): Shape {
  const resolved = def.shape.kind === "ref" ? resolveRef(def.shape.name) : def;
  const { outline, center } = buildShapeOutline(def);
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
 * src/foundation/tokens/material-shapes.json (verbatim MaterialShapes.kt); sequence:
 * ../loading-indicator/tokens.json shapes.officialSequence (coordinator
 * ruling 1 keeps the 7-shape cycle in the component token file). */
export const LOADING_INDICATOR_SHAPES: readonly Shape[] = (
  (loadingIndicatorData as unknown as { shapes: { officialSequence: readonly string[] } }).shapes
).officialSequence.map((name) => buildShape(resolveRef(name)));

// ── Morph math (unchanged contracts, fed the official set) ─────────────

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
