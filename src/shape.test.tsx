/**
 * Shape library tests — the 35 androidx `MaterialShapes` constructions
 * vendored in `tokens/material-shapes.json` and expanded by `shape.ts`.
 *
 * Three kinds of coverage:
 * - the library pin (35 official names; 28 renderable, 7 smoothing-blocked),
 * - expansion invariants for every renderable construction (72-vertex radius
 *   table, max radius exactly 1, finite positive radii, toVertices agrees),
 * - spot geometry derived INDEPENDENTLY from the androidx formulas (not read
 *   back from buildShape), so a re-derivation bug fails a real assertion.
 *
 * The 7 LoadingIndicator tables also get a recorded radius-table hash: the
 * library expansion must not perturb the indicator geometry.
 */

import { expect, test } from "nsh/test";

import {
  LOADING_INDICATOR_SHAPES,
  MATERIAL_SHAPES,
  MATERIAL_SHAPE_BLOCKERS,
  MATERIAL_SHAPE_NAMES,
  VERTEX_COUNT,
  buildShape,
  toVertices,
  type MaterialShapeDef,
  type Shape,
} from "./shape";

/** The 35 public vals of androidx `MaterialShapes`, in declaration order
 * (MaterialShapes.kt:192-329), keyed like the token file. */
const OFFICIAL_NAMES = [
  "circle",
  "square",
  "slanted",
  "arch",
  "fan",
  "arrow",
  "semiCircle",
  "oval",
  "pill",
  "triangle",
  "diamond",
  "clamShell",
  "pentagon",
  "gem",
  "sunny",
  "verySunny",
  "cookie4Sided",
  "cookie6Sided",
  "cookie7Sided",
  "cookie9Sided",
  "cookie12Sided",
  "ghostish",
  "clover4Leaf",
  "clover8Leaf",
  "burst",
  "softBurst",
  "boom",
  "softBoom",
  "flower",
  "puffy",
  "puffyDiamond",
  "pixelCircle",
  "pixelTriangle",
  "bun",
  "heart",
];

/** Constructions whose corners carry smoothing != 0 — transcribed but not
 * resolvable without androidx.graphics.shapes (plan §2.2). */
const BLOCKED_NAMES = ["arrow", "diamond", "fan", "gem", "ghostish", "slanted", "softBoom"];

const buildable = (name: string): boolean => MATERIAL_SHAPES[name].status !== "blocked";

/** nsh/test has no toBeCloseTo: compare the absolute difference. */
function expectClose(actual: number, expected: number, tolerance: number): void {
  expect(Math.abs(actual - expected)).toBeLessThan(tolerance);
}

/** A + b mod 72, for the rotational/mirror symmetry checks. */
const at = (table: Shape, index: number): number => table[((index % 72) + 72) % 72];

/** Largest |r[i] - r[i + offset]| over one full turn. */
function symmetryError(table: Shape, offset: number): number {
  let error = 0;
  for (let i = 0; i < table.length; i++) {
    error = Math.max(error, Math.abs(table[i] - at(table, i + offset)));
  }
  return error;
}

/** Largest |r[i] - r[mirrorIndex(i)]| for a mirror mapping. */
function mirrorError(table: Shape, mirrorIndex: (i: number) => number): number {
  let error = 0;
  for (let i = 0; i < table.length; i++) {
    error = Math.max(error, Math.abs(table[i] - at(table, mirrorIndex(i))));
  }
  return error;
}

/** Number of disjoint angular clusters of samples above `threshold`. */
function clusterCount(table: Shape, threshold: number): number {
  let clusters = 0;
  let inside = false;
  for (let i = 0; i < table.length * 2; i++) {
    const high = at(table, i) > threshold;
    if (high && !inside) clusters += 1;
    inside = high;
  }
  // The doubled pass merges a cluster that wraps index 71 -> 0.
  return Math.min(clusters, table.length) / 2;
}

function bbox(table: Shape): { xMin: number; xMax: number; yMin: number; yMax: number } {
  const points = toVertices(table);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return {
    xMin: Math.min(...xs),
    xMax: Math.max(...xs),
    yMin: Math.min(...ys),
    yMax: Math.max(...ys),
  };
}

/** FNV-1a over the radii formatted at 1e-9, so a re-derivation that shifts
 * the indicator geometry by even one grid sample fails. */
function fingerprint(table: Shape): string {
  let hash = 0x811c9dc5;
  const text = table.map((radius) => radius.toFixed(9)).join("|");
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

test("library pin: 35 official MaterialShapes are vendored — 28 renderable, 7 smoothing-blocked", () => {
  expect([...MATERIAL_SHAPE_NAMES].sort()).toEqual([...OFFICIAL_NAMES].sort());
  expect(MATERIAL_SHAPE_NAMES.length).toBe(35);
  expect(Object.keys(MATERIAL_SHAPES).length).toBe(35);
  expect(Object.keys(MATERIAL_SHAPE_BLOCKERS).sort()).toEqual(BLOCKED_NAMES);
  expect(MATERIAL_SHAPE_NAMES.filter(buildable).length).toBe(28);

  // Every official name resolves to a vendored construction; the blocked
  // entries carry their exact reason.
  for (const name of OFFICIAL_NAMES) {
    const def: MaterialShapeDef = MATERIAL_SHAPES[name];
    expect(def !== undefined).toBe(true);
    if (def.status === "blocked") {
      expect(typeof def.blocker).toBe("string");
    }
  }
});

test("expansion: every renderable construction yields a 72-vertex radius table with max radius exactly 1", () => {
  for (const name of MATERIAL_SHAPE_NAMES) {
    if (!buildable(name)) continue;
    const table = buildShape(MATERIAL_SHAPES[name]);
    expect(table.length).toBe(VERTEX_COUNT);
    // Normalization contract: the construction's farthest sample IS 1.
    expect(Math.max(...table)).toBe(1);
    for (const radius of table) {
      expect(Number.isFinite(radius)).toBe(true);
      expect(radius > 0).toBe(true);
      expect(radius <= 1).toBe(true);
    }
    // toVertices is the same table on the shared angular grid.
    const points = toVertices(table);
    expect(points.length).toBe(VERTEX_COUNT);
    for (let i = 0; i < table.length; i++) {
      expectClose(Math.hypot(points[i][0], points[i][1]), table[i], 1e-12);
    }
  }
});

test("blocked: smoothing != 0 constructions throw instead of being silently approximated", () => {
  for (const name of BLOCKED_NAMES) {
    const def = MATERIAL_SHAPES[name];
    expect(def.status).toBe("blocked");
    expect(() => buildShape(def)).toThrow("smoothing");
    expect(() => buildShape(def)).toThrow("androidx.graphics.shapes");
  }
});

test("geometry: Square is a rounded 1x1 with the corner arc at the diagonal", () => {
  const square = buildShape(MATERIAL_SHAPES.square);
  // §2.3 model, derived by hand: corner rounding r = 0.3 on a unit square puts
  // the corner-arc center at (0.2, 0.2), so the diagonal reaches
  // 0.2*sqrt(2) + 0.3 = 0.582843 and the edge midpoints stay at 0.5. After
  // max-radius normalization: edge/axis = 0.5 / 0.582843 = 0.857864.
  const axis = 0.5 / (0.2 * Math.SQRT2 + 0.3);
  expectClose(at(square, 0), axis, 0.001);
  // 4-fold rotational symmetry on the 5-degree grid (90deg = 18 samples).
  expect(symmetryError(square, 18)).toBeLessThan(1e-9);
  // The corner bisectors (45deg = 9 samples) are the farthest samples.
  expectClose(at(square, 9), 1, 1e-12);
  expectClose(at(square, 27), 1, 1e-12);
  expectClose(at(square, 45), 1, 1e-12);
  expectClose(at(square, 63), 1, 1e-12);
  // A square, not a diamond: the x/y extents agree.
  const box = bbox(square);
  expectClose(box.xMax, box.yMax, 1e-12);
  expectClose(box.yMax, axis, 0.001);
});

test("geometry: Triangle is equilateral — 3-fold symmetry, side midpoints at inradius/max, apexes at 1", () => {
  const triangle = buildShape(MATERIAL_SHAPES.triangle);
  // 3-fold rotational symmetry (120deg = 24 samples).
  expect(symmetryError(triangle, 24)).toBeLessThan(1e-9);

  // Hand derivation: unit-circumradius triangle, interior angle 60deg. The
  // 0.2 corner arc's center sits r/sin(30deg) = 0.4 inside the apex, so the
  // rounded apex reaches 1 - 0.4 + 0.2 = 0.8 (the table's max -> 1). The side
  // midpoints are the inradius 0.5 away, i.e. 0.5 / 0.8 = 0.625 normalized.
  const sideRadius = 0.5 / 0.8;
  // rotateNeg90 puts apexes at 60deg, 180deg, 300deg -> samples 12/36/60 and
  // side midpoints at 0deg, 120deg, 240deg -> samples 0/24/48.
  for (const apex of [12, 36, 60]) expectClose(at(triangle, apex), 1, 1e-12);
  for (const side of [0, 24, 48]) expectClose(at(triangle, side), sideRadius, 0.001);
  expectClose(Math.min(...triangle), sideRadius, 0.001);
});

test("geometry: Cookie6/7/12 carry n teeth and 2n construction vertices", () => {
  const cookies: [string, number][] = [
    ["cookie6Sided", 6],
    ["cookie7Sided", 7],
    ["cookie12Sided", 12],
  ];
  for (const [name, teeth] of cookies) {
    const table = buildShape(MATERIAL_SHAPES[name]);
    expect(clusterCount(table, 0.98)).toBe(teeth);
    // The underlying n-gon has 2n vertices: 2 profile points x n repetitions
    // for the customPolygon cookie, numVerticesPerRadius*2 for the star ones.
    const shape = MATERIAL_SHAPES[name].shape;
    const constructionVertices = shape.kind === "custom" ? shape.points.length * shape.reps : 0;
    const starVertices = shape.kind === "star" ? shape.numVerticesPerRadius * 2 : 0;
    expect(constructionVertices + starVertices).toBe(2 * teeth);
  }
});

test("geometry: Heart, ClamShell and Bun bounding boxes / symmetry match their constructions", () => {
  const heart = buildShape(MATERIAL_SHAPES.heart);
  // doRepeat(mirroring) reflects the 4-point profile across the vertical axis:
  // sample i maps to 36 - i.
  expect(mirrorError(heart, (i) => 36 - i)).toBeLessThan(1e-9);
  // The bottom tip (90deg = sample 18) is farther out than the top notch
  // (-90deg = sample 54): the construction puts the tip at 0.446 from the
  // center and the notch at 0.232 (ratio 1.92; sampled 1.86).
  expect(at(heart, 18)).toBeGreaterThan(1.5 * at(heart, 54));
  // The lobes reach further above the center than the tip reaches below it.
  const heartBox = bbox(heart);
  expect(-heartBox.yMin).toBeGreaterThan(heartBox.yMax);
  // Left/right symmetry.
  expectClose(heartBox.xMax, -heartBox.xMin, 1e-09);

  const clamShell = buildShape(MATERIAL_SHAPES.clamShell);
  // reps 2 with no mirroring = 180deg rotational symmetry.
  expect(symmetryError(clamShell, 36)).toBeLessThan(1e-9);
  // Hand derivation: the profile reaches x = -0.020 and its 180deg copy
  // x = 1.020 (width 1.04); the y extent is 0.159..0.841 (height 0.682).
  // Normalized: width > 1.4 * height.
  const clamBox = bbox(clamShell);
  const clamWidth = clamBox.xMax - clamBox.xMin;
  const clamHeight = clamBox.yMax - clamBox.yMin;
  expect(clamWidth).toBeGreaterThan(1.4 * clamHeight);

  const bun = buildShape(MATERIAL_SHAPES.bun);
  // reps 2 with mirroring = 180deg rotational symmetry + reflection.
  expect(symmetryError(bun, 36)).toBeLessThan(1e-9);
  expect(mirrorError(bun, (i) => 36 - i)).toBeLessThan(1e-9);
  // The radius-1 corner at (0.968, 1.000) lands on the 45deg diagonal, so the
  // second thing a bun is not: sample 9 (45deg) is the farthest point while
  // sample 0 (0deg) is a valley.
  expectClose(at(bun, 9), 1, 1e-12);
  expect(at(bun, 0)).toBeLessThan(0.5);
});

test("indicator regression: the 7 cycle tables are untouched by the 35-shape library", () => {
  const ordered = ["softBurst", "cookie9Sided", "pentagon", "pill", "sunny", "cookie4Sided", "oval"];
  expect(LOADING_INDICATOR_SHAPES.length).toBe(7);
  const recorded = [
    "399de60b",
    "11ef92d0",
    "c49cb7a3",
    "a4f8a63b",
    "8ddedf2b",
    "0858a88b",
    "f6dd93ab",
  ];
  for (let i = 0; i < ordered.length; i++) {
    const rebuilt = buildShape(MATERIAL_SHAPES[ordered[i]]);
    expect(rebuilt).toEqual(LOADING_INDICATOR_SHAPES[i]);
    expect(fingerprint(rebuilt)).toBe(recorded[i]);
  }
});
