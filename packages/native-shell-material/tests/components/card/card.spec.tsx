/**
 * Card — the press paths and the app-override surface contract.
 *
 * `comp.filledCard.*` / `comp.elevatedCard.*` / `comp.outlinedCard.*` (their
 * container/outline/state-layer colors, per-state elevation rows and the
 * shape/width leaves) are DECLARED in `src/components/card/tokens.ts`; that
 * declaration IS the specification, so nothing here re-resolves a row to a
 * palette value or re-checks a scheme flip — the token core owns resolution
 * (`tests/foundation/component-tokens.spec.tsx`, `comp-tokens-direct.spec.tsx`,
 * `material-theme.spec.tsx`), the row addresses are walked once, globally, by
 * `tests/foundation/token-naming.spec.tsx`, and painted pixels stay with
 * `tools/catalog-visual.mts`.
 *
 * What is left is what a declaration cannot answer: the enabled-reports-first
 * press rule (counters move before any gating test), the disabled/static
 * gating, the platform press-feedback branches (android native ripple vs the
 * ported web ink), the state→style builders' state→row MAPPING (fed stub rows
 * with distinct shadows, so a builder wired to the wrong state fails and a
 * level-0 row still clears the lift), and the COMPILE-TIME app-override /
 * defaults contract of the real token tables (`nsh check` reads those bodies;
 * the runtime tests only keep the functions referenced).
 *
 * The DIVIDER has its own suite (`../divider/divider.spec.tsx`).
 */

import type { AnimatedNode } from 'nsh'
import type { CardVariantTokenContract } from '../../../src/components/card/tokens'

import type { ComponentDefaults } from '../../../src/foundation/token/component-tokens'

import type { ComponentOverrides } from '../../../src/foundation/token/define-theme'
import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { cardActiveStyle, cardDisabledStyle, cardFocusIndicator, cardFocusStyle, cardHoverStyle } from '../../../src/components/card/styles'

/**
 * Type-only: the REAL Card token table's app override surface, derived from
 * the EXPLICIT contract (CARD_TOKENS is annotated `ComponentDefaults<
 * CardTokenContract>`, so nothing here comes from `typeof` narrow defaults).
 * The enlarged/disabled border and disabled-container leaves accept a native
 * node; the enabled `container`/`stateLayer` feed `blend`/`withAlpha` and stay
 * static. `nsh check` reads this body; the test below only keeps it
 * referenced.
 */
function cardOverrideTypeOnly() {
  type CardOverrides = ComponentOverrides<{
    filledCard: CardVariantTokenContract
    elevatedCard: CardVariantTokenContract
    outlinedCard: CardVariantTokenContract
  }>
  const node = null as unknown as AnimatedNode
  const ok: CardOverrides = {
    outlinedCard: {
      // The border is the card's animated leaf.
      outline: { color: node },
      focus: {
        outline: { color: node },
      },
      disabled: {
        outline: { color: node },
      },
    },
    // A disabled container is a color + opacity pair composed with withAlpha,
    // so its COLOR stays static.
    filledCard: {
      disabled: {
        container: { color: '#00ff00' },
      },
    },
  }
  const bad: CardOverrides = {
    outlinedCard: {
      // @ts-expect-error the container feeds blend(): static
      container: { color: node },
    },
    elevatedCard: {
      hover: {
        // @ts-expect-error the hover state layer feeds blend(): static
        stateLayer: { color: node },
      },
    },
  }
  // A namespace the app did not register is rejected at the component key.
  const badKey: CardOverrides = {
    // @ts-expect-error `slider` is not registered under this app's theme
    slider: {},
  }
  return { ok, bad, badKey }
}

/**
 * Type-only: the DEFAULTS are checked against the contract too — a missing
 * field or a wrong leaf type is a compile error, not a silently inferred
 * shape.
 */
function cardDefaultsTypeOnly() {
  const node = null as unknown as AnimatedNode
  const check = (defaults: ComponentDefaults<CardVariantTokenContract>) => defaults
  const elevation = { dp: 0, boxShadow: null }
  const state = {
    stateLayer: { color: '#000000', opacity: 0.08 },
    container: { elevation },
    outline: { color: null },
  }
  const focus = {
    ...state,
    indicator: {
      color: '#625B71',
      thickness: null,
      outline: { offset: null },
    },
  }
  const ok = check({
    container: { color: '#ffffff', elevation, shape: 12 },
    outline: { color: null, width: 0 },
    hover: state,
    focus,
    pressed: state,
    disabled: {
      container: { color: null, elevation, opacity: 0.38 },
      outline: { color: null, opacity: 0 },
    },
  })
  const badType = check({
    // @ts-expect-error a static container color cannot be an AnimatedNode
    container: { color: node, elevation, shape: 12 },
    outline: { color: null, width: 0 },
    hover: state,
    focus,
    pressed: state,
    disabled: {
      container: { color: null, elevation, opacity: 0.38 },
      outline: { color: null, opacity: 0 },
    },
  })
  // @ts-expect-error `hover` is required
  const missing = check({
    container: { color: '#ffffff', elevation, shape: 12 },
    outline: { color: null, width: 0 },
    focus,
    pressed: state,
    disabled: {
      container: { color: null, elevation, opacity: 0.38 },
      outline: { color: null, opacity: 0 },
    },
  })
  return { ok, badType, missing }
}

test('pressable cards report presses (enabled-reports-first): every variant\'s counter moves', async () => {
  const app = await open('./tests/fixtures/card.tsx', { clock: {} })
  // Fresh app: every counter at zero — the control actually reports.
  expect(app.texts()).toContain('elevated presses: 0')
  await app.press('id:card-elevated')
  await app.waitFor('text:elevated presses: 1')
  await app.press('id:card-filled')
  await app.waitFor('text:filled presses: 1')
  await app.press('id:card-outlined')
  await app.waitFor('text:outlined presses: 1')
  // Repeated presses keep counting (no gating on the enabled path).
  await app.press('id:card-elevated')
  await app.waitFor('text:elevated presses: 2')
})

test('disabled + static cards take no presses (their counters/content stay put)', async () => {
  const app = await open('./tests/fixtures/card.tsx', { clock: {} })
  // The disabled card's counter is pinned at zero (the press rejects).
  expect(app.texts()).toContain('disabled presses: 0')
  expect(app.enabled('id:card-disabled')).toBe(false)
  await expect(() => app.press('id:card-disabled')).rejects.toThrow()
  expect(app.texts()).toContain('disabled presses: 0')
  // Static (non-actionable) cards are not pressable at all
  // (accessibility.md: "Non-actionable cards don't ripple").
  await expect(() => app.press('id:card-static-filled')).rejects.toThrow()
  await expect(() => app.press('id:card-static-outlined')).rejects.toThrow()
})

test('platform branches: android (native ripple) and web (ink) press, hover and render without error', async () => {
  const android = await open('./tests/fixtures/card.tsx', { clock: {}, platform: 'android' })
  await android.press('id:card-elevated')
  await android.waitFor('text:elevated presses: 1')
  await android.press('id:card-filled')
  await android.waitFor('text:filled presses: 1')

  const web = await open('./tests/fixtures/card.tsx', { clock: {}, platform: 'web' })
  await web.press('id:card-outlined')
  await web.waitFor('text:outlined presses: 1')
  // The hover paths (state layer + elevation lift, press host only)
  // must not throw.
  await web.hover('id:card-elevated')
  await web.hover('id:card-static-filled')
})

test('the app override surface accepts a native node on the animated border leaves only', () => {
  // Compile-time only: `nsh check` reads cardOverrideTypeOnly's body, proving
  // the REAL Card table's override types agree with the consumer audit (the
  // borders are AnimatedColor, the blended container is StaticColor).
  expect(typeof cardOverrideTypeOnly).toBe('function')
})

test('the explicit contract also checks the defaults (missing/wrong leaf rejected)', () => {
  // Compile-time only: `nsh check` reads cardDefaultsTypeOnly's body; the
  // runtime test only keeps the function referenced.
  expect(typeof cardDefaultsTypeOnly).toBe('function')
})

test('state styles consume each state\'s OWN elevation row (focus/disabled included)', () => {
  // Distinct fake rows: if a builder wired the wrong state (or rest) to a
  // style, the shadow below catches it. The component renders these same
  // builders for hover/focus/active/disabled, so this pins the state → row
  // mapping rather than only the token tree's shape.
  const rows = {
    hover: { dp: 9, boxShadow: 'hover-row' },
    focus: { dp: 8, boxShadow: 'focus-row' },
    pressed: { dp: 7, boxShadow: 'pressed-row' },
    disabled: { dp: 6, boxShadow: 'disabled-row' },
  }
  expect(cardHoverStyle('#000000', rows.hover)).toEqual({
    backgroundColor: '#000000',
    boxShadow: 'hover-row',
  })
  expect(cardFocusStyle('#111111', rows.focus, '#ff0000')).toEqual({
    backgroundColor: '#111111',
    boxShadow: 'focus-row',
    borderColor: '#ff0000',
  })
  expect(cardActiveStyle(rows.pressed, '#00ff00')).toEqual({
    boxShadow: 'pressed-row',
    borderColor: '#00ff00',
  })
  expect(cardDisabledStyle('#ffffff', '#0000ff', rows.disabled)).toEqual({
    backgroundColor: '#ffffff',
    borderColor: '#0000ff',
    boxShadow: 'disabled-row',
  })
  // A shadowless row (level 0) must CLEAR the shadow, not leave the hover
  // lift in place; absent container/border channels stay absent (filled and
  // elevated cards, the outlined card's kept container).
  expect(cardFocusStyle('#000000', { dp: 0, boxShadow: null }, undefined)).toEqual({
    backgroundColor: '#000000',
    boxShadow: 'none',
  })
  expect(cardDisabledStyle(undefined, undefined, { dp: 0, boxShadow: null })).toEqual({
    boxShadow: 'none',
  })
})

test('focus indicator is the specs.md ring: 3dp secondary, 2dp outside, unless the rows say otherwise', () => {
  // The pinned sys thickness/offset rows are null, so the builder falls back
  // to the hub's resolved 3dp / 2dp. An assigned theme wins; a non-positive
  // thickness draws no ring (the focus state layer stays the only cue).
  expect(cardFocusIndicator('#625B71', null, null)).toEqual({
    outlineWidth: 3,
    outlineColor: '#625B71',
    outlineOffset: 2,
    outlineStyle: 'solid',
  })
  expect(cardFocusIndicator('#CCC2DC', 4, 1)).toEqual({
    outlineWidth: 4,
    outlineColor: '#CCC2DC',
    outlineOffset: 1,
    outlineStyle: 'solid',
  })
  expect(cardFocusIndicator('#625B71', 0, 2)).toEqual({})
})

test('a11y: an actionable card is one button stop named by its content; static cards are not stops while their buttons are', async () => {
  const app = await open('./tests/fixtures/card-actions.tsx', { platform: 'macos', clock: {} })
  // The directly actionable card is one button element, named by its content.
  expect(app.shows('role:button[Pressable card]')).toBe(true)
  // A non-actionable card is a pure container: no role of its own.
  expect(app.shows('role:button[Static card A]')).toBe(false)
  // The Tab order: the actionable card, then the first static card's Button,
  // then the second's. The static cards themselves are not stops (each Tab
  // press lands on a Button inside them, proved by its own counter).
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:presses:1 first:0 second:0 link:0')
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:presses:1 first:1 second:0 link:0')
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:presses:1 first:1 second:1 link:0')
})

test('a11y: a disabled actionable card keeps the button role and reports disabled', async () => {
  const app = await open('./tests/fixtures/card.tsx', { clock: {} })
  expect(app.shows('role:button[disabled card]')).toBe(true)
  expect(app.enabled('role:button[disabled card]')).toBe(false)
})

// ---------------------------------------------------------------------------
// R24: the actionable card's role choice and the drag/swipe alternative.
// ---------------------------------------------------------------------------

test('a11y: an actionable card declared a link is ONE link stop that presses; the default stays a button', async () => {
  const app = await open('./tests/fixtures/card-actions.tsx', { platform: 'macos', clock: {} })
  // cards/accessibility.md §Labeling elements: "Directly actionable cards can
  // have the button or link role, depending on how they're used." The caller's
  // choice reaches the element — and only that element: the fixture's other
  // actionable card still reports a button.
  expect(app.count('role:link[Link card]')).toBe(1)
  expect(app.count('role:button[Link card]')).toBe(0)
  expect(app.count('role:button[Pressable card]')).toBe(1)
  // A static card stays role-less (neither a button nor a link): "Non-actionable
  // cards are purely containers, so they don't need a role".
  expect(app.count('role:link[Static card A]')).toBe(0)
  expect(app.count('role:button[Static card A]')).toBe(0)
  // The link card is the ONE stop for its element and its press reports (a
  // keyboard Space on the focused link, after the three stops before it).
  for (let i = 0; i < 4; i++) await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:presses:0 first:0 second:0 link:1')
  // The single-pointer press path reports too.
  await app.press('id:kb-card-link')
  await app.waitFor('text:presses:0 first:0 second:0 link:2')
})

test('long press: the single-pointer alternative fires without pressing; a disabled card refuses both', async () => {
  const app = await open('./tests/fixtures/card.tsx', { clock: {} })
  // cards/accessibility.md §Dragging and dismissing: "any dragging and swiping
  // interactions need a single-pointer alternative … tapping a card, or
  // pressing and holding, should open a menu". The channel is the caller's
  // long press: it reports through onLongPress and NEVER also fires onPress.
  await app.longPress('id:card-long-on')
  await app.waitFor('text:on presses: 0 longs: 1 actions: 0')
  // A normal press on the same card still reports the primary action, and the
  // long-press counter stays where it was.
  await app.press('id:card-long-on')
  await app.waitFor('text:on presses: 1 longs: 1 actions: 0')
  // The disabled card takes neither gesture (the press host is gated).
  await app.longPress('id:card-long-off').catch(() => {})
  await app.press('id:card-long-off').catch(() => {})
  expect(app.texts()).toContain('off presses: 0 longs: 0 actions: 0')
})
