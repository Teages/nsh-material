/**
 * Button + IconButton — behavior, and the pure math the renderer consumes.
 *
 * `comp.button.*` / `comp.iconButton.*` are DECLARED in `./tokens.ts` and
 * `./icon-button-tokens.ts`; that declaration IS the specification. So no
 * label/icon/container/state-layer color, no typescale and no scheme flip is
 * re-checked here — resolution, appearance switching and app overrides are
 * the token core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `comp-tokens-direct.test.tsx`, `material-theme.test.tsx`), the row
 * ADDRESSES are walked once, globally, by
 * `tests/foundation/token-naming.test.tsx`, and painted pixels stay with
 * `screenshots/`.
 *
 * What is left is what a declaration cannot answer: per-variant press
 * routing, the enabled/disabled/loading gates, the optional-`selected` role
 * boundary, the toggle shape ladder's corner math, the icon contract, the
 * `hitSlop` target math, `withAlpha`/`blend`, keyboard activation, the
 * platform press-feedback branches (android ripple vs web layer), the focus
 * ring resolver, the token-tree SHAPE and override addresses the component's
 * resolver reads, and the host families' action-row projection.
 *
 * The icon-button cases open tests/fixtures/icon-button.tsx.
 */

import type { ComponentOverrideTree, ThemeSource } from '../../../src'

import type { IconButtonTokenContract } from '../../../src/components/button/icon-button-tokens'
import type { ButtonTokenContract } from '../../../src/components/button/tokens'
import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, extendRef, extendSys, lightSys, materialRef } from '../../../src'
import { buttonFocusIndicator, iconButtonColors, iconButtonTouchFrame, textActionThemeOverrides, TOGGLE_SELECTED_STROKE_WIDTH, toggleIconState } from '../../../src/components/button'
import { ICON_BUTTON_TOKENS } from '../../../src/components/button/icon-button-tokens'
import {
  BUTTON_SIZES,
  BUTTON_TOKENS,
  BUTTON_VARIANTS,
} from '../../../src/components/button/tokens'
import { blend, hitSlopForTarget, springTransition, withAlpha } from '../../../src/foundation/style'
import { bezier, cornerRadius, spring } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/**
 * blend() is cross-checked against the live-DOM values a now-retired CDP
 * style probe measured (git history): hover rgb(115,94,171), pressed
 * rgb(118,98,173) — keep these three in sync.
 */

test('variants: each variant\'s press lands on its OWN counter', async () => {
  const app = await open('../../fixtures/button.tsx', { clock: {} })
  const variants = [
    'filled',
    'tonal',
    'outlined',
    'text',
    'elevated',
  ] as const
  for (const [pressed, id] of variants.entries()) {
    await app.press(`id:b-${id}`)
    // One press per variant: n variants pressed → exactly n counters reading
    // "1". A shared counter, or a press landing on the wrong variant, fails.
    expect(app.texts().filter(t => t === '1').length).toBe(pressed + 1)
  }
})

test('disabled: presses are rejected', async () => {
  const app = await open('../../fixtures/button.tsx', { clock: {} })
  expect(app.enabled('id:b-disabled')).toBe(false)
  await expect(() => app.press('id:b-disabled')).rejects.toThrow()
})

test('loading: not pressable while loading, released after it ends', async () => {
  const app = await open('../../fixtures/button.tsx', { clock: {} })
  await expect(() => app.press('id:b-loading')).rejects.toThrow()
  await app.press('id:b-loading-off')
  await app.press('id:b-loading')
  expect(app.texts()).toContain('100')
})

test('toggle icon rule: selected assets win; a closed built-in fills, otherwise the house stroke', () => {
  // The pure API→paint rule (the component uses this same helper): selected
  // prefers selectedIcon; a closed built-in fills; any other built-in with
  // no selected asset gets the weight step. An unselected toggle stays outlined.
  expect(toggleIconState({ icon: 'favorite' }).filled).toBe(false)
  expect(toggleIconState({ icon: 'favorite' }).strokeWidth).toBeUndefined()
  expect(toggleIconState({ icon: 'favorite', preferFilled: true }).filled).toBe(true)
  const heart = toggleIconState({ icon: 'favorite', selected: true })
  expect(heart.icon).toBe('favorite')
  expect(heart.filled).toBe(true)
  expect(heart.strokeWidth).toBeUndefined()
  expect(toggleIconState({ icon: 'favorite', selected: false }).filled).toBe(false)
  const fallback = toggleIconState({ icon: 'add', selected: true })
  expect(fallback.icon).toBe('add')
  expect(fallback.filled).toBe(false)
  expect(fallback.strokeWidth).toBe(TOGGLE_SELECTED_STROKE_WIDTH)
  expect(TOGGLE_SELECTED_STROKE_WIDTH).toBe(2.5)
  const supplied = toggleIconState({
    icon: 'favorite',
    selectedIcon: 'star',
    selected: true,
  })
  expect(supplied.icon).toBe('star')
  expect(supplied.filled).toBe(false)
  expect(supplied.strokeWidth).toBeUndefined()
  // SVG/Iconify assets cannot be reweighted, so they keep their own stroke.
  const iconify = toggleIconState({
    icon: { body: '<path d="M0 0" />' },
    selected: true,
  })
  expect(iconify.strokeWidth).toBeUndefined()
  expect(iconify.filled).toBe(false)
})

test('button selectedIcon: the selected toggle paints the caller asset', async () => {
  const app = await open('../../fixtures/button.tsx', { clock: {} })
  expect(app.shows('id:b-selected-icon')).toBe(false)
  await app.press('id:b-toggle-icon')
  expect(app.shows('id:b-selected-icon')).toBe(true)
  await app.press('id:b-toggle-icon')
  expect(app.shows('id:b-selected-icon')).toBe(false)
})

test('icon contract: name slots render and stay pressable', async () => {
  const app = await open('../../fixtures/button.tsx', { clock: {} })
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
  const app = await open('../../fixtures/button.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  expect(app.texts()).toContain('1')
})

test('platform branches: android (ripple feedback) and web (state layer) both render and press', async () => {
  const android = await open('../../fixtures/button.tsx', { platform: 'android', clock: {} })
  await android.press('id:b-filled')
  expect(android.texts()).toContain('1')

  const web = await open('../../fixtures/button.tsx', { platform: 'web', clock: {} })
  await web.press('id:b-filled')
  expect(web.texts()).toContain('1')
  await web.hover('id:b-filled') // hover state layer path must not throw
})

test('label: a width-bounded button wraps its label and grows instead of clipping it', async () => {
  // fixture: the WrapProbe's parent is 150 wide, so its label does not fit on
  // one line. The hugging wrapper's caption reads the button's real frame: it
  // stays 150 wide and grows past the 40dp rest row.
  const app = await open('../../fixtures/button.tsx', { clock: {} })
  const frame = () => app.texts().find(t => /^150x\d+$/.test(t))
  await app.waitUntil(() => frame() !== undefined)
  const [width, height] = frame()!.split('x').map(Number)
  expect(width).toBe(150)
  expect(height).toBeGreaterThan(40)
  // The wrapped button is still one press target.
  await app.press('id:b-wrap')
  expect(app.texts()).toContain('1')
})

// ─── Button toggle rows (md.comp.button.*.toggle.*)
// The frozen root fixture (`./fixtures/button.tsx`) has no toggle buttons; the
// interactive behavior is "toggle interaction" below, on the dedicated
// fixture, and the data and geometry are pinned here as pure token checks.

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

test('toggle role: button semantics hold across optional selected (dedicated fixture)', async () => {
  // The `button.tsx` rows start at `false` and never cross undefined; this
  // fixture drives the OPTIONAL boundary (undefined → false → true →
  // undefined). nsh ≥0.4 exposes `accessibilityState.pressed` (ARIA's
  // aria-pressed), so the toggle is a plain `role="button"` at EVERY step —
  // the regression this pins is the 0.3-era `checkbox` role sneaking back.
  // fixture: ./fixtures/button-role.tsx (a dedicated fixture, not
  // a frozen legacy demo). The pressed pairing is `./a11y.ts`'s declaration
  // (`accessibilityState.pressed`, which nsh maps to aria-pressed), so it is
  // not re-played here.
  const app = await open('../../fixtures/button-role.tsx', { clock: {} })
  // Plain at mount (selected undefined): button semantics, no checkbox.
  expect(app.shows('role:button[Mode target]')).toBe(true)
  expect(app.shows('role:checkbox[Mode target]')).toBe(false)
  // undefined → false: engages the toggle — still a button.
  await app.press('id:set-false')
  await app.waitFor('text:unchecked')
  expect(app.shows('role:button[Mode target]')).toBe(true)
  expect(app.shows('role:checkbox[Mode target]')).toBe(false)
  // false → true: the role holds.
  await app.press('id:set-true')
  await app.waitFor('text:checked')
  expect(app.shows('role:button[Mode target]')).toBe(true)
  expect(app.shows('role:checkbox[Mode target]')).toBe(false)
  // true → undefined: back to plain — button semantics throughout.
  await app.press('id:set-undefined')
  await app.waitFor('text:plain')
  expect(app.shows('role:button[Mode target]')).toBe(true)
  expect(app.shows('role:checkbox[Mode target]')).toBe(false)
  // The never-toggle control keeps plain button semantics throughout.
  expect(app.shows('role:button[Plain]')).toBe(true)
  expect(app.shows('role:checkbox[Plain]')).toBe(false)
})

test('toggle interaction: a press flips the controlled state and the next press flips it back (dedicated fixture)', async () => {
  // `selected` is controlled: the button reports the press and the caller
  // flips the state. That loop is the caller's, so the playgrounds leave it
  // out; that the press reaches the caller and the flip reaches the button is
  // the component's. The colors each state takes are the toggle rows' (above).
  const app = await open('../../fixtures/button-role.tsx', { clock: {} })
  await app.press('id:target')
  await app.waitFor('text:checked')
  expect(app.shows('role:button[Mode target]')).toBe(true)
  await app.press('id:target')
  await app.waitFor('text:unchecked')
})

// ─── IconButton (token-stack rebuild) ─────────────────────────────
// The variant/content/state-layer colors are declared in
// `./icon-button-tokens.ts`; behavior runs against the real IconButtons in
// tests/fixtures/icon-button.tsx.

test('icon button resolver: transparent states carry no container or outline (pure data)', () => {
  // Only LITERAL leaves are read here: resolving a role reference or a derive()
  // needs a mounted app (no scope answers outside one).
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

test('icon button toggle: press flips selected and reports', async () => {
  const app = await open('../../fixtures/icon-button.tsx', { clock: {} })
  expect(app.texts()).toContain('Selected: no')
  await app.press('id:ib-toggle')
  await app.waitFor('text:Selected: yes')
  await app.press('id:ib-toggle')
  await app.waitFor('text:Selected: no')
  // `accessibilityState.pressed` mirrors `selected`: `./a11y.ts`'s declaration,
  // not re-played here.
})

test('icon button disabled: presses are rejected', async () => {
  const app = await open('../../fixtures/icon-button.tsx', { clock: {} })
  expect(app.enabled('id:ib-disabled')).toBe(false)
  await expect(() => app.press('id:ib-disabled')).rejects.toThrow()
  await expect(() => app.press('id:ib-disabled-selected')).rejects.toThrow()
  expect(app.texts()).toContain('Taps: 0')
})

test('icon button icon contract: named icons render and the button stays pressable', async () => {
  const app = await open('../../fixtures/icon-button.tsx', { clock: {} })
  await app.press('id:ib-filled')
  await app.press('id:ib-outlined-selected')
  expect(app.texts()).toContain('Taps: 2')
})

test('icon button selectedIcon: the selected toggle paints the caller asset', async () => {
  const app = await open('../../fixtures/icon-button.tsx', { clock: {} })
  expect(app.shows('id:ib-selected-icon')).toBe(false)
  await app.press('id:ib-toggle-icon')
  expect(app.shows('id:ib-selected-icon')).toBe(true)
  await app.press('id:ib-toggle-icon')
  expect(app.shows('id:ib-selected-icon')).toBe(false)
})

test('icon button tooltip: hover reveals it and the button remains one named element', async () => {
  const app = await open('../../fixtures/icon-button-tooltip.tsx', { clock: {}, platform: 'macos' })
  expect(app.count('role:button[Archive]')).toBe(1)
  expect(app.count('role:button[Archive item]')).toBe(0)
  // A tooltip-only button falls back to the tooltip as its name; an explicit
  // label still wins over the tooltip text.
  expect(app.count('role:button[Delete item]')).toBe(1)
  expect(app.texts()).not.toContain('Archive item')
  await app.hover('id:ib-tip')
  await app.waitFor('text:Archive item')
  expect(app.count('role:button[Archive]')).toBe(1)
  // The press still lands on the IconButton, not the neutral wrapper.
  await app.press('id:ib-tip')
  await app.waitFor('text:1')
})

test('icon button tooltip: keyboard focus reveals it, blur hides it', async () => {
  const app = await open('../../fixtures/icon-button-tooltip.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  await app.waitFor('text:Archive item')
  // Tab to the second button: the first loses focus and its reveal.
  await app.keyboard.press('tab')
  await app.waitFor('text:Delete item')
  await app.waitFor('text:Archive item', { state: 'gone', timeout: 3000 })
})

test('icon button tooltip: Escape dismisses the focus reveal without moving focus', async () => {
  const app = await open('../../fixtures/icon-button-tooltip.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  await app.waitFor('text:Archive item')
  await app.keyboard.press('escape')
  await app.waitFor('text:Archive item', { state: 'gone', timeout: 3000 })
  // The button still holds focus: Space activates it, not a hidden wrapper.
  await app.keyboard.press('space')
  await app.waitFor('text:1')
})

test('icon button tooltip: the neutral wrapper is not a second Tab stop', async () => {
  const app = await open('../../fixtures/icon-button-tooltip.tsx', { clock: {}, platform: 'macos' })
  // One Tab reaches the button; Space activates it (if the wrapper were a
  // stop, the neutral wrapper's own handler would swallow the press).
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:1')
  // The next Tab reaches the second button, not its wrapper.
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:2')
})

test('icon button accessibility: the accessibility label is surfaced and pressable', async () => {
  const app = await open('../../fixtures/icon-button.tsx', { clock: {} })
  expect(app.shows('label:Add to favorites')).toBe(true)
  await app.press('label:Add to favorites')
  await app.waitFor('text:Selected: yes')
})

test('icon buttons: android (ripple) and web platforms render and press', async () => {
  const android = await open('../../fixtures/icon-button.tsx', { platform: 'android', clock: {} })
  await android.press('id:ib-filled')
  expect(android.texts()).toContain('Taps: 1')

  const web = await open('../../fixtures/icon-button.tsx', { platform: 'web', clock: {} })
  await web.press('id:ib-toggle')
  await web.waitFor('text:Selected: yes')
  await web.hover('id:ib-filled') // hover state layer path must not throw
})

// ─── IconButton expressive extension (size/width props)
// Geometry reads as pure token math (the headless API reads TEXT spans, not
// View frames).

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

test('icon button touch frame: the border box is at least 48dp and the margin box stays visual', () => {
  // Web hit-tests the border box. Negative margins keep a parent's measurement
  // on the visual container (xs/narrow 28×32, default small 40×40).
  const xs = iconButtonTouchFrame(28, 32)
  expect(xs.width).toBe(48)
  expect(xs.height).toBe(48)
  expect(xs.width + xs.marginLeft + xs.marginRight).toBe(28)
  expect(xs.height + xs.marginTop + xs.marginBottom).toBe(32)
  const small = iconButtonTouchFrame(40, 40)
  expect(small.width).toBe(48)
  expect(small.width + small.marginLeft + small.marginRight).toBe(40)
  const medium = iconButtonTouchFrame(56, 56)
  expect(medium).toEqual({
    width: 56,
    height: 56,
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
  })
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
  const app = await open('../../fixtures/icon-button.tsx', { clock: {} })
  await app.press('id:ib-size-xs')
  await app.press('id:ib-size-lg')
  await app.press('id:ib-width-narrow')
  await app.press('id:ib-width-wide')
  expect(app.texts()).toContain('Taps: 4')
})

test('icon button web target: the measured frame stays the visual size', async () => {
  const app = await open('../../fixtures/icon-button.tsx', { platform: 'web', clock: {} })
  // The press host is 48dp with negative margins. The hugging wrapper reads
  // the margin box: xs/narrow 28×32, then lg/wide 128×96, then sm 40×40.
  await app.waitFor('text:28x32')
  await app.press('id:ib-dynamic')
  await app.waitFor('text:128x96')
  await app.press('id:ib-dynamic')
  await app.waitFor('text:40x40')
})

test('icon button size/width: ONE instance re-resolves its frame when the props flip after mount', async () => {
  const app = await open('../../fixtures/icon-button.tsx', { clock: {} })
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

test('focus indicator: every variant resolves the hub\'s 3dp ring 2dp outside; a nulled sys row draws none', () => {
  const hubRing = (indicator: Parameters<typeof buttonFocusIndicator>[0]) => ({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: indicator.color(),
    outlineStyle: 'solid',
  })
  const tree = componentTokenTree(BUTTON_TOKENS, BASE, 'button')
  for (const variant of [
    'filled',
    'tonal',
    'elevated',
    'outlined',
    'text',
  ] as const) {
    expect(buttonFocusIndicator(tree[variant].focus.indicator)).toEqual(
      hubRing(tree[variant].focus.indicator),
    )
  }
  const icons = componentTokenTree(ICON_BUTTON_TOKENS, BASE, 'iconButton')
  for (const variant of [
    'standard',
    'filled',
    'tonal',
    'outlined',
    'tinted',
  ] as const) {
    expect(buttonFocusIndicator(icons[variant].focus.indicator)).toEqual(
      hubRing(icons[variant].focus.indicator),
    )
  }
  // A theme's `null` sys row switches the ring off.
  const nulled = componentTokenTree(
    BUTTON_TOKENS,
    themeSource({
      sys: {
        state: {
          focusIndicator: { thickness: null },
        },
      },
    }),
    'button',
  )
  expect(buttonFocusIndicator(nulled.filled.focus.indicator)).toEqual({})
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
