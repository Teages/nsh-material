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
 * `tools/screenshots/`.
 *
 * What is left is what a declaration cannot answer: the toggle shape
 * ladder's corner math, the toggle icon rule and its caller asset, the
 * controlled toggle loop, label wrapping, the `hitSlop` target math,
 * `withAlpha`/`blend`, keyboard activation, the focus ring resolver, the
 * token-tree SHAPE and override addresses the component's resolver reads, and
 * the host families' action-row projection. The Button prop combinations
 * (press routing, the disabled/loading gates, the icon slots, the
 * optional-`selected` role boundary, the platform press branches) are
 * `./button-playground.test.tsx`'s; the IconButton ones (press routing, the
 * disabled gate, the icon slots, the accessible name, the platform press
 * branches) are `./icon-button-playground.test.tsx`'s.
 *
 * What the IconButton's playground cannot hold stays here on
 * tests/fixtures/icon-button.tsx: the controlled toggle loop, the
 * caller-supplied selected icon, the measured size/width frame and its
 * post-mount re-resolution; the tooltip cases open
 * tests/fixtures/icon-button-tooltip.tsx, the `expanded` cases (an IconButton
 * opening a Menu, or inside a public `ModalSurface`)
 * tests/fixtures/icon-button-menu.tsx and tests/fixtures/icon-button-modal.tsx.
 */

import type { ComponentOverrideTree, ThemeSource } from '../../../src'

import type { IconButtonTokenContract } from '../../../src/components/button/icon-button-tokens'
import type { ButtonTokenContract } from '../../../src/components/button/tokens'
import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, extendRef, extendSys, lightSys, materialRef } from '../../../src'
import { buttonFocusIndicator, iconButtonColors, textActionThemeOverrides, TOGGLE_SELECTED_STROKE_WIDTH, toggleIconState } from '../../../src/components/button'
import { iconButtonRestCorner } from '../../../src/components/button/data'
import { ICON_BUTTON_SIZE_TOKENS, ICON_BUTTON_TOKENS } from '../../../src/components/button/icon-button-tokens'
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

test('toggle interaction: a press flips the controlled state and the next press flips it back (dedicated fixture)', async () => {
  // `selected` is controlled: the button reports the press and the caller
  // flips the state. That loop is the caller's, so the playgrounds leave it
  // out; that the press reaches the caller and the flip reaches the button is
  // the component's. The colors each state takes are the toggle rows' (above).
  const app = await open('../../fixtures/button-role.tsx', { clock: {} })
  expect(app.texts()).toContain('state: off')
  await app.press('id:target')
  await app.waitFor('text:state: on')
  expect(app.shows('role:button[Mode target]')).toBe(true)
  await app.press('id:target')
  await app.waitFor('text:state: off')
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

test('icon button tooltip: a11y description is wired only when the tooltip adds text', async () => {
  const app = await open('../../fixtures/icon-button-tooltip.tsx', { clock: {}, platform: 'web' })
  expect(app.accessibility('id:ib-tip')?.description).toBeUndefined()
  // "Archive" + tooltip "Archive item": supplementary, so the pill describes the button.
  await app.hover('id:ib-tip')
  await app.waitFor('text:Archive item')
  await app.waitUntil(() => app.accessibility('id:ib-tip')?.description === 'Archive item')
  // Tooltip-only fallback names the button "Delete item" and shows "Delete item": identical text
  // is not wired again; the pill still shows and announces.
  await app.hover('id:ib-tip-fallback')
  await app.waitFor('text:Delete item')
  expect(app.accessibility('id:ib-tip-fallback')?.description).toBeUndefined()
  // `tooltip={false}`: no pill and no description; the explicit label still names the button.
  expect(app.accessibility('id:ib-silent')?.description).toBeUndefined()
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

test('icon button tooltip: a focus that stays auto-hides after the 1500ms transient, and the next Tab onto the button reveals again', async () => {
  // The button's reveal rides `Tooltip`'s `reveal` channel, which has no transient of its own:
  // the pill is timed here as the wrapper's own keyboard reveal is (androidx: the focus reveal
  // keeps the 1.5s). The shown assert sits well short of the deadline and the hide push well past
  // it: the pill's spatial spring keeps the engine pumping frames through the polling steps, and
  // their quiet windows leak a little app time — do not assert near the 1500 boundary.
  const app = await open('../../fixtures/icon-button-tooltip.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  await app.waitFor('text:Archive item')
  await app.clock!.runFor(600)
  expect(app.shows('text:Archive item')).toBe(true)
  await app.clock!.runFor(1500)
  await app.waitFor('text:Archive item', { state: 'gone', timeout: 3000 })
  // The focus never left the button: a reveal needs a fresh focus edge, not a re-render.
  expect(app.shows('text:Archive item')).toBe(false)
  // Tab off and back: the blur released the reveal, and the next focus edge reveals again.
  await app.keyboard.press('tab')
  await app.keyboard.press('shift+tab')
  await app.waitFor('text:Archive item')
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

test('icon button tooltip: `false` turns it off on every channel and the explicit label still names the button', async () => {
  const app = await open('../../fixtures/icon-button-tooltip.tsx', { clock: {}, platform: 'macos' })
  expect(app.count('role:button[Lock]')).toBe(1)
  // Positive controls, then the opt-out on the same channel. The pointer: the first button's
  // pill comes up under the pointer, the third's never does.
  await app.hover('id:ib-tip')
  await app.waitFor('text:Archive item')
  await app.hover('id:ib-silent')
  await app.clock!.runFor(300)
  expect(app.shows('id:ib-silent-tooltip-tooltip')).toBe(false)
  // The keyboard: one Tab per row (the wrapper is no stop), so the third reaches the third
  // button, which reveals nothing.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.waitFor('text:Delete item')
  await app.keyboard.press('tab')
  await app.clock!.runFor(300)
  expect(app.shows('id:ib-silent-tooltip-tooltip')).toBe(false)
  // What is left is the control itself: it holds the focus Space activates.
  await app.keyboard.press('space')
  await app.waitFor('text:1')
})

/** The event log the `icon-button-menu` / `icon-button-modal` fixtures print (`log:` + events, `|`-joined). */
function menuLog(app: { texts: () => string[] }): string {
  return app.texts().find(text => text.startsWith('log:'))?.slice('log:'.length) ?? ''
}

/**
 * A `text:` selector that matches once the fixture's log ENDS with these events, in order.
 * The log joins with `|`, the regex's alternation: each separator is escaped here, in a
 * template literal, so the pattern means the literal log (a bare `|` in a string literal
 * would match any event and the wait would return at once).
 */
function logEndsWith(...events: string[]): string {
  const literal = (event: string) => event.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return `text:/${events.map(literal).join('\\|')}$/`
}

test('icon button expanded: Escape closes a keyboard-opened menu, the focus it returns reveals no tooltip, and the next Escape is the screen\'s', async () => {
  const app = await open('../../fixtures/icon-button-menu.tsx', { clock: {}, platform: 'macos' })
  // Tab reaches the trigger; its focus reveals the tooltip (the pill, not its always-mounted
  // wrapper).
  await app.keyboard.press('tab')
  await app.waitFor('text:Open the options menu')
  expect(menuLog(app)).toBe('menu-focus')
  // Enter opens the menu: with the surface open the trigger's tooltip is gone, and the menu's
  // first row takes the focus (the trigger blurs).
  await app.keyboard.press('enter')
  await app.waitFor('id:mx-menu')
  await app.waitFor('text:Open the options menu', { state: 'gone', timeout: 3000 })
  expect(menuLog(app)).toBe('menu-focus|menu-blur')
  // Escape closes the menu, and its exit hands the focus back to the trigger — a focus edge
  // like any other, logged as one.
  await app.keyboard.press('escape')
  await app.waitFor('id:mx-menu', { state: 'gone' })
  await app.waitFor(logEndsWith('menu-focus', 'menu-blur', 'menu-dismiss', 'menu-focus'))
  await app.clock!.runFor(300)
  expect(app.shows('text:Open the options menu')).toBe(false)
  // No tooltip is up, so none holds the newest Escape binding: the next Escape is the
  // screen's own (a tooltip shown by the returned focus would only dismiss itself here).
  await app.keyboard.press('escape')
  expect(menuLog(app)).toBe('menu-focus|menu-blur|menu-dismiss|menu-focus|escape')
  // The trigger still holds the focus the menu returned: Tab leaves it and Shift+Tab comes
  // back, and that later focus edge reveals the tooltip as always.
  await app.keyboard.press('tab')
  await app.keyboard.press('shift+tab')
  await app.waitFor('text:Open the options menu')
  expect(menuLog(app)).toBe('menu-focus|menu-blur|menu-dismiss|menu-focus|escape|menu-blur|menu-focus')
})

test('icon button expanded: an open surface hides the trigger\'s tooltip for good, on every focus edge, until it closes', async () => {
  const app = await open('../../fixtures/icon-button-menu.tsx', { clock: {}, platform: 'macos' })
  // Row B's trigger is the third stop: row A's trigger, the button after it, then this one.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.waitFor('text:Toggle the star')
  expect(menuLog(app)).toBe('menu-focus|menu-blur|expanded-focus')
  // Space flips `expanded` on the focused trigger itself: nothing else changes — the focus
  // never leaves — yet the tooltip leaves at once…
  await app.keyboard.press('space')
  await app.waitFor('text:Toggle the star', { state: 'gone', timeout: 3000 })
  // …and closing it the same way brings nothing back: a reveal needs a fresh focus edge.
  await app.keyboard.press('space')
  await app.clock!.runFor(300)
  expect(app.shows('text:Toggle the star')).toBe(false)
  expect(menuLog(app)).toBe('menu-focus|menu-blur|expanded-focus')
  // Re-opened: even a FRESH focus edge while the surface is open reveals nothing. Each key
  // step is synced on the log (the focus move lands a frame later), not on the step's return.
  await app.keyboard.press('space')
  await app.keyboard.press('tab')
  await app.waitFor(logEndsWith('expanded-blur'))
  await app.keyboard.press('shift+tab')
  await app.waitFor(logEndsWith('expanded-blur', 'expanded-focus'))
  await app.clock!.runFor(300)
  expect(app.shows('text:Toggle the star')).toBe(false)
  // Closed from the trigger itself, it is an ordinary control again: the next focus edge
  // reveals (the gate a closing surface arms is for the focus IT hands back, never this one).
  await app.keyboard.press('space')
  await app.clock!.runFor(100)
  expect(app.shows('text:Toggle the star')).toBe(false)
  await app.keyboard.press('tab')
  await app.keyboard.press('shift+tab')
  await app.waitFor('text:Toggle the star')
  expect(menuLog(app)).toBe('menu-focus|menu-blur|expanded-focus|expanded-blur|expanded-focus|expanded-blur|expanded-focus')
})

test('icon button in a ModalSurface: the tooltip a focused button shows leaves Escape to the surface', async () => {
  // The control's own Escape is the suite's ("Escape dismisses the focus reveal"); this is the
  // other side, through the public layer an app builds its own modals on.
  const app = await open('../../fixtures/icon-button-modal.tsx', { clock: {}, platform: 'web' })
  await app.press('id:ibm-open')
  await app.waitFor('id:ibm-surface')
  // The button is the modal's one Tab stop: Tab focuses it and its tooltip reveals (the pill,
  // not its always-mounted wrapper).
  await app.keyboard.press('tab')
  await app.waitFor('text:Change the panel')
  // One Escape, with the tooltip up because the button is focused: the surface hears the close
  // attempt (`cancel`) and closes — the tooltip took none of it.
  await app.keyboard.press('escape')
  await app.waitFor('id:ibm-surface', { state: 'gone' })
  // The surface heard the close attempt and closed — the tooltip took none of the Escape. (What
  // may follow in the log is the button's own blur as the surface takes it away.)
  expect(menuLog(app).startsWith('focus|attempt:cancel')).toBe(true)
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

test('icon button shapes: square reads the square rows per size, toggles invert, pressed stays shared', () => {
  const t = componentTokenTree(ICON_BUTTON_TOKENS, BASE, 'iconButton')
  // hub specs.md Button corner radius: round full; square 12/12/16/28/28;
  // pressed 8/8/12/16/16 (both resting shapes share the pressed row).
  const rows: Array<[
    keyof typeof ICON_BUTTON_SIZE_TOKENS,
    { restRound: number, restSquare: number, selectedRound: number, selectedSquare: number, pressed: number },
  ]> = [
    [
      'xs',
      {
        restRound: 16,
        restSquare: 12,
        selectedRound: 12,
        selectedSquare: 16,
        pressed: 8,
      },
    ],
    [
      'sm',
      {
        restRound: 20,
        restSquare: 12,
        selectedRound: 12,
        selectedSquare: 20,
        pressed: 8,
      },
    ],
    [
      'md',
      {
        restRound: 28,
        restSquare: 16,
        selectedRound: 16,
        selectedSquare: 28,
        pressed: 12,
      },
    ],
    [
      'lg',
      {
        restRound: 48,
        restSquare: 28,
        selectedRound: 28,
        selectedSquare: 48,
        pressed: 16,
      },
    ],
    [
      'xl',
      {
        restRound: 68,
        restSquare: 28,
        selectedRound: 28,
        selectedSquare: 68,
        pressed: 16,
      },
    ],
  ]
  for (const [size, expected] of rows) {
    const row = t[ICON_BUTTON_SIZE_TOKENS[size]]
    expect(iconButtonRestCorner(row, undefined, 'round')).toBe(expected.restRound)
    expect(iconButtonRestCorner(row, undefined, 'square')).toBe(expected.restSquare)
    expect(iconButtonRestCorner(row, false, 'round')).toBe(expected.restRound)
    expect(iconButtonRestCorner(row, false, 'square')).toBe(expected.restSquare)
    expect(iconButtonRestCorner(row, true, 'round')).toBe(expected.selectedRound)
    expect(iconButtonRestCorner(row, true, 'square')).toBe(expected.selectedSquare)
    expect(row.pressed.container.shape()).toBe(expected.pressed)
  }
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

test('icon button web target: the measured frame stays the visual size', async () => {
  const app = await open('../../fixtures/icon-button.tsx', { platform: 'web', clock: {} })
  // The press host IS the drawn box (a small one grows to 48 with `hitSlop`,
  // which adds no box), so the hugging wrapper reads it directly: xs/narrow
  // 28×32, then lg/wide 128×96, then sm 40×40.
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
