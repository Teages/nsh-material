/**
 * Targeted validation for the token-stack LoadingIndicator rebuild:
 * the variant flip and footprint cycle through the real component
 * (press-driven prop changes re-resolving), the containment colors
 * through fixture probes bound to the component's token nodes (fixture
 * probes), theme-switch reactivity, the platform branches, the token
 * definition pins, plus pure geometry pins over the official shape
 * expansion (shape.ts buildShape/LOADING_INDICATOR_SHAPES are headless-safe
 * pure functions) and over the determinate overload's frozen morph
 * (determinateShape/determinateRotationDegrees — the progress-driven
 * Circle → SoftBurst lerp and the −180°·progress rotation).
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT
 * spans only and the loading indicator renders none (its morph is a
 * Canvas) — every color assertion runs through fixture probes bound to
 * the component's own token nodes (playground/tests/fixtures/loading-indicator.tsx); they
 * verify the bound leaves' values and
 * reactivity, NOT that the real nodes visually update. Probes
 * carry every resolved value as the probe text's COLOR — the headless
 * engine does not populate span backgroundColor.
 * Probes are queried as `id:<probeID> >> text:<probeID>` (a bare
 * top-level Text testID registers no span range — only nested texts do).
 * The ANIMATION (morph interval, global spin) and the geometry (canvas
 * sizes, the 24–240 clamp) are engine-side values no span carries —
 * pinned through the token DATA (field-wise) + inspection, stated per
 * test (fab-menu precedent).
 */

import type { Shape } from '../../../src/foundation/shape'

import { expect, open, test } from 'nsh/test'
import { determinateRotationDegrees, determinateShape } from '../../../src/components/loading-indicator/index'
import { LOADING_INDICATOR_SHAPES } from '../../../src/components/loading-indicator/shapes'
import { LOADING_INDICATOR_TOKENS } from '../../../src/components/loading-indicator/tokens'
import { buildShape, MATERIAL_SHAPES, sampleMorph, toVertices } from '../../../src/foundation/shape'

/**
 * baseline data (src/foundation/theme/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes).
 */
const SEQUENCE = [
  'softBurst',
  'cookie9Sided',
  'pentagon',
  'pill',
  'sunny',
  'cookie4Sided',
  'oval',
] as const

const LIGHT = {
  primary: '#6750a4ff',
  onPrimaryContainer: '#4f378bff',
  primaryContainer: '#eaddffff',
}
const DARK = {
  primary: '#d0bcffff',
  onPrimaryContainer: '#eaddffff',
  primaryContainer: '#4f378bff',
}

function probeStyle(app: { spanStyle: (sel: string) => { color: string } }, id: string) {
  return app.spanStyle(`id:${id} >> text:${id}`).color
}

test('variant flip: a press swaps plain → contained and the indicator stays mounted (dynamic-update smoke)', async () => {
  // Manual clock: the indicator's morph/spin are infinite loops that
  // never let the engine's quiet window (100 ms without animation, 2 s
  // cap) settle — every step would burn its 2 s SETTLE on the system
  // clock. Frozen time asserts the same texts/probes instantly.
  const app = await open('../../../../../playground/tests/fixtures/loading-indicator.tsx', { clock: {} })
  expect(app.texts()).toContain('variant: plain')
  expect(app.shows('id:demo-indicator')).toBe(true)
  await app.press('id:variant-toggle')
  await app.waitFor('text:variant: contained')
  // Same testID across the flip — the slot re-rendered with the
  // contained variant (container + inner hidden canvas).
  expect(app.shows('id:demo-indicator')).toBe(true)
})

test('footprint cycle: a press re-renders a new requested size (dynamic-update smoke)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/loading-indicator.tsx', { clock: {} }) // manual: infinite loops, see the variant-flip test
  expect(app.texts()).toContain('size: 48')
  // One dynamic step proves the size prop drives the render. The rest of
  // the demo's cycle only echoed the REQUESTED size (the 24–240 clamp is
  // engine geometry the caption never showed).
  await app.press('id:size-step')
  await app.waitFor('text:size: 96')
})

test('resolver probes: plain = primary indicator, no container; contained = on-primary-container on primary-container (evidence boundary: the bound token nodes)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/loading-indicator.tsx', { clock: {} }) // manual: infinite loops, see the variant-flip test
  // Plain set: md.comp.loading-indicator.active-indicator.color = primary;
  // NO container row (the Default configuration draws none).
  expect(probeStyle(app, 'probe-indicator')).toBe(LIGHT.primary)
  // Contained set: contained.active-indicator.color = on-primary-container
  // on contained.container.color = primary-container (the guidelines'
  // container-visible color-change rule).
  expect(probeStyle(app, 'probe-contained-indicator')).toBe(LIGHT.onPrimaryContainer)
  expect(probeStyle(app, 'probe-contained-container')).toBe(LIGHT.primaryContainer)
  // `track` resolves null in BOTH sets (no hub row exists) — pinned in the
  // token-definition test below.
})

test('theme switching: the resolver is reactive to the system appearance', async () => {
  const app = await open('../../../../../playground/tests/fixtures/loading-indicator.tsx', { clock: {} }) // manual: infinite loops, see the variant-flip test
  expect(probeStyle(app, 'probe-indicator')).toBe(LIGHT.primary)
  expect(probeStyle(app, 'probe-contained-container')).toBe(LIGHT.primaryContainer)
  await app.setColorScheme('dark')
  await app.waitUntil(() => probeStyle(app, 'probe-indicator') === DARK.primary)
  await app.waitUntil(
    () => probeStyle(app, 'probe-contained-indicator') === DARK.onPrimaryContainer,
  )
  await app.waitUntil(
    () => probeStyle(app, 'probe-contained-container') === DARK.primaryContainer,
  )
  await app.setColorScheme('light')
  await app.waitUntil(() => probeStyle(app, 'probe-indicator') === LIGHT.primary)
})

test('platform branches: android and web mount the looping canvases without error', async () => {
  // Display-only component: no press machinery on either platform; the
  // infinite loops must mount, render probes and survive a variant flip.
  for (const platform of ['android', 'web'] as const) {
    const app = await open('../../../../../playground/tests/fixtures/loading-indicator.tsx', { platform, clock: {} }) // manual: infinite loops, see the variant-flip test
    expect(app.shows('id:demo-indicator')).toBe(true)
    expect(probeStyle(app, 'probe-contained-container')).toBe(LIGHT.primaryContainer)
    await app.press('id:variant-toggle')
    await app.waitFor('text:variant: contained')
    expect(app.shows('id:demo-indicator')).toBe(true)
  }
})

test('token definitions: all non-deprecated rows are component tokens under md.comp.loading-indicator.*', () => {
  // The definition is pure data — walkable without a mounted app; the
  // RESOLVED values are probed through the fixture above (a role reference is
  // only themed inside the app's own JSX).
  const paths: string[] = []
  const leafKinds: Record<string, string> = {}
  const kind = (value: unknown): string =>
    typeof value === 'function'
      ? 'reference'
      : value !== null && typeof value === 'object' && 'derive' in value
        ? 'derive'
        : 'literal'
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object' && !('derive' in value)) {
        walk(value as Record<string, unknown>, [...prefix, key])
      }
      else {
        const path = prefix.concat(key).join('.')
        paths.push(path)
        leafKinds[path] = kind(value)
      }
    }
  }
  walk(LOADING_INDICATOR_TOKENS as Record<string, unknown>, ['comp', 'loadingIndicator'])
  // Every non-deprecated row of the hub's 8-token set, and nothing else:
  // container.color is [Deprecated] and stays a JSON record.
  const expected = [
    'container.height',
    'container.width',
    'container.shape',
    'activeIndicator.color',
    'activeIndicator.size',
    'contained.container.color',
    'contained.activeIndicator.color',
  ].map(path => `comp.loadingIndicator.${path}`).sort()
  expect(paths.sort()).toEqual(expected)
  expect(paths.length).toBe(7)
  // The three color rows are live role references; the geometry rows are
  // literals (androidx ContainerWidth/Height/Shape + ActiveSize agree).
  for (const path of [
    'comp.loadingIndicator.activeIndicator.color',
    'comp.loadingIndicator.contained.container.color',
    'comp.loadingIndicator.contained.activeIndicator.color',
  ]) expect(leafKinds[path]).toBe('reference')
  for (const path of [
    'comp.loadingIndicator.activeIndicator.size',
    'comp.loadingIndicator.container.height',
    'comp.loadingIndicator.container.width',
    'comp.loadingIndicator.container.shape',
  ]) expect(leafKinds[path]).toBe('literal')
  // The deprecated secondary-container container row is not published.
  // NOT published (androidx v_7_0 already dropped it).
})

test('geometry: the official expansion is deterministic, the grid catches every Sunny tip, and sampleMorph wraps + interpolates', () => {
  // Rebuilding the sequence from the library's resolved shape table is
  // byte-identical to the module-level tables (pure function, no hidden
  // state). `materialShapesData` (the JSON) is pinned separately.
  const rebuilt = SEQUENCE.map(n => buildShape(MATERIAL_SHAPES[n]))
  for (let s = 0; s < 7; s++) {
    expect(rebuilt[s].length).toBe(72)
    for (let v = 0; v < 72; v++) expect(rebuilt[s][v]).toBe(LOADING_INDICATOR_SHAPES[s][v])
  }
  // Sunny (star 8, outer vertex 0 at −90°) puts all 8 rounded tips ON the
  // shared 5° grid, every 45° (9 indices apart), at the unit radius — the
  // transcription's strongest golden pin (angle convention + rounding +
  // sampling in one assert).
  const sunny = LOADING_INDICATOR_SHAPES[4]
  for (let k = 0; k < 8; k++) expect(sunny[(k * 9) % 72] > 0.999).toBe(true)
  // sampleMorph: t = 0 is exactly shape 0, t = 3.5 the per-vertex radius
  // midpoint of shapes 3|4, t = 7 wraps onto shape 0 again (cycle close).
  const zero = sampleMorph(LOADING_INDICATOR_SHAPES, 0)
  const shape0 = toVertices(LOADING_INDICATOR_SHAPES[0])
  for (let v = 0; v < 72; v++) {
    expect(zero[v][0]).toBe(shape0[v][0])
    expect(zero[v][1]).toBe(shape0[v][1])
  }
  const mid = sampleMorph(LOADING_INDICATOR_SHAPES, 3.5)
  const a = toVertices(LOADING_INDICATOR_SHAPES[3])[0]
  const b = toVertices(LOADING_INDICATOR_SHAPES[4])[0]
  expect(Math.abs(mid[0][0] - (a[0] + b[0]) / 2) <= 1e-12).toBe(true)
  expect(Math.abs(mid[0][1] - (a[1] + b[1]) / 2) <= 1e-12).toBe(true)
  expect(sampleMorph(LOADING_INDICATOR_SHAPES, 7)[0][0]).toBe(zero[0][0])
})

test('geometry: the determinate morph pins — circle at 0 → SoftBurst at 1 (per-vertex radius lerp, clamped endpoints), −180°·progress rotation', () => {
  // The circle endpoint: the factory's CIRCULAR silhouette (kind
  // "circle", rotated 360/20 = 18° — a no-op on the rotation-invariant
  // table) on buildShape's shared 72-grid. The normalized table is
  // all-ones to polyline precision (the 1° outline samples within
  // ~4e-5; max 1 exact by normalization) — a FLAT table, unlike the
  // indeterminate set (whose deepest valley, Cookie4Sided's ~0.571, is
  // pinned in the shape-record test above).
  const circle = buildShape({
    shape: { kind: 'circle' },
    transform: { rotateDeg: 360 / 20 },
  })
  expect(circle.length).toBe(72)
  expect(Math.max(...circle)).toBe(1)
  expect(Math.min(...circle) > 0.999).toBe(true)
  // progress 0 = the circle exactly; 1 = SoftBurst (the official set's
  // shape 0) exactly; 0.5 = the per-vertex midpoint. This is androidx's
  // activeMorphIndex/adjustedProgress math collapsed to the identity
  // over ONE morph (progress = 1 lands ON SoftBurst — the source pins
  // the mod-1 snap-to-zero case to 1.0).
  const at0 = determinateShape(0)
  const at1 = determinateShape(1)
  const half = determinateShape(0.5)
  for (let v = 0; v < 72; v++) {
    expect(at0[v]).toBe(circle[v])
    expect(at1[v]).toBe(LOADING_INDICATOR_SHAPES[0][v])
    expect(Math.abs(half[v] - (circle[v] + LOADING_INDICATOR_SHAPES[0][v]) / 2) <= 1e-12).toBe(
      true,
    )
  }
  // The INVALID INPUT POLICY (clamp01): NaN reports 0, out-of-range
  // coerces — the endpoints, not NaN-poisoned geometry.
  const nan = determinateShape(Number.NaN)
  const over = determinateShape(7)
  const under = determinateShape(-3)
  for (let v = 0; v < 72; v++) {
    expect(nan[v]).toBe(circle[v])
    expect(over[v]).toBe(LOADING_INDICATOR_SHAPES[0][v])
    expect(under[v]).toBe(circle[v])
  }
  // The rotation: −progress × 180° counterclockwise, clamped like the
  // shape (=== via boolean to dodge the -0/Object.is trap at NaN → 0).
  expect(determinateRotationDegrees(0)).toBe(-0 + 0)
  expect(determinateRotationDegrees(0.5)).toBe(-90)
  expect(determinateRotationDegrees(1)).toBe(-180)
  expect(determinateRotationDegrees(2)).toBe(-180)
  expect(determinateRotationDegrees(Number.NaN) === 0).toBe(true)
})

test('geometry: the corrected oval (circle-factory silhouette, scaleY 0.64, rotate −45°) matches an independently computed ellipse', () => {
  // Expected values computed INLINE from plain trig — the ellipse with
  // semi-axes a = 1, b = 0.64 rotated φ = −45°; its radial function in
  // grid direction θ (canvas frame, y down) is
  //   r(θ) = a·b / sqrt((b·cos(θ−φ))² + (a·sin(θ−φ))²),
  // so the long axis (θ = 315°/135°) reads a = 1, the short axis
  // (θ = 45°) reads b = 0.64. Neither buildShape's output nor the JSON
  // table feeds the expectation (no self-referential pinning) — this
  // proves scaleY and rotate still apply correctly after the oval's
  // polygon→circle kind swap. The 1°-outline polyline error is
  // ≤ ~4e-5 relative; 1e-4 leaves margin.
  const oval = LOADING_INDICATOR_SHAPES[6]
  const a = 1
  const b = 0.64
  const phi = (-45 * Math.PI) / 180
  const rad = Math.PI / 180
  const at = (deg: number) =>
    (a * b) / Math.sqrt((b * Math.cos((deg * rad) - phi)) ** 2 + (a * Math.sin((deg * rad) - phi)) ** 2)
  for (const deg of [0, 45, 90, 135]) {
    expect(Math.abs(oval[deg / 5] - at(deg)) <= 1e-4).toBe(true)
  }
  // The axis directions land exactly (sanity on the reference itself):
  expect(at(135)).toBe(a)
  expect(at(45)).toBe(b)
})

test('determinate mode: the static impl mounts (no timeline exists to settle), the mode flip remounts determinate ↔ indeterminate, the progress step re-resolves', async () => {
  // Manual clock (the fixture still carries the indeterminate loops in
  // other rows); the determinate rows draw STATICALLY — structural
  // presence only, the frozen Circle → SoftBurst geometry and the
  // −180°·progress rotation are pinned by the pure tests above (the
  // headless API reads TEXT spans; canvases carry none — the
  // evidence-boundary pattern, stated per test).
  const app = await open('../../../../../playground/tests/fixtures/loading-indicator.tsx', { clock: {} }) // manual: infinite loops elsewhere
  expect(app.shows('id:demo-determinate')).toBe(true)
  expect(app.shows('id:demo-determinate-contained')).toBe(true)
  // One shared slot flips progress ↔ undefined: the JSX-expression
  // branch unmounts one impl and mounts the other (bodies run once —
  // the reactive rule), the loops dying via cleanup.
  expect(app.shows('id:demo-mode')).toBe(true)
  expect(app.texts()).toContain('mode: determinate')
  await app.press('id:mode-toggle')
  await app.waitFor('text:mode: indeterminate')
  expect(app.shows('id:demo-mode')).toBe(true)
  await app.press('id:mode-toggle')
  await app.waitFor('text:mode: determinate')
  expect(app.shows('id:demo-mode')).toBe(true)
  // The progress step advances the signal the determinate rows read
  // (0.4 → 0.6): the frozen geometry re-resolves per press — same
  // JS-per-redraw class as progress.tsx's determinate forms.
  await app.press('id:progress-step')
  await app.waitFor('text:progress: 0.6')
})

/**
 * FNV-1a over the radius tables — the cycle's identity pin (moved here with
 * the sequence: it is this component's data, not the shape library's).
 */
function fingerprint(table: Shape): string {
  let hash = 0x811C9DC5
  const text = table.map(radius => radius.toFixed(9)).join('|')
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

test('indicator regression: the 7 cycle tables are untouched by the 35-shape library', () => {
  const ordered = [
    'softBurst',
    'cookie9Sided',
    'pentagon',
    'pill',
    'sunny',
    'cookie4Sided',
    'oval',
  ]
  expect(LOADING_INDICATOR_SHAPES.length).toBe(7)
  const recorded = [
    '399de60b',
    '11ef92d0',
    'c49cb7a3',
    'a4f8a63b',
    '8ddedf2b',
    '0858a88b',
    'f6dd93ab',
  ]
  for (let i = 0; i < ordered.length; i++) {
    const rebuilt = buildShape(MATERIAL_SHAPES[ordered[i]])
    expect(rebuilt).toEqual(LOADING_INDICATOR_SHAPES[i])
    expect(fingerprint(rebuilt)).toBe(recorded[i])
  }
})
