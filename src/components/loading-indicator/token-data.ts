/**
 * LoadingIndicator design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.loading-indicator — the NON-COLOR columns of the official M3 Expressive loading-indicator set (containment geometry, scale, shape sequence, androidx motion evidence, behavior/legacy/notExposed records), transcribed from the hub components/loading-indicator/{specs,guidelines,accessibility}.md snapshots (lastmod 2026-02-05, snapshot 2026-05-21) and cross-checked against androidx material3 LoadingIndicator.kt + tokens/LoadingIndicatorTokens.kt (VERSION v0_7_0). The COLOR rows (active-indicator.color, contained.container.color, contained.active-indicator.color) are component TOKENS now: they live as role references in src/components/loading-indicator/tokens.ts, with the sources and deltas recorded in that definition's header. Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded, never silently merged. The hub ships ONE indeterminate component in two containment configurations (Default / Contained); the Motion section is hub-silent and carries the androidx implementation timing as evidence.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken } from '../../foundation/theme'

/** The hub's seven-shape indeterminate cycle, in its published order. */
export type LoadingIndicatorShape
  = | 'softBurst'
    | 'cookie9Sided'
    | 'pentagon'
    | 'pill'
    | 'sunny'
    | 'cookie4Sided'
    | 'oval'

/** The shape every row of this family's design data must keep. */
interface LoadingIndicatorTokenData {
  $comment: string
  version: number
  naming: {
    $comment: string
    geometry: string
    colors: string
    deprecated: string
  }
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    $comment: string
    size: string
    color: string
    containerColor: string
    trackColor: string
    accessibilityLabel: string
    noPolygonsProp: string
    progress: string
    noContainerShapeProp: string
  }
  container: {
    source: string
    width: number
    height: number
    shape: CornerToken | 'full'
    shapeNote: string
  }
  activeIndicator: {
    source: string
    size: number
    scale: string
    cornerFraction: number
    cornerFractionSource: string
  }
  shapes: {
    official: string
    library: string
    officialSequence: readonly LoadingIndicatorShape[]
    applied: string
    appliedRetired: string
    whyApproximate: string
    cornerRounding: string
    morphSource: string
  }
  motion: {
    $comment: string
    morph: {
      source: string
      morphIntervalMillis: number
      spring: {
        dampingRatio: number
        stiffness: number
        visibilityThreshold: number
      }
      springRamp: {
        source: string
        riseMillis: number
        riseBezier: readonly [number, number, number, number]
        settleMillis: number
        settleBezier: readonly [number, number, number, number]
        overshoot: number
        applied: string
        approximation: string
      }
      applied: string
    }
    rotation: {
      source: string
      globalRotationMillis: number
      quarterTurnDegrees: number
      applied: string
      counterclockwiseNote: string
    }
    colorTransitions: string
  }
  determinate: {
    $comment: string
    source: string
    status: string
    shapes: {
      official: string
      circle: string
      rotationNote: string
    }
    geometry: string
    rotation: string
    scale: string
    a11y: string
  }
  behavior: {
    sizeRange: {
      min: number
      max: number
      source: string
      applied: string
    }
    ratioInvariant: string
    largeWindows: string
    usageWindow: string
    placement: string
    a11yRole: string
    contrast: string
    pullToRefresh: string
  }
  notExposed: {
    $comment: string
    polygons: {
      source: string
      status: string
    }
    containerShape: {
      source: string
      status: string
    }
    infiniteAnimationPolicy: {
      source: string
      status: string
    }
  }
}

/** `loading-indicator` design data — values transcribed with their sources in the records below. */
export const LOADING_INDICATOR_TOKEN_DATA = {
  $comment: 'md.comp.loading-indicator — the NON-COLOR columns of the official M3 Expressive loading-indicator set (containment geometry, scale, shape sequence, androidx motion evidence, behavior/legacy/notExposed records), transcribed from the hub components/loading-indicator/{specs,guidelines,accessibility}.md snapshots (lastmod 2026-02-05, snapshot 2026-05-21) and cross-checked against androidx material3 LoadingIndicator.kt + tokens/LoadingIndicatorTokens.kt (VERSION v0_7_0). The COLOR rows (active-indicator.color, contained.container.color, contained.active-indicator.color) are component TOKENS now: they live as role references in src/components/loading-indicator/tokens.ts, with the sources and deltas recorded in that definition\'s header. Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded, never silently merged. The hub ships ONE indeterminate component in two containment configurations (Default / Contained); the Motion section is hub-silent and carries the androidx implementation timing as evidence.',
  version: 2,
  naming: {
    $comment: 'hub row <-> TS path mapping. All 7 non-deprecated rows are DEFINITIONS in ./tokens.ts under md.comp.loading-indicator.*; this JSON keeps the numeric geometry source, the motion/shape evidence and the deprecated/engineering records.',
    geometry: 'md.comp.loading-indicator.{active-indicator.size,container.height,container.width,container.shape} -> comp.loadingIndicator.{activeIndicator.size,container.height,container.width,container.shape}',
    colors: 'md.comp.loading-indicator.active-indicator.color -> comp.loadingIndicator.activeIndicator.color; md.comp.loading-indicator.contained.{container,active-indicator}.color -> comp.loadingIndicator.contained.{container,activeIndicator}.color',
    deprecated: 'md.comp.loading-indicator.container.color is [Deprecated] and NOT published; recorded under naming.deprecated.',
  },
  source: {
    hub: 'md3-reference-hub docs/components/loading-indicator/ — specs.md (md.comp.loading-indicator, 8 tokens + Configurations Default/Contained + Color Default/Contained + Measurements \'the size is 48dp while the shape container is 38dp\'), guidelines.md (usage window 200ms–5s, anatomy \'seven unique Material 3 shapes\', container color-change rule, responsive 24–240dp + ratio invariant, placement, pull-to-refresh), accessibility.md (progressbar role, purpose label, 3:1 active-indicator contrast)',
    androidx: 'androidx-material3 LoadingIndicator.kt (indeterminate Impl: morph loop + global rotation, LoadingIndicatorDefaults.IndeterminateIndicatorPolygons, ActiveIndicatorScale) + tokens/LoadingIndicatorTokens.kt (v0_7_0)',
  },
  apiMapping: {
    $comment: 'the component API predates the transcription; these entries pin what each prop means.',
    size: 'the component FOOTPRINT (square edge, default 48) — androidx sizes the Box to ContainerWidth/Height in BOTH variants (container visible or not); the morphing shape draws at the 38/48 ratio inside it, which is where the specs\' margin note lands (\'To ensure sufficient margins, the size is 48dp while the shape container is 38dp\'). Clamped to the guidelines\' 24–240dp range (behavior.sizeRange). The pre-rebuild default 40 (a drawn-edge semantic) is corrected under the prior build',
    color: 'the active-indicator fill — the component token md.comp.loading-indicator.activeIndicator (src/components/loading-indicator/tokens.ts) for the plain form; for the contained form the API value overrides md.comp.loading-indicator.contained.activeIndicator (androidx indicatorColor overrides ContainedActiveColor the same way)',
    containerColor: 'the contained container fill — md.comp.loading-indicator.contained.container.color (androidx containedContainerColor)',
    trackColor: 'RETIRED affordance, no token and no prop: the pre-rebuild build drew a 3pt ring around the contained container; the hub set defines no track row and androidx draws none, so the ring/prop are retired (git history).',
    accessibilityLabel: 'accessibility.md labeling: describe the PURPOSE (\'loading news article\', \'refreshing page\'); the default \'Loading\' is the minimal engineering fallback for unlabeled uses (switch/slider apiMapping precedent)',
    noPolygonsProp: 'androidx exposes the shape sequence (LoadingIndicator(polygons = IndeterminateIndicatorPolygons)); the hub defines no custom-shape configuration and the sequence is fixed — see shapes (the applied set is the official sequence via shapes.library)',
    progress: 'the androidx determinate overloads (LoadingIndicator(progress) { } / ContainedLoadingIndicator(progress) { }) rendered as the optional `progress` prop (0..1, coerced, NaN reports 0; undefined = the indeterminate loop). The hub variant table has no determinate configuration and guidelines: \'Don\'t transition a loading indicator into a progress indicator\' — recorded verbatim as the USAGE rule it is; the catalog\'s determinate/determinate-contained examples exercise it, and androidx\'s determinate Impl is the transcribed evidence (see determinate)',
    noContainerShapeProp: 'androidx exposes containerShape; the hub token pins container.shape = corner full (a circle) with no alternative configuration — see notExposed.containerShape',
  },
  container: {
    source: 'md.comp.loading-indicator.container.width/height/shape (androidx ContainerWidth/ContainerHeight/ContainerShape agree)',
    width: 48,
    height: 48,
    shape: 'full',
    shapeNote: 'md.sys.shape.corner.full — a circle at 48dp (androidx ShapeKeyTokens.CornerFull); the drawn shape insets to 38dp inside it (see activeIndicator)',
  },
  activeIndicator: {
    source: 'md.comp.loading-indicator.active-indicator.size = 38dp (androidx ActiveSize 38dp)',
    size: 38,
    scale: '38/48 of the footprint — androidx ActiveIndicatorScale = IndicatorSize / min(ContainerWidth, ContainerHeight); guidelines: \'The ratio between the container and the active indicator stays the same when resizing the loading indicator\'',
    cornerFraction: 0.01,
    cornerFractionSource: 'engineering — residual polish stroke: the real tangent-arc corners now come from the official constructions (shape.ts buildShape), so the round line-join stroke shrank from the audit-era 0.075 stand-in (RETIRED value, kept here for provenance) to a 0.01 residual that only softens the 72-vertex polyline sampling; drop to 0 if visual review shows haloing; not a token',
  },
  shapes: {
    official: 'guidelines Anatomy: \'The active indicator is a looping shape morph sequence composed of seven unique Material 3 shapes\'; androidx IndeterminateIndicatorPolygons names them in order: SoftBurst, Cookie9Sided, Pentagon, Pill, Sunny, Cookie4Sided, Oval (7 shapes → 7 morphs, the sequence closing back to the first — buildMorphSequence circularSequence)',
    library: 'src/foundation/tokens/material-shapes.json — the 7 constructions transcribed VERBATIM from MaterialShapes.kt (placed in the foundation library so the next consumer inherits it); resolution: shape.ts buildShape (doRepeat expansion → tangent-arc corners, all smoothing 0 → 72-vertex shared grid, max radius 1)',
    officialSequence: [
      'softBurst',
      'cookie9Sided',
      'pentagon',
      'pill',
      'sunny',
      'cookie4Sided',
      'oval',
    ] as const,
    applied: 'THE OFFICIAL SET (this rebuild, expressive-geometry wave m1): the seven Material shapes above, expanded by shape.ts buildShape into radius tables on the shared 72-vertex 5° grid (VERTEX_COUNT 72, was 24), morphed by per-vertex radius interpolation — provably self-intersection-free (all 7 are star-convex about their construction center); sampled min radius ≥ 0.571 of max (Cookie4Sided\'s valley)',
    appliedRetired: 'RETIRED approximation (recorded, not deleted — provenance): the shape.ts built-ins circle → 4-point soft star → squircle → 6-point soft star (4 shapes → 4 morphs, 24 vertices, audit P2-12) stood in for the official set because Compose RoundedPolygon geometry was then untranscribed infrastructure; superseded when material-shapes.json + buildShape landed (the built-ins remain as deprecated aliases + test fixtures)',
    whyApproximate: 'RETIRED record (the gap this field described is CLOSED): it documented why the official set was not representable as shared-vertex radius tables (\'cubic Bézier corner arcs, corner counts misaligned with a shared vertex grid — a 9-sided cookie on any equal-step radial grid aliases\'). The premise held only for the audit-era 24-vertex/15° grid: with smoothing verified 0 on all 7 shapes (the geometry record) each corner is a tangent circular arc, and each shape is star-convex, so the official set IS a radius function r(θ) per shape — representable exactly at 72 vertices/5° (Option A of the geometry record). Kept verbatim for provenance: \'Compose RoundedPolygon geometry (cubic Bézier corner arcs, corner counts misaligned with a shared vertex grid — a 9-sided cookie on any equal-step radial grid aliases) is not representable as shape.ts\'s shared-vertex radius tables\'',
    cornerRounding: 'RETIRED record (superseded by real corner arcs): \'true RoundedPolygon corner arcs are unavailable — the path is filled AND stroked with lineJoin round (half the stroke width rounds every corner; the draw radius subtracts the allowance)\'. The official constructions carry their own tangent-arc corners (smoothing 0, the geometry record); the stroke remains only as the 0.01 residual polish (activeIndicator.cornerFraction, residual polish)',
    morphSource: 'shape.ts morphKeyframes — per-vertex interpolate output ranges on ONE native AnimatedValue timeline (no JS per frame; canvas.md animated-value drawing); static samples via shape.ts sampleMorph (tests/preview)',
  },
  motion: {
    $comment: 'the hub loading-indicator docs define NO motion tokens; the timing lives in the androidx implementation and is transcribed as evidence (androidx-applies rule), with the engine mapping recorded per value. None of these numbers are md.sys duration tokens.',
    morph: {
      source: 'androidx LoadingIndicatorImpl: each morph springs with spring(dampingRatio = 0.6, stiffness = 200, visibilityThreshold = 0.1 — raised x10 to end the low-damping spring sooner) inside a loop that delays MorphIntervalMillis = 650L between morph starts (the spring finishes in < 650 ms and the interval absorbs the rest)',
      morphIntervalMillis: 650,
      spring: {
        dampingRatio: 0.6,
        stiffness: 200,
        visibilityThreshold: 0.1,
      },
      springRamp: {
        source: 'empirical fit to spring dampingRatio 0.6 / stiffness 200 settle: cubic-Bézier timing functions fitted numerically against the closed-form underdamped spring (rms ≤ 0.15% per segment) over its actual settle windows — rise 0 → peak (+9.48% overshoot at 278 ms), settle back to 1.0 at 473 ms, the interval absorbing the remaining 177 ms as the hold plateau',
        riseMillis: 278,
        riseBezier: [
          0.256,
          0.032,
          0.434,
          1.032,
        ],
        settleMillis: 196,
        settleBezier: [
          0.265,
          0.004,
          0.54,
          0.763,
        ],
        overshoot: 0.0948,
        applied: 'each morph = THREE keyframes: rise (value m → m+1.0948, riseBezier), settle (m+1.0948 → m+1, settleBezier), hold plateau (m+1, 176 ms) — cadence stays 650 ms, cycle 7 × 650 = 4550 ms, ONE value, iterations per-cycle restart (see motion.rotation.applied for the restart\'s reason); the rotation node rides the same value, so it wobbles +8.5° at each peak exactly like androidx\'s progress·90 spring',
        approximation: 'the spring overshoot rides a SINGLE 0→7 timeline, so the excursion past a morph knot leans the shape toward the NEXT shape (≤9.48%, ~200 ms) where androidx\'s per-morph progress extrapolates its own segment radially — sub-visible at the 38dp draw size, documented per the geometry record; the final morph\'s excursion clamps (the table ends at the wrap knot)',
      },
      applied: 'one native AnimatedValue sweeps 0 → shape count over ramp+plateau keyframes (springRamp.applied: rise+settle Béziers fitted to the d0.6/s200 spring, then a hold), per-cycle restart at the 650 ms cadence (7 × 650 = 4550 ms; the audit build swept LINEARLY over 4 × 650 = 2600 ms — corrected with the official set). An AnimatedValue keyframe segment carries a fixed easing, not a fresh spring per segment (documented engine approximation, same class as the button corner-morph projection); the keyframes promise is awaited per cycle (see motion.rotation.applied)',
    },
    rotation: {
      source: 'androidx LoadingIndicatorImpl draw: rotate(progress * 90 + morphRotationTargetAngle + globalRotation.value) — a 90° quarter-turn per morph (QuarterRotation = 360/4; morphRotationTargetAngle advances one quarter per COMPLETED morph, so the per-morph ramp + stepped snap sum to 90° × total morph progress) plus an independent global spin: Animatable linear infiniteRepeatable tween(GlobalRotationDurationMillis = 4666, LinearEasing), RepeatMode.Restart',
      globalRotationMillis: 4666,
      quarterTurnDegrees: 90,
      applied: 'native timelines summed through AnimatedNode.add and bound to cx.rotate: morph.mul(90°) + accumulator + spin.mul(360° over 4666 ms). The accumulator node reproduces androidx\'s unbounded morphRotationTargetAngle: 7 quarter-turns per cycle = 630°, which is NOT a multiple of 360°, so a single wrapped infinite timeline would snap −630° (≡ +90°) at every cycle seam; instead the morph keyframes run as per-cycle restarts (one JS wakeup per 4550 ms — vs the ruled-out exact-spring loop\'s ~3/s — zero JS per frame) and each completed cycle steps the accumulator +630° in the same JS task as the restart, keeping the effective angle continuous, the ramps at exact 90°/morph and the plateaus at exact snapped quarter-turns (deviation from a single iterations-infinite timeline, recorded here)',
      counterclockwiseNote: 'the INDETERMINATE variant rotates clockwise (androidx comment \'Rotate clockwise\'); the determinate variant rotates COUNTerclockwise −progressValue×180 (androidx comment \'Rotate counterclockwise\') — both applied, one per mode (see determinate)',
    },
    colorTransitions: 'none — the loading indicator has no interaction states, so no hover/focus/pressed transitions exist to project',
  },
  determinate: {
    $comment: 'the androidx determinate overloads, APPLIED (a scope decision — the catalog\'s determinate / determinate-contained examples). The hub variant table has none and its motion rows are silent, so this block is androidx evidence like motion above; the guidelines\' usage rule is recorded, not obeyed silently.',
    source: 'androidx determinate overloads LoadingIndicator(progress) { } / ContainedLoadingIndicator(progress) { } → LoadingIndicatorImpl(progress, …): the morph sequence driven by the progress lambda; semantics set ProgressBarRangeInfo(coerced progress, 0f..1f) — the VALUE is announced, vs the indeterminate Impl\'s ProgressBarRangeInfo.Indeterminate (role only); guidelines.md: \'Don\'t transition a loading indicator into a progress indicator\' (usage rule — a loading indicator must not BECOME a progress bar mid-wait, not a ban on the determinate API)',
    status: 'applied as the optional `progress` prop (0..1 — coerced, NaN reports 0; undefined = the indeterminate loop) on BOTH LoadingIndicator and ContainedLoadingIndicator (apiMapping.progress); the hub set stays indeterminate-only — this block carries the androidx determinate evidence the hub leaves silent',
    shapes: {
      official: 'androidx DeterminateIndicatorPolygons = [MaterialShapes.Circle.transformed(Matrix().rotateZ(360f / 20)), MaterialShapes.SoftBurst] — TWO shapes, ONE morph, NO wrap: morphSequence(polygons, circularSequence = false), vs the indeterminate sequence\'s 7 shapes closing back to the first',
      circle: 'RESOLVED (verified against the androidx source): androidx MaterialShapes.Circle = circle().normalized() → RoundedPolygon.Companion.circle(numVertices = 10) — the graphics.shapes circle factory, whose output is a CIRCULAR silhouette: \'Creates a circular shape, approximating the rounding of the shape around the underlying polygon vertices\' (official API reference https://developer.android.com/reference/kotlin/androidx/graphics/shapes/RoundedPolygon.Companion, page last updated 2026-06-24). The audit-era UNROUNDED-DECAGON reading (this row\'s earlier draft + material-shapes.json oval.source + shape.ts \'polygon\'-kind doc) is RETIRED — the factory\'s rounding wraps the underlying polygon\'s vertices, so the normalized radius table is ALL-ONES (to polyline precision) and the correction landed across oval + this row. NOT a foundation-library row (material-shapes.json holds exactly the 7-cycle shapes, pinned by test) — resolved by shape.ts buildShape kind \'circle\' at module load: { kind: \'circle\' } + transform.rotateDeg = 360/20 = 18°',
      rotationNote: 'androidx rotates the Circle by 360/20 = 18° (\'Rotating the circle gets us a smoother morphing to the soft-burst shapes, which is also being rotated at the same angle\') — a vertex-correspondence tweak for its cubic path morphs; on the shared-angle radius tables it is a NO-OP (a circular silhouette\'s radius table is rotation-invariant), transcribed verbatim for provenance',
    },
    geometry: 'progress drives the morph DIRECTLY (androidx draw): activeMorphIndex = min(floor(progress × morphs), morphs − 1) and adjustedProgress = (progress × morphs) mod 1, with progress == 1 pinned to 1.0 at the last morph (prevents the mod from snapping to 0) — over ONE morph both reduce to the identity, so the drawn shape is the per-vertex radius lerp Circle → SoftBurst AT progress: STATIC geometry, no timeline, no spring; redraws only when progress/theme/size change (same JS-per-redraw class as progress.tsx determinate forms, zero JS per frame because there are no frames to animate)',
    rotation: '−progressValue × 180° COUNTerclockwise (androidx draw: rotate(-progressValue * 180), comment \'Rotate counterclockwise\'), applied to the whole shape with the morph — the indeterminate\'s +90°/morph quarter-turns, cycle accumulator and 4666 ms global spin are all ABSENT in this mode',
    scale: 'androidx multiplies ActiveIndicatorScale (38/48) by calculateScaleFactor — each polygon\'s axis-aligned bounds over its rotated max bounds, min across the set; the radius tables are already normalized to max radius 1 about the construction center (geometry-record divergence: bounds centering not transcribed), so the draw rides the same 38/48 × footprint as the indeterminate variant (the circle normalizes to the all-ones table either way)',
    a11y: 'androidx ProgressBarRangeInfo(coerced progress, 0f..1f), NaN → 0f (the explicit guard) — rendered as the nsh accessibilityValue { min 0, max 100, now round(progress·100) } on the progressbar node (progress.tsx determinate precedent); the contained variant keeps the value on the CONTAINER (the inner canvas stays hidden — one announced node, the prior build)',
  },
  behavior: {
    sizeRange: {
      min: 24,
      max: 240,
      source: 'guidelines Responsive layout: \'Loading indicators default to 48dp, but the size is flexible. It should be between 24dp to 240dp, depending on the placement and the window size. Avoid exceeding the minimum and maximum sizes.\'',
      applied: 'the size prop CLAMPS to 24..240 (the avoid-rule rendered as a guardrail; callers outside the range get the bound, not undefined layout)',
    },
    ratioInvariant: 'guidelines: \'The ratio between the container and the active indicator stays the same when resizing the loading indicator.\' — the drawn shape is always footprint × 38/48 (activeIndicator.scale)',
    largeWindows: 'guidelines: \'Reserve very large progress indicators for large and extra-large windows, like desktop\'; the 240dp cap is the hard bound — responsive scaling is a host-layout concern',
    usageWindow: 'guidelines: no indicator under 200 ms; loading indicator for 200 ms–5 s waits; progress indicator over 5 s — guidance, not enforced by the API',
    placement: 'guidelines: centered on the loading element; in the empty space where new content appears (never overlapping existing content); usable INSIDE other components (buttons, tabs) with the 3:1 contrast rule (accessibility.md) — the caller owns placement, the component renders the standalone footprint',
    a11yRole: 'accessibility.md: \'It should use the progress bar accessibility role. Write a label describing the purpose of the loading indicator, such as loading news article or refreshing page.\' Applied: role progressbar + accessibilityLabel on the rendered view (the contained variant carries them on the container and hides the inner canvas); androidx agrees — the indeterminate Impl sets progressSemantics() (ProgressBarRangeInfo.Indeterminate: the role, no value promised)',
    contrast: 'accessibility.md: the active indicator must provide ≥3:1 contrast against the background; the container itself is exempt (\'the indicator itself must have 3:1 contrast with the background, but the container does not\') — the color-role defaults satisfy it; custom color callers own the check',
    pullToRefresh: 'guidelines Behavior: the contained indicator fronts Android pull-to-refresh behind a threshold, staying visible until content lands — a HOST concern (androidx wires it via PullToRefreshBox); not part of this component (recorded, not exposed)',
  },
  notExposed: {
    $comment: 'official rows/API surface transcribed for completeness with no slot in the API — exposing them is a separate API decision.',
    polygons: {
      source: 'androidx LoadingIndicator(polygons = LoadingIndicatorDefaults.IndeterminateIndicatorPolygons) exposes the shape sequence (and DeterminateIndicatorPolygons on the determinate overload); the hub defines no custom-shape configuration',
      status: 'notExposed — the sequence is fixed; see shapes (the applied set IS the official sequence since the expressive-geometry wave, not an approximation — the polygons prop stays unexposed per the hub\'s fixed-sequence rule)',
    },
    containerShape: {
      source: 'androidx ContainedLoadingIndicator(containerShape = LoadingIndicatorDefaults.containerShape = CornerFull)',
      status: 'notExposed — the hub token pins container.shape = corner full with no alternative configuration; the container renders the circle',
    },
    infiniteAnimationPolicy: {
      source: 'androidx routes its infinite loops through InfiniteAnimationPolicy (test/tooling hooks to skip infinite animation)',
      status: 'notExposed — nsh has no equivalent policy hook; the loops stop on unmount via cleanup',
    },
  },
} satisfies LoadingIndicatorTokenData
