# Expressive geometry plan — LoadingIndicator official shape set + wavy-ring topology

**Design brief only (no implementation).** Scope: the infrastructure wave that
upgrades `src/foundation/shape.ts` to the official LoadingIndicator shape-morphing
set, and re-rules the wavy-ring indeterminate topology. Written against the
vendored references (hub snapshot 2026-05-21; androidx material3 sources,
generated token file header `VERSION: v0_7_0`, handwritten files © 2024) and
the current code (`src/foundation/shape.ts`, `src/components/loading-indicator/index.tsx`,
`src/components/loading-indicator/tokens.json`, `src/components/progress/index.tsx`). Source
hierarchy per repo rules: hub spec wins; androidx is implementation evidence;
hub-vs-androidx conflicts are marked, never merged.

---

## 0. Executive summary

1. **The "7 shapes" claim is verified** — three independent sources agree
   (hub guidelines anatomy, hub overview video caption, androidx
   `IndeterminateIndicatorPolygons`). The seven, in cycle order: **SoftBurst →
   Cookie9Sided → Pentagon → Pill → Sunny → Cookie4Sided → Oval**, closing
   back to SoftBurst (7 shapes → 7 morphs). The Material shape *library* is
   35 shapes; the indicator uses 7 of them.
2. **All 7 shapes are star-convex about their centroid and all 7 use
   corner smoothing = 0** (radius-only rounding). This makes the current
   shape.ts architecture — radius tables on a shared angular grid, morph =
   per-vertex radius lerp — *sufficient for a faithful transcription*, needing
   only (a) the corner-arc math (tangent circular arcs, no smoothing cubics)
   and (b) a finer shared grid (~72 vertices @ 5° vs today's 24 @ 15°).
3. Recommended path: **Option A — radius-table fidelity upgrade** (keeps the
   zero-JS native keyframe architecture, small diff to loading-indicator.tsx).
   The exact-fidelity alternative (Option B: cubic `RoundedPolygon` outlines +
   androidx's feature-matched `Morph`) is documented but **gated on vendoring
   `androidx.graphics.shapes`** — its internals are NOT in the vendored
   references, so its corner-cubic and morph-matching math is currently
   reconstruction, not evidence.
4. Motion: androidx paces the indeterminate loop as **spring(dampingRatio 0.6,
   stiffness 200) per morph on a fixed 650 ms cadence with a hold** between
   settle and the next morph start. The current continuous linear sweep has no
   hold — a visible fidelity gap. Both a pure-native fix (ramp-Bézier + hold
   plateau keyframes) and an exact per-morph spring loop are sketched; the
   native one is recommended.
5. Wavy-ring: clarified that the official **LoadingIndicator contains no ring
   and no wave** (it is a filled morphing shape); the "wavy-ring indeterminate
   topology" belongs to `CircularWavyProgress` (`progress.tsx`), where the
   current closed-loop ring is a DOCUMENTED APPROXIMATION of androidx's
   rotating wavy arc. Three options + recommendation (segment-gated rotating
   arc as a static node graph) in §3.

---

## 1. The official shape set (verified)

### 1.1 Count: 7 — confirmed

| Source | Statement | Path |
| --- | --- | --- |
| Hub guidelines (lastmod 2026-02-05) | "The active indicator is a looping shape morph sequence composed of seven unique Material 3 shapes." | `.agents/skills/material-3/references/md3-reference-hub/docs/components/loading-indicator/guidelines.md:95` |
| Hub overview video alt text | "A looping sequence of morphs between **7 different shapes** in a darker color, sitting on a circular background container in lighter color." | `…/loading-indicator/overview.md:28` |
| androidx | `IndeterminateIndicatorPolygons` KDoc: "By default, an indeterminate loading indicator will morph between **seven shapes**" | `.agents/skills/material-3/references/androidx-material3/LoadingIndicator.kt:542-548` |

No conflicts on the count. The missing local/remote images (hub asset
`.png`s) are NOT evidence of omission — the token table + anatomy text carry
the numeric spec.

### 1.2 The seven shapes, in cycle order (verbatim androidx constructions)

All quotes from `…/androidx-material3/MaterialShapes.kt`. Every public shape
is `.normalized()` (KDoc: "each `RoundedPolygon` in this class is
normalized"); corners are `CornerRounding(radius, smoothing)` — **every
rounding used by the 7 passes `radius` only, i.e. the default `smoothing`
(the second `CornerRounding` parameter) is 0 or absent**. `customPolygon`
repeats a half-profile `reps` times around center `(0.5, 0.5)`, optionally
`mirroring` (reflection, `doRepeat` at the file bottom).

| # | Shape | androidx construction (verbatim numbers) |
| --- | --- | --- |
| 1 | **SoftBurst** | `customPolygon([ (0.193, 0.277) r=.053, (0.176, 0.055) r=.053 ], reps=10)` — 20 vertices, a 10-point near-sharp burst |
| 2 | **Cookie9Sided** | `RoundedPolygon.star(numVerticesPerRadius = 9, innerRadius = .8f, rounding = cornerRound50).transformed(rotateNeg90)` — `cornerRound50 = CornerRounding(radius = .5f)` |
| 3 | **Pentagon** | `customPolygon([ (0.500, −0.009) r=.172, (1.030, 0.365) r=.164, (0.828, 0.970) r=.169 ], reps=1, mirroring=true)` |
| 4 | **Pill** | `customPolygon([ (0.961, 0.039) r=.426, (1.001, 0.428) unrounded, (1.000, 0.609) r=1.000 ], reps=2, mirroring=true)` — a stadium |
| 5 | **Sunny** | `RoundedPolygon.star(numVerticesPerRadius = 8, innerRadius = .8f, rounding = cornerRound15)` — `cornerRound15 = CornerRounding(radius = .15f)` |
| 6 | **Cookie4Sided** | `customPolygon([ (1.237, 1.236) r=.258, (0.500, 0.918) r=.233 ], reps=4)` |
| 7 | **Oval** | `RoundedPolygon.circle().transformed(Matrix().apply { scale(1f, 0.64f) }).transformed(rotateNeg45)` — circle = `RoundedPolygon.circle(numVertices = 10)` |

Sequence wiring (`LoadingIndicator.kt:548-556`, list order = draw order;
`buildMorphSequence(…, circularSequence = true)` at `:614-626` adds the
closing morph "from the last shape to the first shape" — **7 shapes → 7
morphs**, `Morph(polygons[i].normalized(), polygons[i+1].normalized())`).

Version notes: `MaterialShapes.kt` and `LoadingIndicator.kt` are handwritten
(© 2024, no VERSION header — values are not generated-code rows);
`LoadingIndicatorTokens.kt` carries `VERSION: v0_7_0`. Do not silently merge
shape numbers from other versions of the library if re-vendored later.

### 1.3 Library context: 35 shapes (hub ↔ androidx agree)

- Hub: "M3 has 35 shapes to easily apply to designs" (image caption,
  `…/docs/styles/shape/overview-principles.md:66`); "Added **35 new shapes**
  and shape morphing to Material Shape Library … and Jetpack Compose"
  (`:48`).
- androidx `MaterialShapes` companion declares exactly 35 public shapes
  (`Circle` … `Heart`, `MaterialShapes.kt:324-636`).
- The other 28 shapes (incl. the smoothing ≠ 0 ones like Slanted `.811`,
  Gem `.778`, Ghostish `.106`, Puffy) are OUT of scope for the indicator but
  define the shape of the L1 data model (§4): the schema must carry a
  `smoothing` field even though the 7 in-use shapes leave it 0.

### 1.4 Determinate pair (recorded; not exposed)

`DeterminateIndicatorPolygons = [Circle.transformed(rotateZ(360f / 20)),
SoftBurst]` with the comment "Rotating the circle gets us a smoother morphing
to the soft-burst shapes, which is also being rotated at the same angle"
(`LoadingIndicator.kt:566-573`); `circularSequence = false` → 1 morph driven
by progress, rotation `−progressValue * 180` (counterclockwise). The hub
variant table has no determinate configuration and guidelines say "Don't
transition a loading indicator into a progress indicator" — the repo's
`notExposed.determinate` ruling stands; recorded here because its alignment
trick (pre-rotating a shape so morph features line up) also informs the
indeterminate grid phase tuning (§5, open question).

---

## 2. Math model → nsh Canvas mapping

### 2.1 What the vendored sources PROVE about the androidx API

From `MaterialShapes.kt` + `LoadingIndicator.kt` usage only:

- `RoundedPolygon(numVertices, rounding?, perVertexRounding?, centerX?,
  centerY?)` — vertices on a circle about a center; per-vertex
  `CornerRounding`.
- `RoundedPolygon.rectangle(width, height, rounding?/perVertexRounding?)`,
  `.circle(numVertices = 10)`, `.star(numVerticesPerRadius, innerRadius,
  rounding?, …)`.
- `CornerRounding(radius, smoothing)` — radius in the polygon's coordinate
  units (normalized space ≈ 0..1+), smoothing 0..1.
- `.normalized()`, `.transformed(Matrix)` (rotateZ / scale), 
  `.calculateBounds(FloatArray)`, `.calculateMaxBounds(FloatArray)`.
- `Morph(start, end)`; `Morph.toPath(progress, path, startAngle)` and
  `RoundedPolygon.toPath(path, startAngle, repeatPath, closePath)` — the ONLY
  readout is **a `Path`**, i.e. straight segments + cubic Béziers.
- Engineering facts: `Morph` construction is cached ("Building Morphs is
  expensive", LruCache size 8, `LoadingIndicator.kt:596-600,708`);
  `calculateScaleFactor` = min over shapes of max(bboxW/maxBoundsW,
  bboxH/maxBoundsH) so rotating shapes never clip (`:630-655`); the draw
  scales by `size × scaleFactor × ActiveIndicatorScale(38/48)` and centers
  (`processPath`, `:657-676`).

### 2.2 Evidence gap (flagged, not silently filled)

**`androidx.graphics.shapes` internals are NOT vendored.** The corner-cubic
parametrization (how `radius`/`smoothing` produce control points), the
feature-list model, and `Morph`'s feature matching/padding algorithm live in
that library (AOSP `androidx.graphics`), which the skill does not carry.
Everything below that depends on those internals is marked **[reconstruction
— verify]**. Cheapest fix: vendor `androidx.graphics.shapes`'s
`RoundedPolygon.kt` / `Morph.kt` next to `MaterialShapes.kt` before any
Option B work (§5, coordinator action).

### 2.3 Corner parametrization

**[Reconstruction — verify]** General model per the library's public docs:
each corner with rounding `r` and smoothing `s` replaces the sharp vertex with
cubic Bézier(s); `smoothing` slides the curve's start/end along the adjacent
edges (0 = a compact corner arc tangent to both edges, 1 = the curve consumes
most of both edges); `r` is capped at half the shorter adjacent edge. `toPath`
emits lines + cubics.

**What the 7-shape set actually needs: smoothing = 0 everywhere** (verified
against every `CornerRounding` in §1.2). With smoothing 0 the corner
degenerates to a **tangent circular arc** of radius `r` inscribed at the
vertex — first-order geometry (inset the two edges by r, meet the offset
lines, the arc spans between the tangent points). This is implementable in
pure TS with no reference source, and its numeric output can be
cross-checked visually against the hub's shape image and the Figma kit.

### 2.4 Morph interpolation — two architectures

**Option A — radius-table morph on a fine shared grid (recommended).**
Observe: **all 7 shapes are star-convex about their centroid** (each ray from
the centroid crosses the boundary exactly once — true of the burst, the two
cookies, the pentagon, the stadium, the 8-star, and the ellipse). Therefore
each shape IS a radius function r(θ), and:

- expand the androidx construction (`doRepeat` rotation/mirroring → vertex
  list → tangent-arc corners → closed outline),
- sample the outline onto a shared grid of **72 angles (5° step)**, normalize
  max radius to 1 (shape.ts's existing contract),
- a morph is a per-vertex radius lerp — **provably self-intersection-free**
  (same argument already documented in shape.ts's header for the 24-vertex
  approximations), and per-vertex lerp = exactly what
  `AnimatedValue.interpolate` keyframes do natively today.

Fidelity cost vs androidx's cubics: radial sampling quantizes boundary detail
(a 0.15-radius corner spans ~8.6° at radius ~1 → ~2 samples under-cut at 5°;
72 vertices keeps the polyline error well under 1% of the 38 pt draw size).
Visual risk concentrated on Cookie4Sided (sharpest inner/outer ratio ≈ 0.40);
mitigation: 90 vertices (4°) if the CDP visual check disagrees.

Runtime cost (QuickJS, one-time per record): expand 7 shapes ≈ 7 × (≤20
vertices × arc sampling) → trivial; the animate graph grows from today's
24×2 to 72×2 `interpolate` nodes (~144) — same class as the existing graph,
see §5 for measurement note.

**Option B — cubic outlines + feature-matched morphs (exact, gated).**
Transcribe shapes as cubic outlines (`toPath`-equivalent), then implement
`Morph`'s feature matching **[reconstruction — verify]**: align corner/edge
feature counts between the two polygons (pad shorter feature lists), pair
features, lerp paired cubics coordinate-wise. Output = a fixed count of
`bezierCurveTo` segments — which **would** still be native-keyframable
(constant cubic count ⇒ constant node graph), so Option B does not change the
animation architecture, only the geometry fidelity of morph *intermediates*
(androidx matches features — a pentagon corner flows into a cookie tooth —
while radius-lerp fades features radially). Gated on vendoring
`androidx.graphics.shapes` (§2.2) and on someone owning ~1–2 k lines of
careful port + tests. **Recommendation: A now; B only if the CDP visual diff
of A's intermediates fails the coordinator's bar.**

### 2.5 Concept → nsh Canvas 2D mapping (evidence-checked)

| Concept | Canvas call | Engine evidence |
| --- | --- | --- |
| Sampled outline / morph frame | `moveTo` / `lineTo` × N + `closePath` with `CanvasNumber` = `number \| AnimatedNode` coordinates | `crates/nsh-core/src/js/canvas.rs:363` (`export type CanvasNumber = number \| AnimatedNode`); `CV_MOVE_TO`/`CV_LINE_TO` ops, `crates/nsh-core/src/canvas.rs:59-64` |
| Cubic corners / Option B morphs | `bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)` — node-carrying | `crates/nsh-core/src/canvas.rs:69-73`; declared in `crates/nsh-js/src/canvas.rs:1534` region |
| Morph timeline | ONE `AnimatedValue` sweeping 0→7; per-coordinate `interpolate({ inputRange: [0..7], outputRange: 8 values })` — the existing `morphKeyframes` pattern, unchanged | `src/foundation/shape.ts` (morphKeyframes); `src/components/loading-indicator/index.tsx` draw loop; interpolate/extrapolate semantics `website/docs/animation.md:546-584` |
| Spring-shaped ramp + hold per morph | Per-segment `easing` on `keyframes` frames (`KeyframeValue { offset, value, easing }`) — cubic-Bézier approximating the d0.6/s200 spring, then a plateau frame | `.nsh/types/nsh/index.d.ts:990-1006` (Easing = name \| `[x1,y1,x2,y2]` \| curve \| steps); `progress.tsx:382-405` (linePositionNode) precedent |
| Exact per-morph spring (alternative) | `value.spring(1, { stiffness: 200, damping: 0.6·2·√200 ≈ 16.97, mass: 1 })` awaited in an async loop, `set(0)` + index advance on finish, cadence `max(650 ms, settle)` — JS wakes ~2–3×/s, never per frame | `.nsh/types/nsh/index.d.ts:1221` (`spring(to, { stiffness, damping, mass, velocity }): Promise<boolean>`); damping-conversion formula **[reconstruction — verify]** (Compose dampingRatio→absolute damping) |
| Rotation (morph·90° ramp + global 4666 ms spin) | `cx.rotate(node)` — already implemented; plateau keyframes hold the snapped quarter-turns exactly like androidx's `morphRotationTargetAngle` | `src/components/loading-indicator/index.tsx` (rotation = morph.mul(QUARTER_TURN).add(spin…)); androidx `rotate(progress * 90 + morphRotationTargetAngle + globalRotation.value)` (`LoadingIndicator.kt:517-521`) |
| Static scale + centering | `cx.scale(s, s)` once per record (normalized-to-unit-circle shapes make androidx's `calculateScaleFactor`/maxBounds unnecessary — unit-circumscribed shapes are rotation-safe by construction) | `src/components/loading-indicator/index.tsx` (pathRadius); androidx `processPath` `LoadingIndicator.kt:657-676` |
| Corner roundness polish | `lineJoin: "round"` + compensating stroke (today's CORNER_FRACTION 0.075 stand-in) can SHRINK once real corner arcs exist — rule: keep a small stroke (≈0.01) or none; coordinator rule needed (§5) | `src/components/loading-indicator/index.tsx` (fill + stroke comment) |

**What the engine cannot express (with evidence):**

1. **Per-frame-varying point/segment counts.** A draw records a FIXED op list
   (`DrawState`/`Recording`, `crates/nsh-js/src/canvas.rs:238,144-146`); a
   re-record requires running JS. Anything whose *topology* changes per frame
   (the wavy arc's sweep — §3) must be emulated with fixed topology +
   zero-width strokes (`segmentWidth` precedent, `src/components/progress/index.tsx:438-459`)
   or JS re-recording.
2. **Node-carrying SVG path data.** `Path2D("M…")` is parsed natively from a
   static string (`crates/nsh-js/src/canvas.rs:1442-1462` region; `Op` list in
   `crates/nsh-core/src/canvas.rs:1412-1442`) — morphs CANNOT ride a `d`
   string; they must be recorded as explicit node-carrying calls.
3. **Fresh spring per keyframe segment.** A keyframe segment carries one fixed
   `Easing`, not a spring solve (`.nsh/types/nsh/index.d.ts:990-1006`); hence
   the two spring strategies in the table above.
4. Pixel readback / filters / SVG images (`website/docs/canvas.md` "The
   supported set") — irrelevant here but bounds the escape hatches.

---

## 3. Wavy-ring indeterminate topology

### 3.1 Scope clarification (coordinator note)

The official **LoadingIndicator has no ring and no wave** — it is a filled
morphing shape (hub anatomy: active indicator + optional circle container).
The "wavy-ring indeterminate topology" lives in **`CircularWavyProgress`**
(`src/components/progress/index.tsx`), whose indeterminate form is a DOCUMENTED
APPROXIMATION: the current build draws a **closed wavy ring with the wave
traveling**; androidx drives a **rotating wavy arc**. The two components stay
distinct in androidx (different defaults, different choreography) — the wave
in the hub's shape principles is explicitly "not a strict symbol of
progression" (`…/styles/shape/overview-principles.md:115`). Analysis below
covers the CircularWavyProgress question; nothing in it changes the
LoadingIndicator plan.

### 3.2 Current implementation (cited)

`IndeterminateWavyRing` (`src/components/progress/index.tsx:1254-1319`): fixed vertex grid
(`waves × 8` samples over 2π), radius `r(θ) = r + amplitude·sin(waves·θ −
2π·phase)` as static `sinNode` chains, midpoint-quadratic polyline, traveling
phase 1 λ/s (the official `waveSpeed` default), constant amplitude, NO track
unless `trackColor` passed. Header + `tokens/progress.json`
(`motion.wavy.circularIndeterminateApproximation`) record why: "a
per-frame-varying arc topology cannot be expressed as a fixed nsh node graph
(the vertex count would change with the sweep) … revisit if the canvas gains
per-frame path re-recording."

### 3.3 Official choreography (androidx evidence, hub-silent)

The indeterminate wavy ring "runs the SAME global/additional-rotation +
progress animations as the flat indeterminate ring" (`tokens/progress.json:133`
citing `internal/CircularWavyProgressModifiers.kt`): the 6 s cycle — global
rotation 0→1080° linear, +360° in four 90°/300 ms EmphasizedDecelerate steps,
arc sweep 0.1→0.87→0.1 (Standard easing) — with the wave riding the arc, round
caps at the arc ends, no track by default. The FLAT ring indeterminate is
already faithfully implemented in this repo (`progress.tsx` header "Circular:
the 6s cycle…"); only the wavy variant approximates.

### 3.4 Options + recommendation

**Option 1 — keep the closed loop (status quo).** Zero work; documented
approximation. Divergence: no arc sweep, no 6 s rotation choreography — the
ring reads as "spinning texture" rather than androidx's sweeping arc.

**Option 2 — segment-gated rotating wavy arc, static node graph
(recommended).** Keep a fixed vertex grid over 2π; make the ARC live in the
node math:
- a rotating start angle `rot(t)` and sweeping length `sweep(t)` (both
  existing keyframe nodes: reuse the flat ring's exact 6 s rotation/progress
  values),
- per-sample arc-length coordinate `d_i(t) = clamp(((θ_i − rot(t)) mod 2π)·r,
  0, sweep(t)·r)` — piecewise `interpolate` nodes (the `segmentStartAfter` /
  piecewise-knot precedent, `progress.tsx:407-434`),
- radius `r_i = r + amplitude·sin(k·d_i(t) − 2π·phase(t))` — wave rides ARC
  LENGTH from the arc start (androidx semantics), exactly expressible with
  the existing `sinNode` chains,
- visibility per SEGMENT via animated **stroke widths** that fade to 0
  outside the arc span (the linear indeterminate's `segmentWidth` trick
  applied angularly; a zero-width stroke renders nothing, `progress.tsx:438-443`),
- split the ring into ~9–14 stroked sub-paths so caps/fades are
  segment-granular.

Approximation residue: round caps land mid-segment (fade granularity ≈ one
segment ≈ 25–40°); node-graph cost ≈ samples × ~6 nodes + segments × ~3 —
same order as the existing linear indeterminate graph. This closes the
`circularIndeterminateApproximation` debt with zero JS per frame.

**Option 3 — JS re-record per frame (`requestAnimationFrame`).** The engine
exposes rAF as a global "following the display", explicitly for "what cannot
be described ahead of time" (`website/docs/animation.md:823-825`); a draw
re-runs when a signal it reads changes (`website/docs/canvas.md`). Exact
geometry, but per-frame JS + full re-record churn (docs: "Anything that can be
an animated value should be one") — QuickJS GC pressure at 60 fps for ~90
`lineTo`/frame is unmeasured. Fallback only, if Option 2's caps/fades fail
visual review.

**Recommendation: Option 2**, gated on a coordinator ruling that the added
node graph is acceptable; keep Option 1 as the shipped fallback if the wave
node count busts the perf budget on the low-end target.

---

## 4. shape.ts API sketch + L1 data placement

### 4.1 Types + signatures (fits repo conventions: pure data + pure functions, tests pin helpers)

Existing exports (`Shape`, `Vertex`, `star`, `squircle`, `CIRCLE`,
`SOFT_STAR_4`, `SQUIRCLE`, `SOFT_STAR_6`, `toVertices`,
`morphPolygonPoints`, `morphKeyframes`, `VERTEX_COUNT`, `STEP_DEGREES`) stay
for compatibility (importers today: `loading-indicator.tsx`, `index.ts`
re-export, `loading-indicator.test.tsx` which pins `VERTEX_COUNT === 24` —
test updates belong to the implementing wave).

```ts
// ── L1-backed shape constructions (data lives in tokens JSON, §4.2) ──

/** Corner rounding, verbatim androidx CornerRounding(radius, smoothing). */
export interface CornerRounding { readonly radius: number; readonly smoothing?: number }

/** One point of a customPolygon half-profile: position + optional corner. */
export interface ProfilePoint { readonly x: number; readonly y: number; readonly corner?: CornerRounding }

/** A Material shape construction, transcribed 1:1 from MaterialShapes.kt. */
export type MaterialShape =
  | { readonly kind: "polygon"; readonly numVertices: number;
      readonly rounding?: CornerRounding;               // polygon-grid constructor
      readonly perVertexRounding?: readonly (CornerRounding | undefined)[] }
  | { readonly kind: "rectangle"; readonly width: number; readonly height: number;
      readonly rounding?: CornerRounding;
      readonly perVertexRounding?: readonly (CornerRounding | undefined)[] }
  | { readonly kind: "star"; readonly numVerticesPerRadius: number;
      readonly innerRadius: number; readonly rounding?: CornerRounding }
  | { readonly kind: "custom"; readonly points: readonly ProfilePoint[];
      readonly reps: number; readonly mirror: boolean }   // customPolygon(pnr, reps, mirroring)
  | { readonly kind: "ref"; readonly name: string };      // library alias

/** Post-construction transform, verbatim androidx Matrix ops. */
export interface ShapeTransform { readonly rotateDeg?: number; readonly scaleY?: number }

/** A full library entry: construction + optional transform + normalization. */
export interface MaterialShapeDef { readonly shape: MaterialShape; readonly transform?: ShapeTransform }

// ── resolution (pure, one-time per record/mount) ──

/** Expand a def: doRepeat (rotation/mirroring) → vertices → tangent-arc
 * corners (smoothing 0; smoothing ≠ 0 → throw "needs graphics-shapes", §2.2)
 * → closed outline → sample to a shared grid → normalize max radius 1. */
export function buildShape(def: MaterialShapeDef, vertexCount?: number /* default 72 */): Shape; // reuses Shape = radius table

/** The official indeterminate sequence as radius tables (reads tokens JSON). */
export const LOADING_INDICATOR_SHAPES: readonly Shape[];

/** Static (non-animated) sample of one morph frame — tests + preview. */
export function sampleMorph(shapes: readonly Shape[], t: number /* 0..shapes.length */): readonly Vertex[];

// morphKeyframes(shapes) — UNCHANGED signature; now fed the official set.
// morphPolygonPoints(a, b, t, size) — UNCHANGED; kept for one-off callers.
```

Notes: `buildShape` REPLACES the hand-tuned `star()`/`squircle()` generators
as the source of truth (they remain as deprecated aliases so
`loading-indicator.test.tsx`'s imports keep compiling until that wave);
`sampleMorph` supersedes `morphPolygonPoints` for N-ary morphs.

### 4.2 Where the morph data lives (L1)

- **Recommendation: new `src/foundation/tokens/material-shapes.json`** — a shared L1
  library file: `{ version, source: {androidx: "MaterialShapes.kt (© 2024)…",
  hub: "styles/shape/overview-principles.md '35 shapes'"}, shapes: {
  softBurst: {kind:"custom", points:[…], reps:10, mirror:false},
  cookie9Sided: {kind:"star", numVerticesPerRadius:9, innerRadius:0.8,
  rounding:{radius:0.5}, transform:{rotateDeg:-90}}, … } }` plus
  `loadingIndicator: { sequence: ["softBurst","cookie9Sided","pentagon",
  "pill","sunny","cookie4Sided","oval"], morphIntervalMillis: 650, … }`
  remaining in `loading-indicator.json` (which keeps its `shapes.official`
  citation and gains a pointer to the library file). Rationale: the shape
  library is a FOUNDATION (hub styles/shape, 35 shapes) reused across
  components (hub: "standard button group and loading indicator"), not a
  component comp set; JSON-only data migrates to Rust (CONVENTIONS L1 rule).
  **Coordinator ruling needed** (tokens file granularity is
  coordinator-owned; `docs/tokens.md` is coordinator-only).
- Alternative: inline the 7 constructions into `loading-indicator.json`
  `shapes.library` — smaller blast radius, duplicates data when the next
  consumer (FAB menu press morphs are the likely next) arrives.

### 4.3 Motion restructure (loading-indicator.tsx, small diff)

Keep the two-timeline architecture; change ONLY the morph value's keyframes to
**ramp + hold**: for each of the 7 morphs, a ramp frame pair
(`easing: [x1,x2…]` = cubic-Bézier fit of spring d0.6/stiffness200 settling ≈
460 ms **[fit empirically, verify]**) then a plateau frame pair filling out
the 650 ms cadence; total 4550 ms, still `iterations: "infinite"`, still ONE
value. `rotation = morph·90° + spin` then reproduces androidx's ramp + snapped
quarter-turns exactly (plateaus hold the snapped angle — the
`morphRotationTargetAngle` behavior). The alternative (exact per-morph native
spring in an async loop, ~3 JS wakeups/s) is in the §2.5 table; it buys exact
spring dynamics at the cost of a JS-owned loop and loses the single-value
simplicity. Recommendation: keyframe plateaus.

### 4.4 Compat / test impact (for the implementing wave, not this round)

- `loading-indicator.tsx`: swap `RADII` for `LOADING_INDICATOR_SHAPES`,
  raise the draw's vertex count via `KEYS`, drop/shrink `CORNER_FRACTION`
  (real corners exist), update the header's shapes paragraph.
- `loading-indicator.test.tsx`: `VERTEX_COUNT` pin 24 → 72; add shape-count
  and sequence pins against the JSON.
- `tokens/loading-indicator.json`: `shapes.applied` becomes the official set;
  `shapes.whyApproximate`/`cornerRounding` entries get retirement notes
  (record, don't delete — repo provenance convention).
- `docs/expressive-matrix.md` LoadingIndicator + "Shape morphing utilities"
  rows flip APPROXIMATE → aligned (coordinator-owned file).

---

## 5. Risks, QuickJS perf notes, open questions

### Risks

1. **Corner math fidelity without the reference source.** Mitigated by the
   smoothing=0 finding (§2.3) — tangent arcs are first-order geometry — but
   androidx's exact arc→cubic conversion may differ sub-pixel. Gate on CDP
   visual check; vendor `androidx.graphics.shapes` if it fails.
2. **doRepeat transcription exactness** — angle conventions (atan2 degrees,
   mirrored reflection around `angles[0]`), y-down coordinate space, and the
   −45°/−90°/−135° pre-rotations must be ported verbatim; a sign error is
   invisible in numbers and obvious in pixels. Pin with `sampleMorph`
   golden-radius pins in tests (pure helpers are headless-testable).
3. **Grid-phase alignment.** Radius-lerp morph quality depends on where
   features sit relative to the 5° grid and to each other; androidx's order
   already "reads" well, and its determinate comment proves deliberate
   alignment tricks. Expect a tuning pass (per-shape grid phase offset field
   if needed). Open question below.
4. **Node-graph growth** (24→72 vertices; wavy Option 2 adds ~100+ nodes).
   Recording runs on QuickJS once per mount/resize/theme-change; per-frame
   cost is native. Measure first-record time on the lowest target before
   landing; keep `console`-free and allocation-light in `buildShape`.
5. **Test churn** is small but touches another wave's files
   (loading-indicator.tsx/test) — file-ownership coordination required
   (one worker-fast agent owns the cluster).
6. **Version drift**: MaterialShapes.kt is unversioned handwriting; if
   re-vendored later, re-diff the 7 constructions (the hub's 35-shape library
   image is the design-side cross-check).

### QuickJS perf notes

- All per-frame math stays in native nodes (`interpolate`/`sinNode`
  chains); JS touches: one record per mount/resize/theme-read change, plus
  ~3 wakeups/s ONLY if the exact-spring loop is chosen (default: none).
- `buildShape` at mount: 7 shapes × ~20 source vertices × arc sampling (~5
  samples/corner) ≈ few hundred trig calls — noise.
- The animated graph: ~144 interpolate nodes (shapes) + 2 timeline values +
  rotate/scale nodes. The wavy Option 2 graph is the heavier one; budget it
  against the existing linear-indeterminate graph (same primitives).

### Open questions for a coordinator ruling

1. **L1 placement**: shared `material-shapes.json` vs inline in
   `loading-indicator.json` (§4.2 recommendation: shared file).
2. **Spring fidelity**: keyframe ramp-Bézier + hold (recommended, zero JS)
   vs per-morph native spring loop (exact) (§4.3).
3. **CORNER_FRACTION**: retire the round-join compensation stroke entirely,
   or keep a residual (~0.01) stroke? (Drawn-size contract change; affects
   the 38/48 ratio invariant claim.)
4. **Vertex count**: 72 (5°) default vs 90 (4°) if Cookie4Sided review
   fails; confirm the measured first-record time is acceptable.
5. **Vendor `androidx.graphics.shapes`?** Required before any Option B work;
   cheap and makes §2.3/§2.4 evidence-backed.
6. **Wavy ring**: approve Option 2 (segment-gated rotating arc) as the
   replacement for the closed-loop approximation, and which wave owns it
   (progress.tsx is a different file cluster from shape.ts/loading-indicator).
7. **Grid-phase tuning authority**: allow the implementing wave a per-shape
   `gridPhaseDeg` field (documented engineering value, like CORNER_FRACTION
   today) or require verbatim-only data?

## 6. Coordinator rulings (2026-10-31, d0e04c73 — bind the implementing wave)

All seven §5 questions ruled; plan accepted with Option A as the committed
path.

1. **L1 placement → shared `src/foundation/tokens/material-shapes.json`**
   (foundation library, 35-shape schema with `smoothing` field; the 7-shape
   `loadingIndicator` stays in `loading-indicator.json` as a pointer +
   sequence). Next consumer (button-group press morphs) inherits the file.
2. **Motion → keyframe ramp-Bézier + hold plateaus** (zero-JS, single
   timeline; §4.3). The ramp control points must be EMPIRICALLY FIT to the
   d0.6/stiffness-200 settle and the fit recorded in the JSON `source`/
   `whyNotExposed` fields. Exact per-morph native spring loop = documented
   fallback only.
3. **CORNER_FRACTION → shrink to residual 0.01** documented engineering
   stroke (real tangent-arc corners now exist); drop to 0 only if the CDP
   visual check shows haloing. Re-verify the 38/48 drawn-size invariant in
   the wave's visual evidence.
4. **Vertex count → 72 (5°) default**, 90 (4°) documented fallback if the
   Cookie4Sided visual check fails. First-record perf measurement on the
   headless harness is REQUIRED evidence before landing (record numbers in
   the wave report; escalate if it approaches the 2000 ms budget class).
5. **Do NOT vendor `androidx.graphics.shapes` this wave.** Option A is the
   committed path; vendoring (with skill-snapshot refresh discipline:
   license notices + SKILL.md update) is CONDITIONAL — only if Option A
   fails the visual bar or Option B is ever scheduled. Record in backlog.
6. **Wavy ring → Option 2 approved** (segment-gated rotating wavy arc,
   static node graph, §3.4), Option 1 (closed loop) stays the documented
   fallback if first-record perf busts budget. **Wave shape:** ONE sole
   owner, TWO sequential verified milestones: (m1) `shape.ts` +
   `material-shapes.json` + loading-indicator cluster (incl. test pins
   24→72 + JSON retirement notes) — check + full suite + loading-indicator
   light/dark screenshot evidence (canvas is DOM-unreadable; notch-shot
   precedent) → commit; (m2) `progress.tsx` wavy Option 2 + progress.json
   approximation-debt retirement → check + full suite + probe regression →
   commit. No concurrent component edits by other agents during either.
7. **Grid-phase tuning → allowed**: per-shape `gridPhaseDeg` engineering
   field, default 0, used only if the visual check demands; every non-zero
   value documented in the JSON.

Coordinator-owned follow-ups NOT for the implementing agent:
`docs/expressive-matrix.md` row flips (after verification),
`docs/tokens.md` + `docs/rebuild-waves.md` updates, backlog entries
(graphics-shapes vendoring condition).

---

*Sources inventory: hub `docs/components/loading-indicator/{overview,specs,guidelines}.md`
(lastmod 2026-02-05, snapshot 2026-05-21); hub `docs/styles/shape/{overview-principles,shape-morph}.md`
(lastmod 2026-05-06); androidx `LoadingIndicator.kt`, `MaterialShapes.kt`,
`Shapes.kt` (corner-scale only — NOT the RoundedPolygon math), `tokens/LoadingIndicatorTokens.kt`
(v0_7_0); repo `src/foundation/shape.ts`, `src/components/loading-indicator/index.tsx`,
`src/components/loading-indicator/tokens.json`, `src/components/progress/index.tsx`,
`src/components/progress/tokens.json`; engine `crates/nsh-core/src/{canvas.rs,js/canvas.rs}`,
`crates/nsh-js/src/canvas.rs`, `website/docs/{canvas,animation,reactivity}.md`,
`.nsh/types/nsh/index.d.ts`. Missing hub images/videos were treated as
non-evidence per the brief.*
