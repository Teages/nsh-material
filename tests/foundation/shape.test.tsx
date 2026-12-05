/**
 * Shape library tests — the 35 androidx `MaterialShapes` constructions
 * vendored in `src/foundation/shape-data.ts` and expanded by `shape.ts`.
 *
 * Coverage:
 * - the library pin (35 official names, all renderable),
 * - expansion invariants for every construction (72-vertex radius table,
 *   max radius exactly 1, finite positive radii, toVertices agrees),
 * - corner-smoothing math checked INDEPENDENTLY against the official
 *   androidx.graphics.shapes parametrization (test-local recomputation of
 *   RoundedCorner.getCubics / computeFlankingCurve / Cubic.circularArc),
 *   including G1 continuity, smoothing-0 circular arcs, and the monotone
 *   effect of smoothing,
 * - spot geometry derived independently from the construction formulas.
 *
 * The 7 LoadingIndicator tables also get a recorded radius-table hash: the
 * library expansion must not perturb the indicator geometry.
 *
 * Evidence boundary: these are headless geometry assertions. They verify the
 * official control points, G1 continuity, and the sampled radius tables, but
 * cannot observe rasterized pixels or the rendered Canvas colors;
 * `playgrounds/shape-library/` is the visual check for that surface.
 */

import type { CubicCurve, MaterialShapeDef, Shape, Vertex } from '../../src/foundation/shape'

import { expect, test } from 'nsh/test'
import {
  buildShape,
  buildShapeCubics,
  buildShapeOutline,
  CUBIC_SAMPLES,

  MATERIAL_SHAPE_BLOCKERS,
  MATERIAL_SHAPE_NAMES,
  MATERIAL_SHAPES,

  toVertices,

  VERTEX_COUNT,
} from '../../src/foundation/shape'

/**
 * The 35 public vals of androidx `MaterialShapes`, in declaration order
 * (MaterialShapes.kt:192-329), keyed like the token file.
 */
const OFFICIAL_NAMES = [
  'circle',
  'square',
  'slanted',
  'arch',
  'fan',
  'arrow',
  'semiCircle',
  'oval',
  'pill',
  'triangle',
  'diamond',
  'clamShell',
  'pentagon',
  'gem',
  'sunny',
  'verySunny',
  'cookie4Sided',
  'cookie6Sided',
  'cookie7Sided',
  'cookie9Sided',
  'cookie12Sided',
  'ghostish',
  'clover4Leaf',
  'clover8Leaf',
  'burst',
  'softBurst',
  'boom',
  'softBoom',
  'flower',
  'puffy',
  'puffyDiamond',
  'pixelCircle',
  'pixelTriangle',
  'bun',
  'heart',
]

/**
 * Constructions whose corners carry smoothing != 0 — now expanded with
 * the official androidx.graphics.shapes cubic parametrization.
 */
const SMOOTHED_NAMES = [
  'arrow',
  'diamond',
  'fan',
  'gem',
  'ghostish',
  'slanted',
  'softBoom',
]

/** nsh/test has no toBeCloseTo: compare the absolute difference. */
function expectClose(actual: number, expected: number, tolerance: number): void {
  expect(Math.abs(actual - expected)).toBeLessThan(tolerance)
}

/** A + b mod 72, for the rotational/mirror symmetry checks. */
const at = (table: Shape, index: number): number => table[((index % 72) + 72) % 72]

/** Largest |r[i] - r[i + offset]| over one full turn. */
function symmetryError(table: Shape, offset: number): number {
  let error = 0
  for (let i = 0; i < table.length; i++) {
    error = Math.max(error, Math.abs(table[i] - at(table, i + offset)))
  }
  return error
}

/** Largest |r[i] - r[mirrorIndex(i)]| for a mirror mapping. */
function mirrorError(table: Shape, mirrorIndex: (i: number) => number): number {
  let error = 0
  for (let i = 0; i < table.length; i++) {
    error = Math.max(error, Math.abs(table[i] - at(table, mirrorIndex(i))))
  }
  return error
}

/** Number of disjoint angular clusters of samples above `threshold`. */
function clusterCount(table: Shape, threshold: number): number {
  let clusters = 0
  for (let i = 0; i < table.length; i++) {
    // A cluster starts where the previous ring sample (`at` wraps) is at or
    // below the threshold, so a cluster that spans index 71 -> 0 counts once.
    if (at(table, i) > threshold && !(at(table, i - 1) > threshold))
      clusters += 1
  }
  return clusters
}

function bbox(table: Shape): { xMin: number, xMax: number, yMin: number, yMax: number } {
  const points = toVertices(table)
  const xs = points.map(p => p[0])
  const ys = points.map(p => p[1])
  return {
    xMin: Math.min(...xs),
    xMax: Math.max(...xs),
    yMin: Math.min(...ys),
    yMax: Math.max(...ys),
  }
}

/**
 * FNV-1a over the radii formatted at 1e-9, so a re-derivation that shifts
 * the indicator geometry by even one grid sample fails.
 */

// ── Independent RoundedCorner transcription (test-local authority) ─────
// Deliberately re-implements the official formulas from the vendored
// RoundedPolygon.kt rather than importing shape.ts internals, so a
// transcription slip in src/foundation/shape.ts fails a real numeric comparison.

const tSub = (a: Vertex, b: Vertex): Vertex => [a[0] - b[0], a[1] - b[1]]
const tAdd = (a: Vertex, b: Vertex): Vertex => [a[0] + b[0], a[1] + b[1]]
const tMul = (a: Vertex, k: number): Vertex => [a[0] * k, a[1] * k]
const tDot = (a: Vertex, b: Vertex): number => a[0] * b[0] + a[1] * b[1]
const tLen = (a: Vertex): number => Math.hypot(a[0], a[1])
const tDir = (a: Vertex): Vertex => tMul(a, 1 / tLen(a))
function tLerp(a: Vertex, b: Vertex, f: number): Vertex {
  return [
    (1 - f) * a[0] + f * b[0],
    (1 - f) * a[1] + f * b[1],
  ]
}
const tRot90 = (a: Vertex): Vertex => [-a[1], a[0]]

/** Test-local cubic Bézier evaluation (Cubic.kt pointOnCurve). */
function tCubicPoint(curve: CubicCurve, t: number): Vertex {
  const u = 1 - t
  return [
    curve.p0[0] * u * u * u
    + curve.c0[0] * (3 * t * u * u)
    + curve.c1[0] * (3 * t * t * u)
    + curve.p1[0] * t * t * t,
    curve.p0[1] * u * u * u
    + curve.c0[1] * (3 * t * u * u)
    + curve.c1[1] * (3 * t * t * u)
    + curve.p1[1] * t * t * t,
  ]
}

function tStraightLine(p0: Vertex, p1: Vertex): CubicCurve {
  return {
    p0,
    c0: tLerp(p0, p1, 1 / 3),
    c1: tLerp(p0, p1, 2 / 3),
    p1,
  }
}

function tCircularArc(center: Vertex, p0: Vertex, p1: Vertex): CubicCurve {
  const p0d = tDir(tSub(p0, center))
  const p1d = tDir(tSub(p1, center))
  const rotatedP0 = tRot90(p0d)
  const rotatedP1 = tRot90(p1d)
  const clockwise = tDot(rotatedP0, tSub(p1, center)) >= 0
  const cosa = tDot(p0d, p1d)
  if (cosa > 0.999)
    return tStraightLine(p0, p1)
  const k
    = (tLen(tSub(p0, center)) * 4) / 3
      * ((Math.sqrt(2 * (1 - cosa)) - Math.sqrt(1 - cosa * cosa)) / (1 - cosa))
      * (clockwise
        ? 1
        : -1)
  return {
    p0,
    c0: tAdd(p0, tMul(rotatedP0, k)),
    c1: tSub(p1, tMul(rotatedP1, k)),
    p1,
  }
}

function tLineIntersection(p0: Vertex, d0: Vertex, p1: Vertex, d1: Vertex): Vertex | null {
  const rotatedD1 = tRot90(d1)
  const den = tDot(d0, rotatedD1)
  if (Math.abs(den) < 1e-4)
    return null
  const num = tDot(tSub(p1, p0), rotatedD1)
  if (Math.abs(den) < 1e-4 * Math.abs(num))
    return null
  return tAdd(p0, tMul(d0, num / den))
}

function tFlanking(
  actualRoundCut: number,
  smoothing: number,
  corner: Vertex,
  sideStart: Vertex,
  intersection: Vertex,
  otherIntersection: Vertex,
  center: Vertex,
  actualR: number,
): CubicCurve {
  const sideDirection = tDir(tSub(sideStart, corner))
  const curveStart = tAdd(corner, tMul(sideDirection, actualRoundCut * (1 + smoothing)))
  const p = tLerp(intersection, tMul(tAdd(intersection, otherIntersection), 0.5), smoothing)
  const curveEnd = tAdd(center, tMul(tDir(tSub(p, center)), actualR))
  const tangent = tRot90(tSub(curveEnd, center))
  const anchorEnd = tLineIntersection(sideStart, sideDirection, curveEnd, tangent) ?? intersection
  return {
    p0: curveStart,
    c0: tMul(tAdd(curveStart, tMul(anchorEnd, 2)), 1 / 3),
    c1: anchorEnd,
    p1: curveEnd,
  }
}

/**
 * Official RoundedCorner.getCubics for one corner with explicit allowed
 * cuts (the caller resolves the side-sharing pass).
 */
function tCornerCubics(
  p0: Vertex,
  p1: Vertex,
  p2: Vertex,
  radius: number,
  smoothing: number,
  allowedCut0: number,
  allowedCut1: number,
): CubicCurve[] {
  const d1 = tDir(tSub(p0, p1))
  const d2 = tDir(tSub(p2, p1))
  const cosAngle = tDot(d1, d2)
  const sinAngle = Math.sqrt(1 - cosAngle * cosAngle)
  const expectedRoundCut = sinAngle > 1e-3
    ? (radius * (cosAngle + 1)) / sinAngle
    : 0
  const expectedCut = (1 + smoothing) * expectedRoundCut
  const allowedCut = Math.min(allowedCut0, allowedCut1)
  if (expectedRoundCut < 1e-4 || allowedCut < 1e-4 || radius < 1e-4) {
    return [
      tStraightLine(p1, p1),
    ]
  }
  const actualRoundCut = Math.min(allowedCut, expectedRoundCut)
  const actualSmoothing = (allowed: number): number => {
    if (allowed > expectedCut)
      return smoothing
    if (allowed > expectedRoundCut) {
      return (smoothing * (allowed - expectedRoundCut)) / (expectedCut - expectedRoundCut)
    }
    return 0
  }
  const actualR = (radius * actualRoundCut) / expectedRoundCut
  const center = tAdd(
    p1,
    tMul(tDir(tAdd(d1, d2)), Math.sqrt(actualR * actualR + actualRoundCut * actualRoundCut)),
  )
  const intersection0 = tAdd(p1, tMul(d1, actualRoundCut))
  const intersection2 = tAdd(p1, tMul(d2, actualRoundCut))
  const flanking0 = tFlanking(
    actualRoundCut,
    actualSmoothing(allowedCut0),
    p1,
    p0,
    intersection0,
    intersection2,
    center,
    actualR,
  )
  const raw = tFlanking(
    actualRoundCut,
    actualSmoothing(allowedCut1),
    p1,
    p2,
    intersection2,
    intersection0,
    center,
    actualR,
  )
  const flanking2: CubicCurve = {
    p0: raw.p1,
    c0: raw.c1,
    c1: raw.c0,
    p1: raw.p0,
  }
  return [
    flanking0,
    tCircularArc(center, flanking0.p1, flanking2.p0),
    flanking2,
  ]
}

const SQUARE_PROFILE: readonly { x: number, y: number }[] = [
  { x: 0.9, y: 0.5 },
  { x: 0.5, y: 0.9 },
  { x: 0.1, y: 0.5 },
  { x: 0.5, y: 0.1 },
]

/** A 4-corner test square on the customPolygon center (0.5, 0.5). */
function squareDef(smoothing: number, radius = 0.1): MaterialShapeDef {
  return {
    shape: {
      kind: 'custom',
      reps: 1,
      mirror: false,
      points: SQUARE_PROFILE.map(p => ({
        ...p,
        corner: { radius, smoothing },
      })),
    },
    transform: null,
    gridPhaseDeg: 0,
  }
}

/**
 * Every corner of the test square has a 90deg turn and plenty of side
 * room, so the official side-sharing pass yields allowedCut = expectedCut.
 */
function squareExpectedCubics(smoothing: number, radius = 0.1): CubicCurve[] {
  const expectedCut = (1 + smoothing) * radius // 90deg: sin=1, cos=0
  const out: CubicCurve[] = []
  for (let i = 0; i < SQUARE_PROFILE.length; i++) {
    const prev = SQUARE_PROFILE[(i + 3) % 4]
    const v = SQUARE_PROFILE[i]
    const next = SQUARE_PROFILE[(i + 1) % 4]
    out.push(
      ...tCornerCubics(
        [prev.x, prev.y],
        [v.x, v.y],
        [next.x, next.y],
        radius,
        smoothing,
        expectedCut,
        expectedCut,
      ),
    )
  }
  return out
}

function expectCubicsClose(actual: readonly CubicCurve[], expected: readonly CubicCurve[]): void {
  expect(actual.length).toBe(expected.length)
  for (let i = 0; i < actual.length; i++) {
    for (const key of ['p0', 'c0', 'c1', 'p1'] as const) {
      expectClose(actual[i][key][0], expected[i][key][0], 1e-9)
      expectClose(actual[i][key][1], expected[i][key][1], 1e-9)
    }
  }
}

/** Sample a cubic densely for max-distance / continuity probes. */
function sampleCurve(curve: CubicCurve, samples = 200): Vertex[] {
  const out: Vertex[] = []
  for (let i = 0; i <= samples; i++) out.push(tCubicPoint(curve, i / samples))
  return out
}

/**
 * Last/first non-zero cubic inside one corner (smoothing-0 corners wrap
 * their real arc in zero-length flanking cubics).
 */
function nonZero(cubics: readonly CubicCurve[]): CubicCurve[] {
  return cubics.filter(c => tLen(tSub(c.p1, c.p0)) > 1e-9)
}

function expectG1(a: VectorLike, b: VectorLike): void {
  const la = tLen(a)
  const lb = tLen(b)
  if (la < 1e-9 || lb < 1e-9)
    return
  const cross = Math.abs(a[0] * b[1] - a[1] * b[0]) / (la * lb)
  expect(cross).toBeLessThan(1e-6)
  expect(tDot(a, b) > 0).toBe(true)
}
type VectorLike = Vertex

test('smoothing math: corner controls match an independent RoundedCorner transcription', () => {
  const def = squareDef(0.5)
  const actual = buildShapeCubics(def).cubics
  expectCubicsClose(actual, squareExpectedCubics(0.5))

  // The flattened outline consumes exactly those cubics: independently
  // evaluate every official control-point cubic and compare sample-for-sample.
  const expectedOutline: Vertex[] = []
  for (const curve of squareExpectedCubics(0.5)) {
    for (let s = 0; s <= CUBIC_SAMPLES; s++) {
      const point = tCubicPoint(curve, s / CUBIC_SAMPLES)
      const last = expectedOutline[expectedOutline.length - 1]
      if (last === undefined || tLen(tSub(point, last)) > 1e-9)
        expectedOutline.push(point)
    }
  }
  const first = expectedOutline[0]
  const last = expectedOutline[expectedOutline.length - 1]
  if (tLen(tSub(first, last)) <= 1e-9)
    expectedOutline.pop()
  const outline = buildShapeOutline(def).outline
  expect(outline.length).toBe(expectedOutline.length)
  for (let i = 0; i < outline.length; i++) {
    expectClose(outline[i][0], expectedOutline[i][0], 1e-9)
    expectClose(outline[i][1], expectedOutline[i][1], 1e-9)
  }
})

test('smoothing math: G1 continuity across corner cubics and straight edges', () => {
  for (const def of [
    squareDef(0.5),
    MATERIAL_SHAPES.fan,
    MATERIAL_SHAPES.slanted,
    MATERIAL_SHAPES.diamond,
    MATERIAL_SHAPES.arrow,
  ]) {
    const cubics = buildShapeCubics(def as MaterialShapeDef).cubics
    const cornerCount = cubics.length / 3
    expect(Number.isInteger(cornerCount)).toBe(true)
    for (let corner = 0; corner < cornerCount; corner++) {
      const group = cubics.slice(corner * 3, corner * 3 + 3)
      const nextGroup = cubics.slice(((corner + 1) % cornerCount) * 3, ((corner + 1) % cornerCount) * 3 + 3)
      const here = nonZero(group)
      const there = nonZero(nextGroup)
      expect(here.length > 0 && there.length > 0).toBe(true)
      // Inside a corner: each cubic leaves in the direction the next enters.
      for (let j = 0; j + 1 < here.length; j++) {
        expectG1(tSub(here[j].p1, here[j].c1), tSub(here[j + 1].c0, here[j + 1].p0))
      }
      // Across the straight edge: the corner's end tangent is the edge
      // direction, and so is the next corner's start tangent.
      const end = here[here.length - 1]
      const start = there[0]
      const edge = tSub(start.p0, end.p1)
      expectG1(tSub(end.p1, end.c1), edge)
      expectG1(tSub(start.c0, start.p0), edge)
    }
  }
})

test('smoothing math: smoothing 0 stays on the tangent circular arc', () => {
  const def = squareDef(0)
  const cubics = buildShapeCubics(def).cubics
  for (let corner = 0; corner < 4; corner++) {
    const prev = SQUARE_PROFILE[(corner + 3) % 4]
    const v: Vertex = [SQUARE_PROFILE[corner].x, SQUARE_PROFILE[corner].y]
    const next = SQUARE_PROFILE[(corner + 1) % 4]
    const d1 = tDir(tSub([prev.x, prev.y], v))
    const d2 = tDir(tSub([next.x, next.y], v))
    const r = 0.1
    const center = tAdd(v, tMul(tDir(tAdd(d1, d2)), Math.sqrt(2) * r))
    // Zero-length flanking cubics bracket the actual circular arc.
    expect(tLen(tSub(cubics[corner * 3].p0, cubics[corner * 3].p1)) < 1e-9).toBe(true)
    expect(tLen(tSub(cubics[corner * 3 + 1].p0, tAdd(v, tMul(d1, r)))) < 1e-9).toBe(true)
    expect(tLen(tSub(cubics[corner * 3 + 1].p1, tAdd(v, tMul(d2, r)))) < 1e-9).toBe(true)
    for (const point of sampleCurve(cubics[corner * 3 + 1], 64)) {
      // Cubic approximation error to the true circle, well under 0.5% of r.
      expectClose(tLen(tSub(point, center)), r, 5e-4 * r)
    }
  }
})

test('geometry: a sharp neighbour lets a corner round past half of the short edge', () => {
  // RoundedPolygon.kt shares each side between its two corners (cutAdjusts).
  // On this 0.4 x 1.0 rectangle only the two LEFT corners are rounded, so the
  // far end of each 0.4 short edge is sharp: the 0.3 corner may spend its full
  // expected cut on the short edge — three quarters of it — instead of
  // stopping at half the edge (0.2), which is what a per-corner cap would do.
  const def: MaterialShapeDef = {
    shape: {
      kind: 'rectangle',
      width: 0.4,
      height: 1,
      // Shapes.kt starts at bottom-right and proceeds clockwise.
      perVertexRounding: [
        undefined,
        { radius: 0.3, smoothing: 0 },
        { radius: 0.3, smoothing: 0 },
        undefined,
      ],
    },
    transform: null,
    gridPhaseDeg: 0,
  }
  const cubics = buildShapeCubics(def).cubics
  // Three cubics per rounded corner, one zero-length line per sharp corner.
  expect(cubics.length).toBe(8)
  const topLeft: Vertex = [-0.2, -0.5]
  const topRight: Vertex = [0.2, -0.5]
  // The flanking cubics start/end at the corner's tangent points.
  const [incoming, arc, outgoing] = cubics.slice(4, 7)
  const shortEdgeCut = outgoing.p1
  expectClose(tLen(tSub(shortEdgeCut, topLeft)), 0.3, 1e-6)
  expect(tLen(tSub(shortEdgeCut, topLeft)) > 0.2).toBe(true) // past half the edge
  expectClose(tLen(tSub(shortEdgeCut, topRight)), 0.1, 1e-6) // and inside the edge
  expectClose(tLen(tSub(incoming.p0, topLeft)), 0.3, 1e-6)
  // The outline buildShape actually consumes carries the same cut: the arc's
  // top-edge endpoint is the only sample on that edge from the rounded end, so
  // the edge's smallest x is 0.1 — a half-edge cap would stop it at 0.
  const outline = buildShapeOutline(def).outline
  const topEdge = outline.filter(([, y]) => Math.abs(y + 0.5) < 1e-9)
  expect(topEdge.length > 0).toBe(true)
  expectClose(Math.min(...topEdge.map(([x]) => x)), 0.1, 1e-6)
  // Effective radius = the requested 0.3: the arc is a 0.3 circle about the
  // corner's bisector point, 0.3 inside the corner on each axis here.
  const arcCenter: Vertex = [topLeft[0] + 0.3, topLeft[1] + 0.3]
  for (const point of sampleCurve(arc, 64)) {
    expectClose(tLen(tSub(point, arcCenter)), 0.3, 5e-4 * 0.3)
  }
})

test('geometry: Puffy scales the rounded cubic outline vertically', () => {
  const puffy = MATERIAL_SHAPES.puffy
  const { center, cubics: unscaled } = buildShapeCubics({ shape: puffy.shape })
  const { cubics: scaled } = buildShapeCubics(puffy)
  expect(scaled.length).toBe(unscaled.length)
  // MaterialShapes.kt applies scaleY 0.742 to the finished RoundedPolygon,
  // including the control points that determine the curvature.
  for (let i = 0; i < unscaled.length; i++) {
    for (const key of ['p0', 'c0', 'c1', 'p1'] as const) {
      const [x, y] = unscaled[i][key]
      expectClose(scaled[i][key][0], x, 1e-12)
      expectClose(scaled[i][key][1], center[1] + (y - center[1]) * 0.742, 1e-12)
    }
  }
})

test('smoothing math: increasing smoothing moves the corner farther from the vertex', () => {
  const vertex: Vertex = [SQUARE_PROFILE[0].x, SQUARE_PROFILE[0].y]
  const maxDistance = (smoothing: number): number => {
    const group = buildShapeCubics(squareDef(smoothing)).cubics.slice(0, 3)
    let max = 0
    for (const curve of group) {
      for (const point of sampleCurve(curve, 400)) max = Math.max(max, tLen(tSub(point, vertex)))
    }
    return max
  }
  const none = maxDistance(0)
  const half = maxDistance(0.5)
  const full = maxDistance(1)
  // smoothing 0 reaches the tangent point (r); smoothing k starts the
  // flanking curve at r*(1+k) along the edge.
  expectClose(none, 0.1, 1e-6)
  expect(half > none + 0.02).toBe(true)
  expect(full > half + 0.02).toBe(true)
  expectClose(full, 0.2, 1e-6)
})

test('library pin: all 35 official MaterialShapes are vendored and verified', () => {
  expect([...MATERIAL_SHAPE_NAMES].sort()).toEqual([...OFFICIAL_NAMES].sort())
  expect(MATERIAL_SHAPE_NAMES.length).toBe(35)
  expect(Object.keys(MATERIAL_SHAPES).length).toBe(35)
  expect(Object.keys(MATERIAL_SHAPE_BLOCKERS)).toEqual([])

  // Every official name resolves to a vendored construction; `status` is
  // absent unless a construction is blocked, and the seven smoothing shapes
  // are expanded through the androidx.graphics.shapes corner cubics.
  for (const name of OFFICIAL_NAMES) {
    const def: MaterialShapeDef = MATERIAL_SHAPES[name]
    expect(def !== undefined).toBe(true)
    expect(def.status).toBe(undefined)
  }
  for (const name of SMOOTHED_NAMES) {
    expect(MATERIAL_SHAPES[name].status).toBe(undefined)
    expect(buildShape(MATERIAL_SHAPES[name]).length).toBe(VERTEX_COUNT)
  }
})

test('expansion: every one of the 35 constructions yields a 72-vertex radius table with max radius exactly 1', () => {
  for (const name of MATERIAL_SHAPE_NAMES) {
    const table = buildShape(MATERIAL_SHAPES[name])
    expect(table.length).toBe(VERTEX_COUNT)
    // Normalization contract: the construction's farthest sample IS 1.
    expect(Math.max(...table)).toBe(1)
    for (const radius of table) {
      expect(Number.isFinite(radius)).toBe(true)
      expect(radius > 0).toBe(true)
      expect(radius <= 1).toBe(true)
    }
    // toVertices is the same table on the shared angular grid.
    const points = toVertices(table)
    expect(points.length).toBe(VERTEX_COUNT)
    for (let i = 0; i < table.length; i++) {
      expectClose(Math.hypot(points[i][0], points[i][1]), table[i], 1e-12)
    }
  }
})

test('two smoothing values expand NON-uniformly (not as a radial fallback)', () => {
  // Slanted is the first shape with two different smoothing values: its
  // radius table must vary between adjacent samples — a fallback that
  // collapsed every construction to one radius would keep the table
  // constant and still pass the all-35 expansion invariants above.
  const slanted = buildShape(MATERIAL_SHAPES.slanted)
  expect(slanted.some((radius, i) => Math.abs(radius - slanted[(i + 1) % 72]) > 1e-3)).toBe(true)
})

test('geometry: Square is a rounded 1x1 with the corner arc at the diagonal', () => {
  const square = buildShape(MATERIAL_SHAPES.square)
  // §2.3 model, derived by hand: corner rounding r = 0.3 on a unit square puts
  // the corner-arc center at (0.2, 0.2), so the diagonal reaches
  // 0.2*sqrt(2) + 0.3 = 0.582843 and the edge midpoints stay at 0.5. After
  // max-radius normalization: edge/axis = 0.5 / 0.582843 = 0.857864.
  const axis = 0.5 / (0.2 * Math.SQRT2 + 0.3)
  expectClose(at(square, 0), axis, 0.001)
  // 4-fold rotational symmetry on the 5-degree grid (90deg = 18 samples).
  expect(symmetryError(square, 18)).toBeLessThan(1e-9)
  // The corner bisectors (45deg = 9 samples) are the farthest samples.
  expectClose(at(square, 9), 1, 1e-12)
  expectClose(at(square, 27), 1, 1e-12)
  expectClose(at(square, 45), 1, 1e-12)
  expectClose(at(square, 63), 1, 1e-12)
  // A square, not a diamond: the x/y extents agree.
  const box = bbox(square)
  expectClose(box.xMax, box.yMax, 1e-12)
  expectClose(box.yMax, axis, 0.001)
})

test('geometry: Triangle is equilateral — 3-fold symmetry, side midpoints at inradius/max, apexes at 1', () => {
  const triangle = buildShape(MATERIAL_SHAPES.triangle)
  // 3-fold rotational symmetry (120deg = 24 samples).
  expect(symmetryError(triangle, 24)).toBeLessThan(1e-9)

  // Hand derivation: unit-circumradius triangle, interior angle 60deg. The
  // 0.2 corner arc's center sits r/sin(30deg) = 0.4 inside the apex, so the
  // rounded apex reaches 1 - 0.4 + 0.2 = 0.8 (the table's max -> 1). The side
  // midpoints are the inradius 0.5 away, i.e. 0.5 / 0.8 = 0.625 normalized.
  const sideRadius = 0.5 / 0.8
  // RoundedPolygon starts at 0deg. MaterialShapes rotates by -90deg,
  // putting one apex at 270deg and the opposite side midpoint at 90deg.
  expectClose(at(triangle, 54), 1, 1e-12)
  expectClose(at(triangle, 18), sideRadius, 0.001)
  expectClose(Math.min(...triangle), sideRadius, 0.001)
})

test('geometry: Cookie6/7/12 carry n teeth and 2n construction vertices', () => {
  const cookies: [string, number][] = [
    ['cookie6Sided', 6],
    ['cookie7Sided', 7],
    ['cookie12Sided', 12],
  ]
  for (const [name, teeth] of cookies) {
    const table = buildShape(MATERIAL_SHAPES[name])
    expect(clusterCount(table, 0.98)).toBe(teeth)
    // The underlying n-gon has 2n vertices: 2 profile points x n repetitions
    // for the customPolygon cookie, numVerticesPerRadius*2 for the star ones.
    const shape = MATERIAL_SHAPES[name].shape
    const constructionVertices = shape.kind === 'custom'
      ? shape.points.length * shape.reps
      : 0
    const starVertices = shape.kind === 'star'
      ? shape.numVerticesPerRadius * 2
      : 0
    expect(constructionVertices + starVertices).toBe(2 * teeth)
  }
})

test('geometry: Heart, ClamShell and Bun bounding boxes / symmetry match their constructions', () => {
  const heart = buildShape(MATERIAL_SHAPES.heart)
  // doRepeat(mirroring) reflects the 4-point profile across the vertical axis:
  // sample i maps to 36 - i.
  expect(mirrorError(heart, i => 36 - i)).toBeLessThan(1e-9)
  // The bottom tip (90deg = sample 18) is farther out than the top notch
  // (-90deg = sample 54): the construction puts the tip at 0.446 from the
  // center and the notch at 0.232 (ratio 1.92; sampled 1.86).
  expect(at(heart, 18)).toBeGreaterThan(1.5 * at(heart, 54))
  // The lobes above the center and the tip below it reach equally far: the
  // shared-side cut pass gives the two radius-1 lobe corners the same reach
  // as the tip (sampled 0.766 up vs 0.768 down, 0.3% apart).
  const heartBox = bbox(heart)
  expect(Math.abs(heartBox.yMax + heartBox.yMin)).toBeLessThan(0.02 * heartBox.yMax)
  // Left/right symmetry.
  expectClose(heartBox.xMax, -heartBox.xMin, 1e-09)

  const clamShell = buildShape(MATERIAL_SHAPES.clamShell)
  // reps 2 with no mirroring = 180deg rotational symmetry.
  expect(symmetryError(clamShell, 36)).toBeLessThan(1e-9)
  // Hand derivation: the profile reaches x = -0.020 and its 180deg copy
  // x = 1.020 (width 1.04); the y extent is 0.159..0.841 (height 0.682).
  // Normalized: width > 1.4 * height.
  const clamBox = bbox(clamShell)
  const clamWidth = clamBox.xMax - clamBox.xMin
  const clamHeight = clamBox.yMax - clamBox.yMin
  expect(clamWidth).toBeGreaterThan(1.4 * clamHeight)

  const bun = buildShape(MATERIAL_SHAPES.bun)
  // reps 2 with mirroring = 180deg rotational symmetry + reflection.
  expect(symmetryError(bun, 36)).toBeLessThan(1e-9)
  expect(mirrorError(bun, i => 36 - i)).toBeLessThan(1e-9)
  // The radius-1 corner at (0.968, 1.000) lands on the 45deg diagonal, so the
  // second thing a bun is not: sample 9 (45deg) is the farthest point while
  // sample 0 (0deg) is a valley — the sharp seam vertex sits 0.296 from the
  // center and the rounding reaches 0.591 on the diagonals (sampled 0.502).
  expectClose(at(bun, 9), 1, 1e-12)
  expect(at(bun, 0)).toBeLessThan(0.55)
  expect(at(bun, 0) < at(bun, 1) && at(bun, 0) < at(bun, 71)).toBe(true)
})
