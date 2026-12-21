/**
 * FAB — the pure geometry, the token rows the renderer consumes and the
 * reduced-motion policy.
 *
 * `comp.fab.*` / `comp.extendedFab.*` are DECLARED in `./tokens.ts`; that
 * declaration IS the specification, so no colorway content/container/
 * state-layer color, no typescale and no scheme flip is re-checked here —
 * resolution and app overrides are the token core's contract
 * (`tests/foundation/component-tokens.test.tsx`,
 * `comp-tokens-direct.test.tsx`, `material-theme.test.tsx`), the row
 * ADDRESSES are walked once, globally, by
 * `tests/foundation/token-naming.test.tsx`, and painted pixels stay with
 * `tools/screenshots/`.
 *
 * What is left is what a declaration cannot answer: the AnimatedFab's shape
 * endpoints, its canvas-space draw points (the corner-clustering regression)
 * and its press path, the corner/elevation/shadow-color channel math, the
 * color-set → API mapping, the declaration-level size/state-row pins the
 * resolvers read, and the reduced-motion policy. The prop combinations —
 * press routing per style and size, the disabled gate, the icon slots, the
 * extended form's label and expand/collapse, the icon-only tooltip — are
 * `./fab-playground.test.tsx`'s, driven through the fab and extended-fab
 * playgrounds; the 48dp touch target's hit surface is `./fab-web-hit.test.tsx`'s.
 * The reduced-motion cases still open tests/fixtures/fab.tsx.
 */

import { expect, open, test } from 'nsh/test'

import { createThemeSource, lightSys, materialRef } from '../../../src'
import { ANIMATED_FAB_SHAPES, animatedFabPoints } from '../../../src/components/fab'
import { parseShadowLayers } from '../../../src/components/fab/colors'
import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  extendedMorphMetrics,
  FAB_COLOR_SET,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
  fabColorSources,
  fabFocusIndicator,
  fabMetrics,
} from '../../../src/components/fab/tokens'
import { LOADING_INDICATOR_SHAPES } from '../../../src/components/loading-indicator'
import { VERTEX_COUNT } from '../../../src/foundation/shape'
import { shadowWithColor } from '../../../src/foundation/style'
import { cornerRadius, elevationStyle, typeStyle } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/** Every leaf path of a definition object, prefixed with its namespace. */
function leafPaths(defaults: Record<string, unknown>, namespace: string[]): string[] {
  const paths: string[] = []
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object' && !('derive' in value)) {
        walk(value as Record<string, unknown>, [...prefix, key])
      }
      else {
        paths.push(prefix.concat(key).join('.'))
      }
    }
  }
  walk(defaults, namespace)
  return paths
}

test('sizes: the token tree pins every hub size (small through large) and its shape/icon rows', () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, BASE, FAB_SPEC_TOKEN_NAME)
  // icon-only: regular 56 is md.comp.fab's default set; small 40 is the
  // pinned FabSmallTokens.kt value with CornerMedium (12dp — the hub
  // publishes no small shape); medium is the hub 80/28/large-increased
  // row; large is 96/36/extra-large.
  expect(fab.container.height()).toBe(56)
  expect(fab.container.width()).toBe(56)
  expect(fab.icon.size()).toBe(24)
  expect(fab.small.container.height()).toBe(40)
  expect(fab.small.container.width()).toBe(40)
  expect(fab.small.icon.size()).toBe(24)
  expect(cornerRadius(fab.small.container.shape(), fab.small.container.height())).toBe(12)
  expect(fab.medium.container.height()).toBe(80)
  expect(fab.medium.container.width()).toBe(80)
  expect(fab.medium.icon.size()).toBe(28)
  expect(cornerRadius(fab.medium.container.shape(), fab.medium.container.height())).toBe(20)
  expect(fab.large.container.height()).toBe(96)
  expect(fab.large.container.width()).toBe(96)
  expect(fab.large.icon.size()).toBe(36)
  expect(cornerRadius(fab.container.shape(), fab.container.height())).toBe(16)
  expect(cornerRadius(fab.large.container.shape(), fab.large.container.height())).toBe(28)
  // labeled: md.comp.extended-fab small (56) / medium (80) / large (96).
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, BASE, EXTENDED_FAB_TOKEN_NAME)
  expect(ext.small.container.height()).toBe(56)
  expect(ext.small.icon.size()).toBe(24)
  expect(ext.medium.container.height()).toBe(80)
  expect(ext.medium.icon.size()).toBe(28)
  expect(ext.large.container.height()).toBe(96)
  expect(ext.large.icon.size()).toBe(36)
  expect(cornerRadius(ext.small.container.shape(), ext.small.container.height())).toBe(16)
  expect(cornerRadius(ext.medium.container.shape(), ext.medium.container.height())).toBe(20)
  expect(cornerRadius(ext.large.container.shape(), ext.large.container.height())).toBe(28)
  // the per-size spaces (16/8/16 small, 26/12/26 medium, 28/16/28 large)
  expect(ext.small.leadingSpace()).toBe(16)
  expect(ext.small.iconLabelSpace()).toBe(8)
  expect(ext.small.trailingSpace()).toBe(16)
  expect(ext.medium.leadingSpace()).toBe(26)
  expect(ext.medium.iconLabelSpace()).toBe(12)
  expect(ext.medium.trailingSpace()).toBe(26)
  expect(ext.large.leadingSpace()).toBe(28)
  expect(ext.large.iconLabelSpace()).toBe(16)
  expect(ext.large.trailingSpace()).toBe(28)
  // The hub's label TYPOGRAPHY rows, resolved to the real typescale columns.
  expect(ext.small.labelText.size()).toBe(typeStyle('titleMedium').fontSize)
  expect(ext.small.labelText.weight()).toBe(500)
  expect(ext.medium.labelText.size()).toBe(typeStyle('titleLarge').fontSize)
  expect(ext.medium.labelText.weight()).toBe(400)
  expect(ext.large.labelText.size()).toBe(typeStyle('headlineSmall').fontSize)
  expect(ext.large.labelText.weight()).toBe(400)
})

test('fabMetrics: hub size names map to their size rows; legacy aliases keep 56', () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, BASE, FAB_SPEC_TOKEN_NAME)
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, BASE, EXTENDED_FAB_TOKEN_NAME)
  expect(fabMetrics(fab, ext, 'small', false).height).toBe(40)
  expect(fabMetrics(fab, ext, 'regular', false).height).toBe(56)
  expect(fabMetrics(fab, ext, 'medium', false).height).toBe(80)
  expect(fabMetrics(fab, ext, 'large', false).height).toBe(96)
  expect(fabMetrics(fab, ext, 'regular', false).width).toBe(56)
  expect(fabMetrics(fab, ext, 'medium', false).width).toBe(80)
  expect(fabMetrics(fab, ext, 'small', true).height).toBe(56)
  expect(fabMetrics(fab, ext, 'medium', true).height).toBe(80)
  expect(fabMetrics(fab, ext, 'large', true).height).toBe(96)
  // Legacy names: regular+label and extended are the 56dp labeled small form.
  expect(fabMetrics(fab, ext, 'regular', true).height).toBe(56)
  expect(fabMetrics(fab, ext, 'extended', true).height).toBe(56)
  expect(fabMetrics(fab, ext, 'extended', false).height).toBe(56)
})

test('extended morph: collapse keeps the extended tier height as a square', () => {
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, BASE, EXTENDED_FAB_TOKEN_NAME)
  // Small extended (56) collapses to a 56 square, not the 40dp small FAB.
  const small = extendedMorphMetrics(ext, 'small', false)
  expect(small.height).toBe(56)
  expect(small.width).toBe(56)
  expect(small.iconSize).toBe(24)
  expect(small.leadingSpace).toBe(16)
  expect(small.trailingSpace).toBe(16)
  expect(small.shape).toBe(ext.small.container.shape())
  const expanded = extendedMorphMetrics(ext, 'small', true)
  expect(expanded.height).toBe(56)
  expect(expanded.width).toBe(null)
  expect(expanded.iconLabelSpace).toBe(8)
  // Medium and large stay their own heights. regular/extended alias small.
  expect(extendedMorphMetrics(ext, 'medium', false).width).toBe(80)
  expect(extendedMorphMetrics(ext, 'large', false).width).toBe(96)
  expect(extendedMorphMetrics(ext, 'regular', false).height).toBe(56)
  expect(extendedMorphMetrics(ext, 'extended', false).height).toBe(56)
})

test('tone variants: each tone maps to its plain (non-container) set', () => {
  // The API→row rule (independent of rendered pixels): each tone variant maps
  // to the plain md.comp.fab.<tone> set, not the legacy *-container set, and
  // the pure accessor resolves different container/content rows for it.
  const fab = componentTokenTree(FAB_SPEC_TOKENS, BASE, FAB_SPEC_TOKEN_NAME)
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, BASE, EXTENDED_FAB_TOKEN_NAME)
  for (const [tone, set, legacy, container] of [
    [
      'primaryTone',
      'primary',
      'primary',
      'primaryContainer',
    ],
    [
      'secondaryTone',
      'secondary',
      'secondary',
      'secondaryContainer',
    ],
    [
      'tertiaryTone',
      'tertiary',
      'tertiary',
      'tertiaryContainer',
    ],
  ] as const) {
    expect(FAB_COLOR_SET[tone]).toBe(set)
    expect(FAB_COLOR_SET[legacy]).toBe(container)
    const toneColors = fabColorSources(fab, ext, tone, false)
    const tonalColors = fabColorSources(fab, ext, legacy, false)
    expect(toneColors.container.color()).toBe(fab[set].container.color())
    expect(toneColors.container.color()).not.toBe(tonalColors.container.color())
  }
})

test('animated fab: the morph endpoints are the unit circle and the official Cookie9Sided', () => {
  // The circle endpoint is the trivial r(θ) = 1 table on the shared grid.
  expect(ANIMATED_FAB_SHAPES.circle.length).toBe(VERTEX_COUNT)
  for (const r of ANIMATED_FAB_SHAPES.circle) expect(r).toBe(1)
  // The cookie endpoint IS the official sequence's Cookie9Sided (index 1 of
  // the loading-indicator cycle; construction
  // src/foundation/shape-data.ts, verbatim MaterialShapes.kt).
  expect(ANIMATED_FAB_SHAPES.cookie).toEqual(LOADING_INDICATOR_SHAPES[1])
  // Both endpoints sit on the shared 72-vertex grid, so the per-vertex
  // radius lerp bends edges and can never self-intersect.
  expect(ANIMATED_FAB_SHAPES.cookie.length).toBe(VERTEX_COUNT)
})

test('animated fab: the draw points fill the canvas, centered — not corner-clustered', () => {
  // The draw-origin regression pin: the canvas points of BOTH endpoints
  // must be canvas-space coordinates. Points left in shape space
  // (centered on the origin: negative AND positive) draw the silhouette
  // in the top-left corner, clipped — exactly the bug this test exists
  // to catch (the earlier radius-table pins could not).
  const CANVAS = 56 // SIZES.regular — the component's footprint
  for (const shape of ['circle', 'cookie'] as const) {
    const pts = animatedFabPoints(shape, CANVAS)
    expect(pts.length).toBe(VERTEX_COUNT)
    const xs = pts.map(p => p[0])
    const ys = pts.map(p => p[1])
    for (const [x, y] of pts) {
      // Fully inside the canvas (the half-point inset keeps the
      // anti-aliased edge in).
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(CANVAS)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(CANVAS)
    }
    // Centered: the silhouette straddles the canvas middle on BOTH
    // axes — a corner draw (the regression) has min ≈ max on some axis.
    expect(Math.min(...xs)).toBeLessThan(CANVAS / 2)
    expect(Math.max(...xs)).toBeGreaterThan(CANVAS / 2)
    expect(Math.min(...ys)).toBeLessThan(CANVAS / 2)
    expect(Math.max(...ys)).toBeGreaterThan(CANVAS / 2)
  }
  // The circle reaches the canvas edge on every extreme (radius table 1
  // scaled with the half-point inset: ≈0.5) and its midpoints are the
  // canvas center exactly.
  const circle = animatedFabPoints('circle', CANVAS)
  const cxs = circle.map(p => p[0])
  const cys = circle.map(p => p[1])
  expect(Math.abs(Math.min(...cxs) - 0.5) < 0.05).toBe(true)
  expect(Math.abs(Math.max(...cxs) - (CANVAS - 0.5)) < 0.05).toBe(true)
  expect(Math.abs(Math.min(...cys) - 0.5) < 0.05).toBe(true)
  expect(Math.abs(Math.max(...cys) - (CANVAS - 0.5)) < 0.05).toBe(true)
  // MaterialShapes.kt rotates the star's first tooth from 0° to −90°.
  // The vertical line through that tooth is a mirror axis, so reflecting
  // angle θ across it gives 180° − θ. In canvas space the reflected point
  // has the same y and x reflected about the canvas midpoint.
  const cookie = animatedFabPoints('cookie', CANVAS)
  for (let i = 0; i < VERTEX_COUNT; i++) {
    const mirrored = cookie[(VERTEX_COUNT * 1.5 - i) % VERTEX_COUNT]
    expect(Math.abs(mirrored[0] - (CANVAS - cookie[i][0])) < 1e-9).toBe(true)
    expect(Math.abs(mirrored[1] - cookie[i][1]) < 1e-9).toBe(true)
  }
})

test('elevation rows: every applied color set rests at L3, hovers at L4 and stays L3 in focus/pressed', () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, BASE, FAB_SPEC_TOKEN_NAME)
  for (const variant of [
    'primary',
    'secondary',
    'tertiary',
    'surface',
    'primaryTone',
    'secondaryTone',
    'tertiaryTone',
  ] as const) {
    const set = fab[FAB_COLOR_SET[variant]]
    // md.comp.fab.<set>.container.elevation = md.sys.elevation.level3 (the dp
    // is the elevation's shadow depth, 6 — the sys row's own value).
    expect(set.container.elevation().dp).toBe(6)
    expect(set.container.elevation().boxShadow).toBe(elevationStyle('level3').boxShadow)
    // <hovered>.container.elevation = level4; focused/pressed stay level3.
    expect(set.hovered.container.elevation().dp).toBe(8)
    expect(set.hovered.container.elevation().boxShadow).toBe(elevationStyle('level4').boxShadow)
    expect(set.focused.container.elevation().boxShadow).toBe(elevationStyle('level3').boxShadow)
    expect(set.pressed.container.elevation().boxShadow).toBe(elevationStyle('level3').boxShadow)
  }
})

test('state rows: per-state opacities are the sys rows; every state-layer/icon color is the content role', () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, BASE, FAB_SPEC_TOKEN_NAME)
  for (const variant of [
    'primary',
    'secondary',
    'tertiary',
    'surface',
    'primaryTone',
    'secondaryTone',
    'tertiaryTone',
  ] as const) {
    const set = fab[FAB_COLOR_SET[variant]]
    // md.sys.state.<hover|focus|pressed>.state-layer-opacity
    expect(set.hovered.stateLayer.opacity()).toBe(0.08)
    expect(set.focused.stateLayer.opacity()).toBe(0.1)
    expect(set.pressed.stateLayer.opacity()).toBe(0.1)
    // "the state layer color is the same as the icon color" (hub States), and
    // each per-state icon row is its own addressable leaf.
    for (const state of ['hovered', 'focused', 'pressed'] as const) {
      expect(set[state].stateLayer.color()).toBe(set.icon.color())
      expect(set[state].icon.color()).toBe(set.icon.color())
    }
  }
})

test('variant mapping: legacy names stay tonal-container, additive *Tone names select the plain sets', () => {
  expect(FAB_COLOR_SET).toEqual({
    primary: 'primaryContainer',
    secondary: 'secondaryContainer',
    tertiary: 'tertiaryContainer',
    surface: 'surface',
    primaryTone: 'primary',
    secondaryTone: 'secondary',
    tertiaryTone: 'tertiary',
  })
  // Both families are exposed: the plain Expressive tone sets...
  const leaves = leafPaths(FAB_SPEC_TOKENS as Record<string, unknown>, ['comp', 'fab'])
  for (const tone of ['primary', 'secondary', 'tertiary']) {
    expect(leaves.some(path => path.startsWith(`comp.fab.${tone}.`))).toBe(true)
  }
  // ...and the legacy tonal-container sets, unchanged.
  for (const tonal of ['primaryContainer', 'secondaryContainer', 'tertiaryContainer']) {
    expect(leaves.some(path => path.startsWith(`comp.fab.${tonal}.`))).toBe(true)
  }
})

test('shadow-color: every applied set publishes the scrim substitute, re-tinted through shadowWithColor', () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, BASE, FAB_SPEC_TOKEN_NAME)
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, BASE, EXTENDED_FAB_TOKEN_NAME)
  for (const variant of [
    'primary',
    'secondary',
    'tertiary',
    'surface',
    'primaryTone',
    'secondaryTone',
    'tertiaryTone',
  ] as const) {
    // Hub container.shadow-color = md.sys.color.shadow; scrim is the recorded
    // role substitute (the value the sys elevation strings bake in).
    expect(fab[FAB_COLOR_SET[variant]].container.shadowColor()).toBe('#000000')
  }
  for (const set of ['primaryContainer', 'secondaryContainer', 'tertiaryContainer'] as const) {
    expect(ext[set].container.shadowColor()).toBe('#000000')
  }
  // The renderer's channel: the baked shadow re-tinted with the row's color.
  const shadow = fab.primaryContainer.container.elevation().boxShadow
  expect(shadowWithColor(shadow, '#000000')).toContain('rgba(0, 0, 0')
  expect(shadowWithColor(shadow, '#ff0000')).toContain('rgba(255, 0, 0')
})

test('shadow parser: elevation boxShadow layers become canvas shadow geometry and colour', () => {
  expect(parseShadowLayers(null)).toEqual([])
  expect(parseShadowLayers(elevationStyle('level3').boxShadow as string)).toEqual([
    {
      offsetX: 0,
      offsetY: 4,
      blur: 8,
      spread: 3,
      color: 'rgba(0,0,0,0.15)',
    },
    {
      offsetX: 0,
      offsetY: 1,
      blur: 3,
      spread: 0,
      color: 'rgba(0,0,0,0.30)',
    },
  ])
  expect(
    parseShadowLayers(
      shadowWithColor(
        '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)',
        '#ff0000',
      ),
    ),
  ).toEqual([
    {
      offsetX: 0,
      offsetY: 4,
      blur: 8,
      spread: 3,
      color: 'rgba(255, 0, 0, 0.1500)',
    },
    {
      offsetX: 0,
      offsetY: 1,
      blur: 3,
      spread: 0,
      color: 'rgba(255, 0, 0, 0.3000)',
    },
  ])
  // Negative offsets, a missing spread and non-px units parse too; garbage drops.
  expect(parseShadowLayers('-2 3px 4px #000000')).toEqual([
    {
      offsetX: -2,
      offsetY: 3,
      blur: 4,
      spread: 0,
      color: '#000000',
    },
  ])
  expect(parseShadowLayers('not a shadow')).toEqual([])
})

test('fabColorSources: icon-only reads comp.fab.<set>; labeled reads comp.extendedFab.<set>; surface+label keeps comp.fab.surface', () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, BASE, FAB_SPEC_TOKEN_NAME)
  const ext = componentTokenTree(EXTENDED_FAB_TOKENS, BASE, EXTENDED_FAB_TOKEN_NAME)
  const iconOnly = fabColorSources(fab, ext, 'primary', false)
  expect(iconOnly.container.color()).toBe('#eaddff')
  expect(iconOnly.icon.color()).toBe('#4f378b')
  const labeled = fabColorSources(fab, ext, 'primary', true)
  expect(labeled.container.color()).toBe('#eaddff')
  expect(labeled.icon.color()).toBe('#4f378b')
  expect(labeled.label.color()).toBe('#4f378b')
  expect(labeled.hovered.label.color()).toBe('#4f378b')
  expect(labeled.hovered.icon.color()).toBe('#4f378b')
  // No extended-fab surface set: the labeled surface form keeps the fab
  // surface colors and its icon.color doubles as the label color.
  const surfaceLabel = fabColorSources(fab, ext, 'surface', true)
  expect(surfaceLabel.container.color()).toBe('#ece6f0')
  expect(surfaceLabel.icon.color()).toBe('#6750a4')
  expect(surfaceLabel.label.color()).toBe('#6750a4')
  // The Expressive TONE styles are a DIFFERENT set from the tonal-container
  // aliases: primary tone = primary/on-primary, container = primary-container/
  // on-primary-container. Both the icon-only and labeled forms select it.
  const tone = fabColorSources(fab, ext, 'primaryTone', false)
  expect(tone.container.color()).toBe('#6750a4')
  expect(tone.icon.color()).toBe('#ffffff')
  expect(tone.container.color()).not.toBe(iconOnly.container.color())
  expect(tone.icon.color()).not.toBe(iconOnly.icon.color())
  const labeledTone = fabColorSources(fab, ext, 'primaryTone', true)
  expect(labeledTone.container.color()).toBe('#6750a4')
  expect(labeledTone.label.color()).toBe('#ffffff')
  expect(labeledTone.label.color()).not.toBe(labeled.label.color())
})

test('focus indicator: the baseline surface set resolves the hub\'s 3dp ring 2dp outside', () => {
  const fab = componentTokenTree(FAB_SPEC_TOKENS, BASE, FAB_SPEC_TOKEN_NAME)
  // md.sys.state.focus-indicator.* (3dp thick, 2dp outside) on the set's own
  // color row.
  expect(fabFocusIndicator(fab.surface.focus.indicator)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: fab.surface.focus.indicator.color(),
    outlineStyle: 'solid',
  })
})

test('reduced motion: the press springs land, and the labeled form still expands/collapses', async () => {
  // The press scale and the AnimatedFab's shape spring land at once; the
  // width/padding LayoutAnimation is skipped. State must still change.
  const app = await open('../../fixtures/fab.tsx', { clock: {}, reducedMotion: true })
  await app.press('id:f-expand-collapse')
  await app.waitFor('text:collapsed')
  await app.press('id:f-expand-collapse')
  await app.waitFor('text:expanded')
  await app.press('id:f-animated')
  expect(app.texts().filter(t => t === '1').length).toBe(1)
})
