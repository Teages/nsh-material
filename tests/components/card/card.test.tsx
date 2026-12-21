/**
 * Card — the state-style math, the token-table contracts and the focus order.
 *
 * `comp.filledCard.*` / `comp.elevatedCard.*` / `comp.outlinedCard.*` (their
 * container/outline/state-layer colors, per-state elevation rows and the
 * shape/width leaves) are DECLARED in `src/components/card/tokens.ts`; that
 * declaration IS the specification, so nothing here re-resolves a row to a
 * palette value or re-checks a scheme flip — the token core owns resolution
 * (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`,
 * `material-theme.test.tsx`), the row addresses are walked once, globally, by
 * `tests/foundation/token-naming.test.tsx`, and painted pixels stay with
 * `tools/screenshots/`.
 *
 * What is left is what a declaration cannot answer: the state→style builders'
 * state→row MAPPING (fed stub rows with distinct shadows, so a builder wired to
 * the wrong state fails and a level-0 row still clears the lift), the
 * COMPILE-TIME app-override / defaults contract of the real token tables
 * (`nsh check` reads those bodies; the runtime tests only keep the functions
 * referenced), and the focus order that only a screen of several cards shows.
 * The prop combinations (press routing, the disabled and static gates, the
 * long-press channel, the `role` choice, the platform press branches) are
 * `./card-playground.test.tsx`'s.
 *
 * The focus-order cases open tests/fixtures/card-actions.tsx. The DIVIDER has
 * its own suite (`../divider/divider.test.tsx`).
 */

import type { AnimatedNode } from 'nsh'
import type { CardVariantTokenContract } from '../../../src/components/card/tokens'

import type { ComponentDefaults } from '../../../src/foundation/token/component-tokens'

import type { ComponentOverrides } from '../../../src/foundation/token/define-theme'
import { expect, open, test } from 'nsh/test'
import { cardActiveStyle, cardDisabledStyle, cardFocusIndicator, cardFocusStyle, cardHoverStyle } from '../../../src/components/card/styles'
import { CARD_TOKENS } from '../../../src/components/card/tokens'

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

test('filled disabled container references the hub on-surface row, not androidx surface-variant', () => {
  // specs.md: md.comp.filled-card.disabled.container.color → md.sys.color.on-surface. AndroidX
  // FilledCardTokens.DisabledContainerColor is surface-variant, but the hub page wins
  // (material-implementation SKILL.md §Precedence). Hand the default a sentinel theme and assert
  // which sys node it names, without resolving a palette value.
  const onSurface = { role: 'onSurface' }
  const surfaceVariant = { role: 'surfaceVariant' }
  const filled = CARD_TOKENS.filled as unknown as {
    disabled: { container: { color: (md: unknown) => unknown } }
  }
  const read = filled.disabled.container.color
  expect(read({
    sys: {
      color: { onSurface, surfaceVariant },
    },
  })).toBe(onSurface)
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

test('focus indicator is the rows it is handed; a null row or a non-positive thickness draws none', () => {
  // The thickness/offset rows reach the outline as read.
  expect(cardFocusIndicator('#CCC2DC', 4, 1)).toEqual({
    outlineWidth: 4,
    outlineColor: '#CCC2DC',
    outlineOffset: 1,
    outlineStyle: 'solid',
  })
  // A null row or a non-positive thickness draws no ring (the focus state layer stays the only cue).
  expect(cardFocusIndicator('#625B71', null, null)).toEqual({})
  expect(cardFocusIndicator('#625B71', 0, 2)).toEqual({})
})

test('a11y: an actionable card is one button stop named by its content; static cards are not stops while their buttons are', async () => {
  const app = await open('../../fixtures/card-actions.tsx', { platform: 'macos', clock: {} })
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

test('a11y: a card declared a link is ONE keyboard stop that presses', async () => {
  const app = await open('../../fixtures/card-actions.tsx', { platform: 'macos', clock: {} })
  // The link card is the ONE stop for its element and its press reports (a
  // keyboard Space on the focused link, after the three stops before it).
  for (let i = 0; i < 4; i++) await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:presses:0 first:0 second:0 link:1')
})

test('layout: caller flex-row / flex-col / gap utilities on Card reach direct children (enabled and disabled)', async () => {
  const app = await open('../../fixtures/card-actions.tsx', { platform: 'macos', clock: {} })
  const lead = app.layout('id:layout-row-lead')!
  const body = app.layout('id:layout-row-body')!
  // Row layout: sibling children sit on the same row, separated by gap-3 (12dp),
  // and `flex-1` expands the trailing child into the remaining card width (240 - 32 - 24 - 12 = 172).
  expect(body.y).toBe(lead.y)
  expect(body.x - (lead.x + lead.width)).toBe(12)
  expect(body.width).toBe(172)

  const colA = app.layout('id:layout-col-a')!
  const colB = app.layout('id:layout-col-b')!
  // Disabled column card preserves gap-3 while dimming content opacity.
  expect(colB.y - (colA.y + colA.height)).toBe(12)
  expect(app.viewStyle('id:layout-card-disabled-col-content')?.opacity ?? 1).toBeLessThan(1)
})
