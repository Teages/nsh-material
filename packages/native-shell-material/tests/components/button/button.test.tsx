/**
 * Targeted validation for the token-stack Button + IconButton rebuilds
 * (beyond the legacy 80-test suite): variant/state colors read through
 * the theme roles, theme-switch reactivity, per-size typescale,
 * disabled/loading gating, the icon contract, touch-target math,
 * keyboard activation and the platform-specific press-feedback branches
 * (android ripple vs state layer). Theme values asserted here come from
 * src/foundation/theme/tokens/color.json — the test fails if either the data pipeline or the baseline color data
 * drifts.
 *
 * The icon-button cases open playground/tests/fixtures/icon-button.tsx. EVIDENCE
 * BOUNDARY: the headless API reads TEXT spans only
 * and an IconButton's content is a Canvas icon, so the color assertions
 * run through fixture probes bound to the component's own
 * `iconButtonColors` RESOLVER — they verify the resolver's values and
 * reactivity, NOT that the real IconButton nodes visually update
 * (selected/disabled/theme). CONTAINER colors are verified as resolver
 * values ENCODED IN THE PROBE SPANS' `color` — this engine build does
 * not surface spanStyle().backgroundColor from a nested Text's style, so
 * no assertion reads a rendered background; rendered container/hover/
 * selected visuals are covered by the CDP verification. Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do).
 */

import type { ComponentOverrideTree, ThemeSource } from '../../../src'

import type { IconButtonTokenContract } from '../../../src/components/button/icon-button-tokens'
import type { ButtonTokenContract } from '../../../src/components/button/tokens'
import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, extendRef, extendSys, lightSys, materialRef } from '../../../src'
import { iconButtonColors, textActionThemeOverrides } from '../../../src/components/button'
import { ICON_BUTTON_TOKENS } from '../../../src/components/button/icon-button-tokens'
import {
  BUTTON_SIZE_TOKENS,
  BUTTON_SIZES,
  BUTTON_TOKENS,
  BUTTON_VARIANTS,
} from '../../../src/components/button/tokens'
import { blend, hitSlopForTarget, springTransition, withAlpha } from '../../../src/foundation/style'
import { bezier, cornerRadius, spring } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'
import { tokenPath } from '../../../src/foundation/token/material-theme'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/**
 * blend() is cross-checked against the live-DOM values a now-retired CDP
 * style probe measured (git history): hover rgb(115,94,171), pressed
 * rgb(118,98,173) — keep these three in sync.
 */

/** baseline data (src/foundation/theme/tokens/color.json) light/dark values the assertions below pin to. */
const LIGHT = {
  onPrimary: '#ffffffff',
  onSecondary: '#ffffffff',
  onSecondaryContainer: '#4a4458ff',
  onSurfaceVariant: '#49454fff',
  primary: '#6750a4ff',
  secondary: '#625b71ff',
  secondaryContainer: '#e8def8ff',
  surfaceContainer: '#f3edf7ff',
  inverseSurface: '#322f35ff',
  inverseOnSurface: '#f5eff7ff',
}
const DARK = { onPrimary: '#381e72ff', primary: '#d0bcffff', onSurfaceVariant: '#cac4d0ff' }

test('variants: press works and label colors follow the color-role tokens', async () => {
  const app = await open('../../../../../playground/tests/fixtures/button.tsx', { clock: {} })
  const cases: Array<[id: string, label: string, color: string]> = [
    ['filled', 'filled', LIGHT.onPrimary],
    ['tonal', 'tonal', LIGHT.onSecondaryContainer],
    ['outlined', 'outlined', LIGHT.onSurfaceVariant],
    ['text', 'text', LIGHT.primary],
    ['elevated', 'elevated', LIGHT.primary],
  ]
  for (const [id, label, color] of cases) {
    await app.press(`id:b-${id}`)
    expect(app.texts()).toContain('1')
    expect(app.spanStyle(`id:b-${id} >> text:${label}`).color).toBe(color)
  }
})

test('theme switching: scoped colors are reactive to the system appearance', async () => {
  const app = await open('../../../../../playground/tests/fixtures/button.tsx', { clock: {} })
  expect(app.spanStyle('id:b-filled >> text:filled').color).toBe(LIGHT.onPrimary)
  await app.setColorScheme('dark')
  await app.waitUntil(
    () => app.spanStyle('id:b-filled >> text:filled').color === DARK.onPrimary,
  )
  await app.setColorScheme('light')
  await app.waitUntil(
    () => app.spanStyle('id:b-filled >> text:filled').color === LIGHT.onPrimary,
  )
})

test('sizes: label typescale follows the per-size type tokens', async () => {
  const app = await open('../../../../../playground/tests/fixtures/button.tsx', { clock: {} })
  // [label, expected fontSize, expected weight] per md.comp.button.(size)
  const rows: Array<[string, number, number]> = [
    ['SXS', 14, 500], // label-large
    ['SSM', 14, 500], // label-large
    ['SMD', 16, 500], // title-medium
    ['SLG', 24, 400], // headline-small
    ['SXL', 32, 400], // headline-large
  ]
  for (const [label, size, weight] of rows) {
    const style = app.spanStyle(`text:${label}`)
    expect(style.fontSize).toBe(size)
    expect(style.fontWeight).toBe(weight)
  }
})

test('disabled: presses are rejected and the label shows the disabled token', async () => {
  const app = await open('../../../../../playground/tests/fixtures/button.tsx', { clock: {} })
  await expect(() => app.press('id:b-disabled')).rejects.toThrow()
  // on-surface (#1d1b20) at 0.38 alpha → #1d1b2061
  expect(app.spanStyle('id:b-disabled >> text:Disabled').color).toBe('#1d1b2061')
})

test('loading: not pressable while loading, released after it ends', async () => {
  const app = await open('../../../../../playground/tests/fixtures/button.tsx', { clock: {} })
  await expect(() => app.press('id:b-loading')).rejects.toThrow()
  await app.press('id:b-loading-off')
  await app.press('id:b-loading')
  expect(app.texts()).toContain('100')
})

test('icon contract: name slots render and stay pressable', async () => {
  const app = await open('../../../../../playground/tests/fixtures/button.tsx', { clock: {} })
  await app.press('id:b-icon-name')
  expect(app.texts()).toContain('1')
})

test('color math: withAlpha multiplies the existing alpha; blend composites opaquely', () => {
  // opaque base at .10 / .38 (disabled container / content opacities)
  expect(withAlpha('#1d1b20', 0.1)).toBe('#1d1b201a')
  expect(withAlpha('#1d1b20', 0.38)).toBe('#1d1b2061')
  // a color that already carries alpha keeps being scaled, never forced opaque
  expect(withAlpha('#1d1b2061', 0.5)).toBe('#1d1b2031')
  // boundaries
  expect(withAlpha('#ffffff', 0)).toBe('#ffffff00')
  expect(withAlpha('#ffffff', 1)).toBe('#ffffffff')
  // flat composite: on-primary 8% over primary = the hover state layer color
  expect(blend('#6750a4', '#ffffff', 0.08)).toBe('#735eab')
})

test('touch targets: hitSlop lifts sub-48dp sizes to the 48dp minimum', () => {
  expect(hitSlopForTarget(32, 32)).toBe(8) // xs 32 → 48
  expect(hitSlopForTarget(40, 40)).toBe(4) // sm 40 → 48
  expect(hitSlopForTarget(56, 56)).toBe(undefined) // md+ already ≥ 48
})

test('geometry: rest corner resolves to half the height; fast.spatial approx is sane', () => {
  expect(cornerRadius('full', 56)).toBe(28)
  const t = springTransition(spring('fastSpatial'), bezier('standard'))
  // documented approximation: ~240ms, slight overshoot in the first control point
  expect(t.transitionDuration).toBeGreaterThanOrEqual(200)
  expect(t.transitionDuration).toBeLessThanOrEqual(300)
  expect(t.transitionTimingFunction).toContain('cubic-bezier(0.3, 1.')
})

test('keyboard: tab focuses the first button and return activates it (macos)', async () => {
  // Keyboard focus traversal is a macOS/web behavior (testing-and-trace.md).
  const app = await open('../../../../../playground/tests/fixtures/button.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  expect(app.texts()).toContain('1')
})

test('platform branches: android (ripple feedback) and web (state layer) both render and press', async () => {
  const android = await open('../../../../../playground/tests/fixtures/button.tsx', { platform: 'android', clock: {} })
  await android.press('id:b-filled')
  expect(android.texts()).toContain('1')

  const web = await open('../../../../../playground/tests/fixtures/button.tsx', { platform: 'web', clock: {} })
  await web.press('id:b-filled')
  expect(web.texts()).toContain('1')
  await web.hover('id:b-filled') // hover state layer path must not throw
})

// ─── Button toggle rows (md.comp.button.*.toggle.*, catalog gap-closing)
// The frozen root fixture has no toggle buttons, so the INTERACTIVE
// toggle behavior (press flips selected and re-colors the label) is
// driven against the real catalog entry in playground/tests/actions-interactions-a.test.tsx
// ("buttons: the filled toggle flips state and follows the toggle color rows");
// the data and geometry are pinned here as pure token checks.

test('toggle data: the four container variants have a toggle; text does not', () => {
  for (const v of [
    'filled',
    'elevated',
    'tonal',
    'outlined',
  ] as const) {
    expect(BUTTON_VARIANTS[v].hasToggle).toBe(true)
  }
  // hub specs.md states: "There is no toggle text button".
  expect(BUTTON_VARIANTS.text.hasToggle).toBe(false)
})

test('toggle data: every variant has the spec\'s selected/unselected state sets', () => {
  // The COLOR rows are component tokens now (./tokens.ts), so their role
  // table is asserted where it lives: the resolved values are covered by
  // ./component-tokens.test.tsx against the same paths a theme overrides.
  // What is asserted here is the SHAPE the renderer relies on — read through
  // the resolver TREE (the contract-typed view the components use): each
  // toggle set carries the enabled row, the three interaction rows and its
  // own disabled row.
  const tokens: ComponentTokenTree<ButtonTokenContract> = componentTokenTree(
    BUTTON_TOKENS,
    BASE,
    'button',
  )
  for (const variant of [
    'filled',
    'tonal',
    'elevated',
    'outlined',
    'text',
  ] as const) {
    expect(typeof tokens[variant].toggle.on()).toBe('boolean')
    for (const set of [tokens[variant].selected, tokens[variant].unselected]) {
      for (const slot of [
        'container',
        'labelText',
        'icon',
        'outline',
      ] as const) {
        expect(typeof set[slot]).toBe('function')
      }
      for (const state of ['hovered', 'focused', 'pressed'] as const) {
        expect(typeof set[state].stateLayer.color).toBe('function')
        expect(typeof set[state].stateLayer.opacity).toBe('function')
      }
      expect(typeof set.disabled.container.opacity).toBe('function')
    }
  }
})

test('toggle shapes: selected inverts the resting configuration per size', () => {
  // hub md.comp.button.(size).selected.container.shape.round =
  // medium/medium/large/extra-large/extra-large; square = full everywhere.
  const rows: Array<[keyof typeof BUTTON_SIZES, string]> = [
    ['xs', 'medium'],
    ['sm', 'medium'],
    ['md', 'large'],
    ['lg', 'extraLarge'],
    ['xl', 'extraLarge'],
  ]
  for (const [size, shape] of rows) {
    expect(BUTTON_SIZES[size].selectedShapeRound).toBe(shape)
    expect(BUTTON_SIZES[size].selectedShapeSquare).toBe('full')
  }
  // Corner math: a selected round md toggle rests at 16 (not the 28 pill);
  // a selected square one inverts to the full pill (half the height).
  expect(cornerRadius(BUTTON_SIZES.md.selectedShapeRound, BUTTON_SIZES.md.height)).toBe(16)
  expect(cornerRadius(BUTTON_SIZES.xs.selectedShapeRound, BUTTON_SIZES.xs.height)).toBe(12)
  expect(cornerRadius(BUTTON_SIZES.xl.selectedShapeRound, BUTTON_SIZES.xl.height)).toBe(28)
  expect(cornerRadius(BUTTON_SIZES.md.selectedShapeSquare, BUTTON_SIZES.md.height)).toBe(28)
})

test('toggle role: engagement follows optional selected across undefined (dedicated fixture)', async () => {
  // The catalog demos start at `false` and never cross undefined; this
  // fixture drives the OPTIONAL boundary (undefined → false → true →
  // undefined) where a role frozen at mount desyncs from the reactive
  // checked state (button+checked, or a checkbox without checked).
  // fixture: ../playground/tests/fixtures/button-role.tsx (a dedicated fixture, not
  // a frozen legacy demo); the aria-checked pairing is verified in the
  // real web DOM by tools/probe-buttons-a11y.mts — headless cannot read
  // the state.
  const app = await open('../../../../../playground/tests/fixtures/button-role.tsx', { clock: {} })
  // Plain at mount (selected undefined): button semantics, no checkbox.
  expect(app.shows('role:button[Mode target]')).toBe(true)
  expect(app.shows('role:checkbox[Mode target]')).toBe(false)
  // undefined → false: engages the toggle — the role must swap with it.
  await app.press('id:set-false')
  await app.waitFor('text:unchecked')
  expect(app.shows('role:checkbox[Mode target]')).toBe(true)
  expect(app.shows('role:button[Mode target]')).toBe(false)
  // false → true: the role holds; the checked state flips (read in the
  // DOM by the probe, not headlessly).
  await app.press('id:set-true')
  await app.waitFor('text:checked')
  expect(app.shows('role:checkbox[Mode target]')).toBe(true)
  expect(app.shows('role:button[Mode target]')).toBe(false)
  // true → undefined: back to plain — the role must swap BACK (a
  // checkbox without checked would be the mirror desync).
  await app.press('id:set-undefined')
  await app.waitFor('text:plain')
  expect(app.shows('role:button[Mode target]')).toBe(true)
  expect(app.shows('role:checkbox[Mode target]')).toBe(false)
  // The never-toggle control keeps plain button semantics throughout.
  expect(app.shows('role:button[Plain]')).toBe(true)
  expect(app.shows('role:checkbox[Plain]')).toBe(false)
})

// ─── IconButton (token-stack rebuild) ─────────────────────────────
// Colors resolve through the component's own `iconButtonColors` (fixture
// probes) because the headless API reads TEXT spans only; behavior runs
// against the real IconButtons in playground/tests/fixtures/icon-button.tsx.

test('icon buttons: content colors follow md.comp.icon-button.* (unselected + selected)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  const cases: Array<[id: string, color: string]> = [
    ['probe-standard-content', LIGHT.onSurfaceVariant],
    ['probe-filled-content', LIGHT.onPrimary],
    ['probe-tonal-content', LIGHT.onSecondaryContainer],
    ['probe-outlined-content', LIGHT.onSurfaceVariant],
    ['probe-standard-sel-content', LIGHT.primary],
    ['probe-filled-sel-content', LIGHT.onPrimary],
    ['probe-tonal-sel-content', LIGHT.onSecondary],
    ['probe-outlined-sel-content', LIGHT.inverseOnSurface],
  ]
  for (const [id, color] of cases) {
    expect(app.spanStyle(`id:${id} >> text:${id}`).color).toBe(color)
  }
})

test('icon buttons: container colors per variant and toggle state (resolver values, color-encoded)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  // The probe spans ENCODE the resolved container color in their `color`
  // (this engine build does not surface span backgroundColors — see the
  // header): same mechanism as the content probes.
  const cases: Array<[id: string, color: string]> = [
    ['probe-filled-container', LIGHT.primary],
    ['probe-tonal-container', LIGHT.secondaryContainer],
    ['probe-filled-sel-container', LIGHT.primary],
    ['probe-tonal-sel-container', LIGHT.secondary],
    ['probe-outlined-sel-container', LIGHT.inverseSurface],
  ]
  for (const [id, color] of cases) {
    expect(app.spanStyle(`id:${id} >> text:${id}`).color).toBe(color)
  }
})

test('icon button resolver: transparent states carry no container or outline (pure data)', () => {
  // Only LITERAL leaves are read here: resolving a role reference or a derive()
  // needs a mounted app (no scope answers outside one), so the themed
  // rows are probed above/below.
  const tokens: ComponentTokenTree<IconButtonTokenContract> = componentTokenTree(
    ICON_BUTTON_TOKENS,
    BASE,
    'iconButton',
  )
  expect(tokens.standard.unselected.container.color()).toBeNull()
  expect(tokens.standard.unselected.outline.color()).toBeNull()
  // The outlined toggle is transparent until selected (the border is its only
  // chrome; the selected state fills inverse-surface instead).
  expect(tokens.outlined.unselected.container.color()).toBeNull()
  // The selected toggle drops the border (the fill replaces it) — a literal.
  expect(tokens.outlined.selected.outline.color()).toBeNull()
  // The disabled rows keep the outlined unselected container transparent, while
  // its selected state fills; the nontoggle default row is transparent too.
  expect(tokens.outlined.disabled.container.color()).toBeNull()
  expect(tokens.outlined.selected.disabled.container.color()).not.toBeNull()
  expect(iconButtonColors('standard', {}, tokens).container).toBeNull()
})

test('icon buttons: interaction rows carry the spec\'s per-state layer color (default + toggle)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  const cases: Array<[id: string, color: string]> = [
    // Nontoggle default rows: filled draws on its primary container, so its
    // state layer is on-primary (NOT the toggle-unselected row's
    // on-surface-variant).
    ['probe-filled-hover-layer', LIGHT.onPrimary],
    ['probe-filled-focus-layer', LIGHT.onPrimary],
    // The toggle rows override the layer color: selected filled = on-primary,
    // selected outlined = inverse-on-surface.
    ['probe-filled-sel-hover-layer', LIGHT.onPrimary],
    ['probe-outlined-sel-pressed-layer', LIGHT.inverseOnSurface],
  ]
  for (const [id, color] of cases) {
    expect(app.spanStyle(`id:${id} >> text:${id}`).color).toBe(color)
  }
})

test('icon buttons: a scoped override of a state row reaches the resolver the button consumes', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  // Base scope: filled+selected pressed layer = on-primary.
  expect(app.spanStyle('id:probe-base-pressed-layer >> text:probe-base-pressed-layer').color).toBe(
    LIGHT.onPrimary,
  )
  // The nested provider overrides `comp.iconButton.filled.pressed.stateLayer
  // .color`; a `useCompTokens` read inside that scope (the same read the
  // IconButton performs) resolves the override.
  expect(app.spanStyle('id:probe-ov-pressed-layer >> text:probe-ov-pressed-layer').color).toBe(
    '#00ff00ff',
  )
})

test('icon button resolver: state icon rows equal their set\'s rest icon (all variants)', () => {
  const tokens: ComponentTokenTree<IconButtonTokenContract> = componentTokenTree(
    ICON_BUTTON_TOKENS,
    BASE,
    'iconButton',
  )
  const variants = [
    'standard',
    'filled',
    'tonal',
    'outlined',
    'tinted',
  ] as const
  for (const variant of variants) {
    const v = tokens[variant]
    for (const state of ['hovered', 'focused', 'pressed'] as const) {
      // The hub prints per-state icon colors; every one equals that set's
      // rest icon, which is the value the Canvas icon is drawn with.
      expect(v[state].icon.color()).toBe(v.icon.color())
      expect(v.unselected[state].icon.color()).toBe(v.unselected.icon.color())
      expect(v.selected[state].icon.color()).toBe(v.selected.icon.color())
    }
  }
})

test('icon button toggle: press flips selected, re-colors and reports', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  expect(app.texts()).toContain('Selected: no')
  expect(app.spanStyle('id:probe-toggle-content >> text:probe-toggle-content').color).toBe(LIGHT.onSurfaceVariant)
  await app.press('id:ib-toggle')
  await app.waitFor('text:Selected: yes')
  // The resolver re-resolved through the same `selected` the button shows.
  expect(app.spanStyle('id:probe-toggle-content >> text:probe-toggle-content').color).toBe(LIGHT.onPrimary)
  await app.press('id:ib-toggle')
  await app.waitFor('text:Selected: no')
  expect(app.spanStyle('id:probe-toggle-content >> text:probe-toggle-content').color).toBe(LIGHT.onSurfaceVariant)
  // `accessibilityState.checked` mirrors `selected` (unassertable headlessly —
  // the API exposes no state reader; verified by inspection of button.tsx).
})

test('icon button disabled: presses are rejected and the disabled tokens show', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  await expect(() => app.press('id:ib-disabled')).rejects.toThrow()
  await expect(() => app.press('id:ib-disabled-selected')).rejects.toThrow()
  expect(app.texts()).toContain('Taps: 0')
  // on-surface at the disabled alphas: container 0.10 → …1a, content 0.38 → …61
  // (container probes color-encode the resolved container — see the header).
  expect(app.spanStyle('id:probe-filled-disabled-content >> text:probe-filled-disabled-content').color).toBe('#1d1b2061')
  expect(app.spanStyle('id:probe-filled-disabled-container >> text:probe-filled-disabled-container').color).toBe('#1d1b201a')
  // The outlined toggle fills on-surface@0.10 when disabled selected.
  expect(app.spanStyle('id:probe-outlined-sel-disabled-container >> text:probe-outlined-sel-disabled-container').color).toBe('#1d1b201a')
})

test('icon button icon contract: named icons render and the button stays pressable', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  await app.press('id:ib-filled')
  await app.press('id:ib-outlined-selected')
  expect(app.texts()).toContain('Taps: 2')
})

test('icon button accessibility: the accessibility label is surfaced and pressable', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  expect(app.shows('label:Add to favorites')).toBe(true)
  await app.press('label:Add to favorites')
  await app.waitFor('text:Selected: yes')
})

test('icon buttons: scoped colors are reactive to the system appearance', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  expect(app.spanStyle('id:probe-filled-sel-content >> text:probe-filled-sel-content').color).toBe(LIGHT.onPrimary)
  await app.setColorScheme('dark')
  await app.waitUntil(
    () => app.spanStyle('id:probe-filled-sel-content >> text:probe-filled-sel-content').color === DARK.onPrimary,
  )
  await app.waitUntil(
    () => app.spanStyle('id:probe-filled-content >> text:probe-filled-content').color === DARK.onPrimary,
  )
  await app.setColorScheme('light')
  await app.waitUntil(
    () => app.spanStyle('id:probe-filled-sel-content >> text:probe-filled-sel-content').color === LIGHT.onPrimary,
  )
})

test('icon buttons: android (ripple) and web platforms render and press', async () => {
  const android = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { platform: 'android', clock: {} })
  await android.press('id:ib-filled')
  expect(android.texts()).toContain('Taps: 1')

  const web = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { platform: 'web', clock: {} })
  await web.press('id:ib-toggle')
  await web.waitFor('text:Selected: yes')
  await web.hover('id:ib-filled') // hover state layer path must not throw
})

// ─── IconButton expressive extension (size/width props + tinted variant)
// Same evidence boundary as the cases above: colors read through the
// fixture probes (resolver values, color-encoded), geometry reads as pure
// token math (the headless API reads TEXT spans, not View frames).

test('icon buttons tinted: content colors follow the component-owned role set', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  // primaryContainer / onPrimaryContainer at rest; selected
  // promotes to primary/on-primary (the sets' container-promotion
  // pattern; see the JSON's variant.tinted.sourceNote).
  const cases: Array<[id: string, color: string]> = [
    ['probe-tinted-content', '#4f378bff'],
    ['probe-tinted-sel-content', LIGHT.onPrimary],
  ]
  for (const [id, color] of cases) {
    expect(app.spanStyle(`id:${id} >> text:${id}`).color).toBe(color)
  }
})

test('icon buttons tinted: container colors (resolver values, color-encoded)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  const cases: Array<[id: string, color: string]> = [
    ['probe-tinted-container', '#eaddffff'],
    ['probe-tinted-sel-container', LIGHT.primary],
  ]
  for (const [id, color] of cases) {
    expect(app.spanStyle(`id:${id} >> text:${id}`).color).toBe(color)
  }
})

test('icon buttons tinted: disabled tokens match the shared contained rows', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  await expect(() => app.press('id:ib-tinted-disabled')).rejects.toThrow()
  // on-surface at the disabled alphas: container 0.10 → …1a, content 0.38 → …61
  expect(app.spanStyle('id:probe-tinted-disabled-container >> text:probe-tinted-disabled-container').color).toBe('#1d1b201a')
})

test('icon button size tokens: spec addressees and the size rows', () => {
  const tokens: ComponentTokenTree<IconButtonTokenContract> = componentTokenTree(
    ICON_BUTTON_TOKENS,
    BASE,
    'iconButton',
  )
  // `comp.iconButton.<size>.*` is the hub's md.comp.icon-button.<size>.*.
  expect(tokenPath(tokens.medium.container.height)).toBe('comp.iconButton.medium.container.height')
  expect(tokenPath(tokens.medium.pressed.container.cornerSize.motion.spring.stiffness)).toBe(
    'comp.iconButton.medium.pressed.container.cornerSize.motion.spring.stiffness',
  )
  expect(tokenPath(tokens.large.outlined.outline.width)).toBe(
    'comp.iconButton.large.outlined.outline.width',
  )
  expect(tokens.small.container.height()).toBe(40)
  expect(tokens.small.icon.size()).toBe(24)
  expect(tokens.xlarge.container.height()).toBe(136)
  // `full` = half the row's height; named corners resolve through
  // md.sys.shape.corner.* (medium 12, large 16, extraLarge 28).
  expect(tokens.small.container.shape.round()).toBe(20)
  expect(tokens.medium.container.shape.square()).toBe(16)
  expect(tokens.large.container.shape.square()).toBe(28)
  expect(tokens.medium.selected.container.shape.round()).toBe(16)
  expect(tokens.medium.pressed.container.shape()).toBe(12)
  // The pressed spring is the spec's fast.spatial pair (live sys references).
  expect(tokens.medium.pressed.container.cornerSize.motion.spring()).toEqual(
    spring('fastSpatial'),
  )
  // Width configurations and stroke widths are per-size tokens.
  expect(tokens.medium.narrow.leadingSpace()).toBe(12)
  expect(tokens.medium.default.leadingSpace()).toBe(16)
  expect(tokens.medium.wide.trailingSpace()).toBe(24)
  expect(tokens.xlarge.outlined.outline.width()).toBe(3)
})

test('icon button sizes: the five hub size sets ride the Button scale names', () => {
  const t = componentTokenTree(ICON_BUTTON_TOKENS, BASE, 'iconButton')
  // md.comp.icon-button.(xsmall|small|medium|large|xlarge).container.height
  // = 32/40/56/96/136; icon.size = 20/24/24/32/40.
  expect(t.xsmall.container.height()).toBe(32)
  expect(t.small.container.height()).toBe(40)
  expect(t.medium.container.height()).toBe(56)
  expect(t.large.container.height()).toBe(96)
  expect(t.xlarge.container.height()).toBe(136)
  expect(t.xsmall.icon.size()).toBe(20)
  expect(t.small.icon.size()).toBe(24)
  expect(t.medium.icon.size()).toBe(24)
  expect(t.large.icon.size()).toBe(32)
  expect(t.xlarge.icon.size()).toBe(40)
})

test('icon button widths: container width = icon + the width config\'s per-side spaces', () => {
  const t = componentTokenTree(ICON_BUTTON_TOKENS, BASE, 'iconButton')
  // Hub Measurements: five sizes × three widths; small default = 24+8+8
  // = 40dp.
  expect(t.xsmall.icon.size() + t.xsmall.narrow.leadingSpace() + t.xsmall.narrow.trailingSpace()).toBe(28)
  expect(t.xsmall.icon.size() + t.xsmall.default.leadingSpace() + t.xsmall.default.trailingSpace()).toBe(32)
  expect(t.xsmall.icon.size() + t.xsmall.wide.leadingSpace() + t.xsmall.wide.trailingSpace()).toBe(40)
  expect(t.small.icon.size() + t.small.narrow.leadingSpace() + t.small.narrow.trailingSpace()).toBe(32)
  expect(t.small.icon.size() + t.small.default.leadingSpace() + t.small.default.trailingSpace()).toBe(40)
  expect(t.small.icon.size() + t.small.wide.leadingSpace() + t.small.wide.trailingSpace()).toBe(52)
  expect(t.medium.icon.size() + t.medium.narrow.leadingSpace() + t.medium.narrow.trailingSpace()).toBe(48)
  expect(t.medium.icon.size() + t.medium.default.leadingSpace() + t.medium.default.trailingSpace()).toBe(56)
  expect(t.medium.icon.size() + t.medium.wide.leadingSpace() + t.medium.wide.trailingSpace()).toBe(72)
  expect(t.large.icon.size() + t.large.narrow.leadingSpace() + t.large.narrow.trailingSpace()).toBe(64)
  expect(t.large.icon.size() + t.large.default.leadingSpace() + t.large.default.trailingSpace()).toBe(96)
  expect(t.large.icon.size() + t.large.wide.leadingSpace() + t.large.wide.trailingSpace()).toBe(128)
  expect(t.xlarge.icon.size() + t.xlarge.narrow.leadingSpace() + t.xlarge.narrow.trailingSpace()).toBe(104)
  expect(t.xlarge.icon.size() + t.xlarge.default.leadingSpace() + t.xlarge.default.trailingSpace()).toBe(136)
  expect(t.xlarge.icon.size() + t.xlarge.wide.leadingSpace() + t.xlarge.wide.trailingSpace()).toBe(184)
})

test('icon button widths: sub-48dp narrow targets are lifted by hit-slop on BOTH axes', () => {
  // hub specs.md Target sizes: "Extra small and small icon buttons must
  // have a target size of 48x48dp or larger" — the narrow widths of the
  // two small sizes (28×32, 32×40) are under 48 wide, so the slop grows
  // past the height-only lift (4 for the 40dp default).
  expect(hitSlopForTarget(28, 32)).toBe(10)
  expect(hitSlopForTarget(32, 40)).toBe(8)
  expect(hitSlopForTarget(40, 40)).toBe(4)
  // The medium narrow form (48×56) already clears 48 on both axes.
  expect(hitSlopForTarget(48, 56)).toBe(undefined)
})

test('icon button sizes and widths: non-default configurations render and stay pressable', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  await app.press('id:ib-size-xs')
  await app.press('id:ib-size-lg')
  await app.press('id:ib-width-narrow')
  await app.press('id:ib-width-wide')
  expect(app.texts()).toContain('Taps: 4')
})

test('icon button size/width: ONE instance re-resolves its frame when the props flip after mount', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button.tsx', { clock: {} })
  // The fixture's hugging wrapper reads the button's REAL rendered frame
  // (onLayout → caption text): the only headless observable of a View's
  // geometry. xs/narrow → 28x32, lg/wide → 128x96, sm/default → 40x40;
  // a body-capture regression (size/width read once at mount) would
  // freeze the frame at 28x32 and fail the later waits.
  await app.waitFor('text:28x32')
  await app.press('id:ib-dynamic')
  await app.waitFor('text:128x96')
  await app.press('id:ib-dynamic')
  await app.waitFor('text:40x40')
})

/**
 * A fixed theme source with the requested layers laid over the baseline ones —
 * enough for a component token whose defaults reference `md.sys.*` / `md.ref.*`
 * and whose own leaves a `comp` patch overrides.
 */
function themeSource(patch: {
  ref?: Parameters<typeof extendRef>[1]
  sys?: Parameters<typeof extendSys>[1]
  comp?: ComponentOverrideTree
}): ThemeSource {
  return createThemeSource({
    reference: extendRef(materialRef, patch.ref ?? {}),
    system: extendSys(lightSys, patch.sys ?? {}),
    components: patch.comp ?? null,
  })
}

test('size tokens: md.comp.button.<size>.* are spec-addressed and nsh-native', () => {
  const tree = componentTokenTree(BUTTON_TOKENS, BASE, 'button')
  // The override addresses follow the hub's size rows (xsmall…xlarge), while
  // the public `size` prop keeps its xs…xl spelling.
  expect(BUTTON_SIZE_TOKENS.md).toBe('medium')
  expect(tokenPath(tree.medium.container.height)).toBe('comp.button.medium.container.height')
  expect(tokenPath(tree.large.labelText)).toBe('comp.button.large.labelText')
  // LENGTH rows are pt numbers and match the size table (one value source).
  expect(tree.medium.container.height()).toBe(BUTTON_SIZES.md.height)
  expect(tree.medium.leadingSpace()).toBe(BUTTON_SIZES.md.leadingSpace)
  expect(tree.medium.trailingSpace()).toBe(BUTTON_SIZES.md.trailingSpace)
  expect(tree.medium.iconLabelSpace()).toBe(BUTTON_SIZES.md.iconLabelSpace)
  expect(tree.medium.icon.size()).toBe(BUTTON_SIZES.md.iconSize)
  expect(tree.medium.outlined.outline.width()).toBe(BUTTON_SIZES.md.outlineWidth)
  expect(tree.xlarge.container.height()).toBe(BUTTON_SIZES.xl.height)
  // SHAPE rows are resolved borderRadius numbers (nsh's channel), not names.
  expect(tree.medium.container.shape.round()).toBe(BUTTON_SIZES.md.height / 2)
  expect(tree.medium.container.shape.square()).toBe(16) // sys.shape.corner.large
  expect(tree.medium.selected.container.shape.round()).toBe(16)
  expect(tree.medium.selected.container.shape.square()).toBe(BUTTON_SIZES.md.height / 2)
  expect(tree.medium.pressed.container.shape()).toBe(12) // sys.shape.corner.medium
  // TYPOGRAPHY is the whole nsh TextStyle of the size's type role.
  expect(tree.medium.labelText().fontSize).toBe(16)
  expect(tree.medium.labelText().lineHeight).toBe(24)
  expect(tree.medium.labelText().fontWeight).toBe(500)
  // The pressed-corner spring keeps the token's damping FRACTION; the
  // channel conversion stays in springTransition/springConfig.
  expect(tree.medium.pressed.container.cornerSize.motion.spring()).toEqual({
    stiffness: 800,
    damping: 0.6,
  })
})

test('size tokens: sys overrides reach the button through the references', () => {
  const tree = componentTokenTree(
    BUTTON_TOKENS,
    themeSource({
      sys: {
        shape: {
          corner: { large: 30 },
        },
        motion: {
          spring: {
            fast: {
              spatial: { stiffness: 900 },
            },
          },
        },
        typescale: {
          titleMedium: { size: 18 },
        },
      },
    }),
    'button',
  )
  expect(tree.medium.container.shape.square()).toBe(30)
  expect(tree.medium.container.shape.round()).toBe(BUTTON_SIZES.md.height / 2)
  expect(tree.medium.selected.container.shape.round()).toBe(30)
  expect(tree.medium.pressed.container.cornerSize.motion.spring()).toEqual({
    stiffness: 900,
    damping: 0.6,
  })
  expect(tree.medium.labelText().fontSize).toBe(18)
  expect(tree.medium.labelText().fontWeight).toBe(500)
})

test('theme override: the per-state content rows repaint the REAL Button label on hover/focus, and the pressed row resolves', async () => {
  const app = await open('../../../../../playground/tests/fixtures/button-state-override.tsx', { clock: {}, platform: 'macos' })
  const label = () => app.spanStyle('id:b-state >> text:State').color
  // The resting label is not the overridden hover color.
  expect(label()).not.toBe('#ff0000ff')
  // Hover takes filled.hovered.labelText.color on the real Text.
  await app.hover('id:b-state')
  // The hover binding settles on the next frame; `waitUntil` only re-checks on
  // a change event, and the headless pointer dispatch is already resolved.
  await app.wait(100)
  expect(label()).toBe('#ff0000ff')
  // Move the pointer away, then Tab into the only control: the focused row
  // paints the same real Text.
  await app.hover('id:b-state-pressed')
  await app.keyboard.press('tab')
  await app.wait(100)
  expect(label()).toBe('#00ff00ff')
  // The pressed content row has no stable headless span moment (down+up is
  // atomic); the same resolver the renderer uses reports its value.
  expect(app.texts()).toContain('#0000ffff')
})

test('theme override: the icon-button per-state icon rows reach the resolver the renderer consumes', async () => {
  const app = await open('../../../../../playground/tests/fixtures/icon-button-state-override.tsx', { clock: {}, platform: 'macos' })
  const probe = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color
  // The resting row keeps the spec icon color; only the interaction rows are
  // overridden.
  expect(probe('ib-state-rest')).toBe(LIGHT.onPrimary)
  expect(probe('ib-state-hovered')).toBe('#ff0000ff')
  expect(probe('ib-state-focused')).toBe('#00ff00ff')
  expect(probe('ib-state-pressed')).toBe('#0000ffff')
  // The real IconButton's Canvas icon is unreadable by spanStyle, so drive the
  // actual hover/focus signals to prove they resolve without sticking or
  // throwing (the component passes the live interaction to this resolver).
  await app.hover('id:ib-state')
  await app.wait(100)
  await app.hover('id:ib-state-pressed')
  await app.keyboard.press('tab')
  await app.wait(100)
  expect(probe('ib-state-focused')).toBe('#00ff00ff')
})

/* ─── the host-action projection (host families' action.* rows) ─── */

/* The dialog / full-screen header / side-sheet sets publish their own action
 * rows while hosting the text Button. `textActionThemeOverrides` turns those
 * resolved rows into the provider's `components` tree (`comp.button.*`); the
 * host suites prove the behavior on the REAL label spans, this pins the OBJECT
 * (including the rows a headless run cannot freeze mid-press). */
test('textActionThemeOverrides: the host rows land on the Button\'s text variant (all four state rows + the size row)', () => {
  const type = {
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
  }
  const rows = {
    label: { color: '#010203', type },
    hover: {
      labelText: { color: '#111111' },
      stateLayer: { color: '#aaaaaa', opacity: 0.5 },
    },
    focus: {
      labelText: { color: '#222222' },
      stateLayer: { color: '#bbbbbb', opacity: 0.6 },
    },
    pressed: {
      labelText: { color: '#333333' },
      stateLayer: { color: '#cccccc', opacity: 0.7 },
    },
  }
  expect(textActionThemeOverrides(rows, { size: 'sm' })).toEqual({
    button: {
      text: {
        // The REST label row (only the families that publish one pass it).
        labelText: { color: '#010203' },
        hovered: {
          labelText: { color: '#111111' },
          stateLayer: { color: '#aaaaaa', opacity: 0.5 },
        },
        focused: {
          labelText: { color: '#222222' },
          stateLayer: { color: '#bbbbbb', opacity: 0.6 },
        },
        pressed: {
          labelText: { color: '#333333' },
          stateLayer: { color: '#cccccc', opacity: 0.7 },
        },
      },
      // The Button paints its label from its SIZE row, so the host's
      // typography aggregate is projected there — "sm" → the spec's "small".
      small: { labelText: type },
    },
  })
  // A set with no rest row (the side sheet's docked set): the Button's own
  // text-variant color/typography stay, and no size row is assigned.
  const noRest = textActionThemeOverrides({
    hover: rows.hover,
    focus: rows.focus,
    pressed: rows.pressed,
  })
  expect(Object.keys(noRest.button as object)).toEqual(['text'])
  expect(Object.keys((noRest.button as { text: object }).text)).not.toContain('labelText')
  // The size prop decides WHICH spec row the typography lands on.
  const medium = textActionThemeOverrides(rows, { size: 'md' })
  expect(Object.keys(medium.button as object)).toContain('medium')
  expect(Object.keys(medium.button as object)).not.toContain('small')
})
