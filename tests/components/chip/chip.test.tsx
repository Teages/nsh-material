/**
 * Chip — the shape ladder and its motion, the keyboard paths, the element
 * slots, the a11y roles, and the pure resolvers the renderer consumes.
 *
 * The five sets' color, typography and container rows are DECLARED in
 * `./tokens*` and consumed by `chipColors`/`chipContainer`; that declaration
 * IS the transcription, so nothing here replays `comp.*Chip.* → md.sys.* →
 * #hex`, flips the scheme to prove the label recolors, or inventories the
 * leaves. Resolution and the override path belong to the token suite
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`) and
 * the row ADDRESSES to the single global walk in
 * `tests/foundation/token-naming.test.tsx` (which enumerates the four baseline
 * namespaces; the expressive `comp.chips` set has no row there yet). Painted
 * pixels are `tools/screenshots/`'s to show, not asserted.
 *
 * What is left is what a declaration cannot answer: WHICH ladder is in play
 * (the expressive appearance's default, the caller's `shapes`, or none) and
 * the androidx precedence and motion, the keyboard paths (the Backspace/Delete
 * binding and its gates, the group's roving focus, its wrap and the
 * single-select set's entry), the selection role a chip reports (radio /
 * checkbox / button), the avatar and icon element slots, the remove-only
 * anatomy, the hit-slop and element-gap math and the focus-indicator mapping.
 * The prop combinations (press routing, the selection cycle, ✕ delete routing,
 * disabled gating, the roles per variant and the platform press branches) are
 * `./chip-playground.test.tsx`'s.
 *
 * The BADGE has its own suite (`../badge/badge.test.tsx`): both components
 * share the chip fixture (`tests/fixtures/chip.tsx`) but not a token set.
 */

import type { ChipShapeState, ChipTokenTrees } from '../../../src/components/chip'

import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import {
  CHIP_SHAPES,
  chipColors,
  chipCornerRadius,
  chipFocusIndicator,
  chipLadder,
  chipShape,
  chipShapeMotion,
} from '../../../src/components/chip'
import { chipContainerFrame, chipEdgePadding, MIN_TWO_ACTION_WIDTH } from '../../../src/components/chip/layout'
import {
  ASSIST_CHIP_TOKEN_NAME,
  ASSIST_CHIP_TOKENS,
  EXPRESSIVE_CHIP_TOKEN_NAME,
  EXPRESSIVE_CHIP_TOKENS,
  FILTER_CHIP_TOKEN_NAME,
  FILTER_CHIP_TOKENS,
  INPUT_CHIP_TOKEN_NAME,
  INPUT_CHIP_TOKENS,
  SUGGESTION_CHIP_TOKEN_NAME,
  SUGGESTION_CHIP_TOKENS,
} from '../../../src/components/chip/tokens'
import { hitSlopForTarget, springTransition } from '../../../src/foundation/style'
import { bezier, spring } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/**
 * The five component-token trees (one registration namespace per set), built
 * from the definitions at the baseline scope — the same shape the component
 * binds through `useCompTokens`, but readable without a mounting component so
 * the shape math stays pure.
 */
const TREE: ChipTokenTrees = {
  assist: componentTokenTree(ASSIST_CHIP_TOKENS, BASE, ASSIST_CHIP_TOKEN_NAME),
  filter: componentTokenTree(FILTER_CHIP_TOKENS, BASE, FILTER_CHIP_TOKEN_NAME),
  input: componentTokenTree(INPUT_CHIP_TOKENS, BASE, INPUT_CHIP_TOKEN_NAME),
  suggestion: componentTokenTree(SUGGESTION_CHIP_TOKENS, BASE, SUGGESTION_CHIP_TOKEN_NAME),
  chips: componentTokenTree(EXPRESSIVE_CHIP_TOKENS, BASE, EXPRESSIVE_CHIP_TOKEN_NAME),
}

/** The baseline reading scope (the token readers take a BaseTheme). */
const MD = themeOf(BASE)

/** `chipShape` over the family's own trees. */
function shapeOf(state: ChipShapeState) {
  return chipShape(MD, state, TREE)
}

/** `chipShapeMotion` bound to the baseline reading scope and the family's trees. */
function motionOf(state: Omit<Parameters<typeof chipShapeMotion>[0], 'md' | 'trees'>) {
  return chipShapeMotion({ md: MD, trees: TREE, ...state })
}

test('a11y: a remove-only input chip is ONE button, named Remove {content}', async () => {
  // With no press action the whole chip is the single focusable element
  // (chips/accessibility.md) and the visual ✕ has no button role of its own.
  // The playground always wires `onPress`, so this anatomy stays here.
  const app = await open('../../fixtures/chip.tsx', { clock: {} })
  expect(app.count('role:button[Remove only@example.com]')).toBe(1)
  await app.press('id:chip-input-only')
  await app.waitFor('text:input: taps 0 · removed 1')
})

test('input avatar: the with-avatar slot takes precedence over the icon and the icon slot still works', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {} })
  // The caller's element renders in the 24dp leading slot (hidden from
  // assistive tech — the chip's ONE name is its label)…
  expect(app.texts()).toContain('AVATAR')
  expect(app.shows('id:chip-avatar-avatar')).toBe(true)
  expect(app.count('role:checkbox[Avatar chip]')).toBe(1)
  // …before the label (the leading-slot order), and the icon is not mounted
  // when both are given (Chip.kt:1135-1136 "the avatar will take precedence").
  const texts = app.texts()
  expect(texts.indexOf('AVATAR')).toBeLessThan(texts.indexOf('Avatar chip'))
  expect(app.texts()).not.toContain('ICON-HIDDEN')
  // The 18dp icon slot is unchanged on an input chip without an avatar…
  expect(app.texts()).toContain('ICON-SHOWN')
  // …and the avatar is input-only: another variant ignores it.
  expect(app.texts()).not.toContain('AVATAR-ASSIST')
})

test('Backspace/Delete: only the focused removable input chip removes, once per press; other focuses are inert', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {}, platform: 'macos' })
  // The focused two-action input chip: Backspace takes the SAME remove path as
  // its ✕, once, and doesn't press the chip body.
  await app.press('id:chip-input-focus')
  await app.keyboard.press('backspace')
  await app.waitFor('text:input: taps 0 · removed 1')
  await app.keyboard.press('delete')
  await app.waitFor('text:input: taps 0 · removed 2')
  // A remove-only input chip is ONE element and follows the same key path.
  await app.press('id:chip-input-only-focus')
  await app.keyboard.press('backspace')
  await app.waitFor('text:input: taps 0 · removed 3')
  // Another element holds the focus: no chip key path fires.
  await app.press('id:chip-assist-focus')
  await app.keyboard.press('backspace')
  await app.waitFor('text:input: taps 0 · removed 3')
  // A removable FILTER chip is outside the hub's input-chip row.
  await app.press('id:chip-filter-remove-focus')
  await app.keyboard.press('backspace')
  await app.waitFor('text:input: taps 0 · removed 3')
  // An editing field owns Backspace/Delete: the chip's binding must not fire
  // (the keymap's editing-key gate + the chip's own focus gate).
  await app.type('id:chip-edit', 'x')
  await app.keyboard.press('backspace')
  expect(app.texts()).toContain('input: taps 0 · removed 3')
})

test('ChipGroup: one Tab stop, arrows move the focus and skip disabled, Home/End, no wrap by default', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {}, platform: 'macos' })
  // The group is a named container; its chips keep their own checkbox roles
  // and the disabled chip is unavailable.
  expect(app.count('role:group[Filters]')).toBe(1)
  expect(app.count('role:checkbox[One]')).toBe(1)
  expect(app.enabled('id:chip-group-three')).toBe(false)
  // ONE Tab stop: from the before sink the next Tab lands on the group's
  // active chip, and the next Tab leaves to the after sink.
  await app.press('id:chip-group-focus-before')
  await app.waitFor('text:group: focus before · selected none')
  await app.keyboard.press('tab')
  await app.waitFor('text:group: focus one · selected none')
  await app.keyboard.press('tab')
  await app.waitFor('text:group: focus after · selected none')
  // Arrows move the focus inside the group, skipping the disabled third chip.
  await app.press('id:chip-group-focus-before')
  await app.waitFor('text:group: focus before · selected none')
  await app.keyboard.press('tab')
  await app.keyboard.press('right')
  await app.waitFor('text:group: focus two · selected none')
  await app.keyboard.press('right')
  await app.waitFor('text:group: focus four · selected none')
  // No wrap (the chips page's arrow row has no wrap clause): right at the last
  // chip stays, left walks back, Home/End reach the enabled ends.
  await app.keyboard.press('right')
  await app.waitFor('text:group: focus four · selected none')
  await app.keyboard.press('left')
  await app.waitFor('text:group: focus two · selected none')
  await app.keyboard.press('home')
  await app.waitFor('text:group: focus one · selected none')
  await app.keyboard.press('end')
  await app.waitFor('text:group: focus four · selected none')
  // The group is focus-only: Space/Enter still activates the focused chip.
  await app.keyboard.press('enter')
  await app.waitFor('text:group: focus four · selected four')
})

test('ChipGroup wrap=true: the arrows wrap past the ends', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:chip-group-wrap-focus-before')
  await app.waitFor('text:group-wrap: wrap focus before')
  await app.keyboard.press('tab')
  await app.waitFor('text:group-wrap: wrap focus w1')
  // Left from the first wraps to the last; right from the last wraps back.
  await app.keyboard.press('left')
  await app.waitFor('text:group-wrap: wrap focus w2')
  await app.keyboard.press('right')
  await app.waitFor('text:group-wrap: wrap focus w1')
})

test('shape resolver: pressed wins over selected, and an omitted pressedShape falls back to selectedShape', () => {
  // androidx Chip.kt:4275-4282 (pressed wins), 4220 (an omitted pressedShape
  // falls back to selectedShape). The corner NAMES come from the caller's
  // ladder — the theme's corner SCALE (what a name resolves to in dp) is the
  // declaration's, resolved by the token core.
  const rest = shapeOf({ variant: 'filter', shapes: CHIP_SHAPES })
  expect(rest.corner).toBe('medium')
  expect(rest.morph).toBe(true)
  const selected = shapeOf({ variant: 'filter', selected: true, shapes: CHIP_SHAPES })
  expect(selected.corner).toBe('full')
  const pressed = shapeOf({
    variant: 'filter',
    selected: true,
    pressed: true,
    shapes: CHIP_SHAPES,
  })
  expect(pressed.corner).toBe('small')
  const pressedFallback = shapeOf({
    variant: 'input',
    selected: true,
    pressed: true,
    shapes: { shape: 'small', selectedShape: 'medium' },
  })
  expect(pressedFallback.corner).toBe('medium')
  const custom = shapeOf({
    variant: 'filter',
    selected: true,
    pressed: true,
    shapes: { shape: 'small', selectedShape: 'large', pressedShape: 'extraSmall' },
  })
  expect(custom.corner).toBe('extraSmall')
  // The corner helper's own math: "full" = height / 2, a numeric row passes.
  expect(chipCornerRadius(MD, 'full', 32)).toBe(16)
  expect(chipCornerRadius(MD, 'full', 48)).toBe(24)
  expect(chipCornerRadius(MD, 11, 32)).toBe(11)
})

test('shape resolver: an explicit `shapes` is the caller\'s ladder under either appearance, over the default and the avatar pill', () => {
  const own = { shape: 'small', selectedShape: 'medium', pressedShape: 'extraSmall' } as const
  for (const appearance of ['expressive', 'baseline'] as const) {
    // Rest, selected and pressed all come from the caller, whatever the default ladder is.
    expect(shapeOf({ variant: 'filter', appearance, shapes: own }).corner).toBe('small')
    expect(shapeOf({
      variant: 'filter',
      appearance,
      selected: true,
      shapes: own,
    }).corner).toBe('medium')
    expect(shapeOf({
      variant: 'filter',
      appearance,
      pressed: true,
      shapes: own,
    }).corner).toBe('extraSmall')
    // A people chip's pill is the DEFAULT unselected corner: a ladder replaces it too.
    expect(shapeOf({
      variant: 'input',
      appearance,
      avatar: true,
      shapes: own,
    }).corner).toBe('small')
  }
  // Under "baseline" an explicit ladder is what opts INTO morphing at all.
  expect(shapeOf({ variant: 'filter', appearance: 'baseline', shapes: own }).morph).toBe(true)
})

test('shape resolver: the expressive default ladder — 12dp unselected, fully rounded selected, 8dp pressed — and the people chip\'s pill', () => {
  // `md.comp.chips.{unselected,selected,pressed}.container.shape` (overview.md §Expressive
  // styles), now the default of the two selectable variants with no `shapes` at all.
  for (const variant of ['filter', 'input'] as const) {
    const rest = shapeOf({ variant })
    expect(rest.corner).toBe('medium')
    expect(rest.morph).toBe(true)
    expect(shapeOf({ variant, selected: true }).corner).toBe('full')
    // Pressed still wins over selected and rest.
    expect(shapeOf({ variant, selected: true, pressed: true }).corner).toBe('small')
  }
  // An input chip with an avatar rests fully rounded (`input.with-avatar.unselected.container.shape`,
  // overview.md §People chips)…
  const people = shapeOf({ variant: 'input', avatar: true })
  expect(people.corner).toBe('full')
  expect(people.morph).toBe(true)
  // …is fully rounded selected, and still presses to 8dp.
  expect(shapeOf({ variant: 'input', avatar: true, selected: true }).corner).toBe('full')
  expect(shapeOf({ variant: 'input', avatar: true, pressed: true }).corner).toBe('small')
  // The avatar is input-only: a filter chip ignores it.
  expect(shapeOf({ variant: 'filter', avatar: true }).corner).toBe('medium')
})

test('shape resolver: `appearance="baseline"` keeps the hub\'s static corner; assist and suggestion are baseline-only', () => {
  // The baseline opt-in: no ladder, so the variant's own `container.shape` through every state.
  for (const variant of ['filter', 'input'] as const) {
    for (const state of [
      {},
      { selected: true },
      { pressed: true },
      { avatar: true },
    ]) {
      const row = shapeOf({ variant, appearance: 'baseline', ...state })
      expect(row.corner).toBe('small')
      expect(row.morph).toBe(false)
    }
  }
  // Assist and suggestion have no expressive set (overview.md: the update recommends an
  // extra-small button instead): the static corner and no ladder, under the default appearance
  // and with a `shapes`, an avatar or a press.
  for (const variant of ['assist', 'suggestion'] as const) {
    for (const state of [
      {},
      { selected: true },
      { pressed: true },
      { avatar: true },
      { shapes: CHIP_SHAPES },
    ]) {
      const row = shapeOf({ variant, ...state })
      expect(row.corner).toBe('small')
      expect(row.morph).toBe(false)
      expect(row.corner).toBe(shapeOf({ variant, appearance: 'baseline' }).corner)
    }
  }
})

test('chipLadder: the ladder in play — variant reach, caller shapes, appearance and the people chip\'s pill', () => {
  // Only the two selectable variants have a ladder; assist and suggestion never do.
  for (const variant of ['assist', 'suggestion'] as const)
    expect(chipLadder({ variant }, TREE)).toBeUndefined()
  // The expressive default is the chips set's 12dp / full / 8dp ladder.
  expect(chipLadder({ variant: 'filter' }, TREE)).toEqual({
    shape: 'medium',
    selectedShape: 'full',
    pressedShape: 'small',
  })
  expect(chipLadder({ variant: 'input' }, TREE)).toEqual(chipLadder({ variant: 'filter' }, TREE))
  // `appearance="baseline"` turns the default ladder off under either selectable variant...
  expect(chipLadder({ variant: 'filter', appearance: 'baseline' }, TREE)).toBeUndefined()
  expect(chipLadder({ variant: 'input', appearance: 'baseline' }, TREE)).toBeUndefined()
  // ...while a caller ladder opts in under either appearance and replaces the pill.
  const own = { shape: 'small', selectedShape: 'medium', pressedShape: 'extraSmall' } as const
  expect(chipLadder({ variant: 'filter', appearance: 'baseline', shapes: own }, TREE)).toEqual(own)
  expect(chipLadder({ variant: 'input', avatar: true, shapes: own }, TREE)).toEqual(own)
  // The people chip rests fully rounded under the expressive default; a filter ignores the avatar.
  expect(chipLadder({ variant: 'input', avatar: true }, TREE)?.shape).toBe('full')
  expect(chipLadder({ variant: 'filter', avatar: true }, TREE)?.shape).toBe('medium')
  // Without the expressive tree, the published values stand in instead of crashing.
  expect(chipLadder({ variant: 'filter' }, undefined)).toEqual(CHIP_SHAPES)
  expect(chipLadder({ variant: 'input', avatar: true }, undefined)?.shape).toBe('full')
})

test('shape motion: the expressive default morphs on the chips set\'s standard fast-spatial spring; baseline morphs on the legacy row, or not at all', () => {
  // The expressive default: `borderRadius` joins the transition on
  // `md.comp.chips.pressed.container.shape.motion` — the STANDARD scheme's fast spatial spring
  // (damping 0.9, stiffness 1400), not the expressive scheme's.
  const expressive = motionOf({ variant: 'filter' })
  const standard = springTransition(spring('fastSpatial', 'standard'), bezier('standard'))
  expect(expressive.transitionProperty).toContain('borderRadius')
  expect(expressive.transitionDuration).toBe(standard.transitionDuration)
  expect(expressive.transitionTimingFunction).toBe(standard.transitionTimingFunction)
  const legacy = springTransition(spring('fastSpatial'), bezier('standard'))
  expect(expressive.transitionDuration).not.toBe(legacy.transitionDuration)
  // An input chip, a people chip and a caller's ladder morph the same way under the default.
  for (const state of [
    { variant: 'input' as const },
    { variant: 'input' as const, avatar: true },
    { variant: 'filter' as const, shapes: CHIP_SHAPES },
  ])
    expect(motionOf(state).transitionDuration).toBe(standard.transitionDuration)
  // Reduced motion zeroes the morph's duration.
  expect(motionOf({ variant: 'filter', reducedMotion: true }).transitionDuration).toBe(0)
  // The baseline appearance without a ladder does not morph: no shape property, fastEffects timing.
  const plain = motionOf({ variant: 'filter', appearance: 'baseline' })
  expect(plain.transitionProperty).not.toContain('borderRadius')
  expect(plain.transitionDuration).toBe(
    springTransition(spring('fastEffects'), bezier('standard')).transitionDuration,
  )
  // With a ladder it is the legacy opt-in morph: the expressive scheme's fast spatial row.
  const baseline = motionOf({ variant: 'filter', appearance: 'baseline', shapes: CHIP_SHAPES })
  expect(baseline.transitionProperty).toContain('borderRadius')
  expect(baseline.transitionDuration).toBe(legacy.transitionDuration)
  expect(baseline.transitionTimingFunction).toBe(legacy.transitionTimingFunction)
  expect(motionOf({
    variant: 'filter',
    appearance: 'baseline',
    shapes: CHIP_SHAPES,
    reducedMotion: true,
  }).transitionDuration).toBe(0)
  // The action variants never morph, not with a ladder.
  for (const variant of ['assist', 'suggestion'] as const) {
    const action = motionOf({ variant, shapes: CHIP_SHAPES })
    expect(action.transitionProperty).not.toContain('borderRadius')
    expect(action.transitionDuration).toBe(
      springTransition(spring('fastEffects'), bezier('standard')).transitionDuration,
    )
  }
})

test('backwards compatibility: legacy chipShape(md, state, container) and tree-less chipShapeMotion still work', () => {
  const container = { shape: 'small' as const, height: 32 }
  // The old container contract carries no token trees, so only the caller's own ladder applies.
  const legacyRest = chipShape(MD, { variant: 'filter', shapes: CHIP_SHAPES }, container)
  expect(legacyRest.corner).toBe('medium')
  expect(legacyRest.morph).toBe(true)
  expect(chipShape(MD, { variant: 'filter', selected: true, shapes: CHIP_SHAPES }, container).corner).toBe('full')
  expect(chipShape(MD, { variant: 'filter', pressed: true, shapes: CHIP_SHAPES }, container).corner).toBe('small')
  const staticRow = chipShape(MD, { variant: 'filter' }, container)
  expect(staticRow.corner).toBe('small')
  expect(staticRow.morph).toBe(false)
  expect(staticRow.radius).toBe(chipCornerRadius(MD, 'small', 32))
  // Assist stays outside the ladder even with a container contract and a shapes prop.
  expect(chipShape(MD, { variant: 'assist', shapes: CHIP_SHAPES }, container).morph).toBe(false)
  expect(chipShape(MD, { variant: 'assist', shapes: CHIP_SHAPES }, container).corner).toBe('small')

  // `chipShapeMotion` without `trees` keeps the prior opt-in: `shapes` alone morphs on
  // androidx's fast-spatial row, a bare filter chip stays on fast effects.
  const legacyMorph = chipShapeMotion({ md: MD, variant: 'filter', shapes: CHIP_SHAPES })
  expect(legacyMorph.transitionProperty).toContain('borderRadius')
  expect(legacyMorph.transitionDuration).toBe(
    springTransition(spring('fastSpatial'), bezier('standard')).transitionDuration,
  )
  const legacyPlain = chipShapeMotion({ md: MD, variant: 'filter' })
  expect(legacyPlain.transitionProperty).not.toContain('borderRadius')
  expect(legacyPlain.transitionDuration).toBe(
    springTransition(spring('fastEffects'), bezier('standard')).transitionDuration,
  )
  // The positional legacy form `chipShapeMotion(md)` / `(md, trees)` is accepted too.
  expect(chipShapeMotion(MD)).toEqual(legacyPlain)
  expect(chipShapeMotion(MD, TREE).transitionDuration).toBe(legacyPlain.transitionDuration)

  // A four-set tree (no expressive set) uses the published shape values and falls back to the
  // standard fast-spatial spring instead of reaching into a missing chips tree.
  const fourTrees: ChipTokenTrees = {
    assist: TREE.assist,
    filter: TREE.filter,
    input: TREE.input,
    suggestion: TREE.suggestion,
  }
  expect(chipShape(MD, { variant: 'filter' }, fourTrees).corner).toBe('medium')
  expect(chipShape(MD, { variant: 'input', avatar: true }, fourTrees).corner).toBe('full')
  const fallbackMotion = chipShapeMotion({ md: MD, variant: 'filter', trees: fourTrees })
  expect(fallbackMotion.transitionProperty).toContain('borderRadius')
  expect(fallbackMotion.transitionDuration).toBe(
    springTransition(spring('fastSpatial', 'standard'), bezier('standard')).transitionDuration,
  )
  // Reduced motion still zeroes a legacy morph.
  expect(chipShapeMotion({
    md: MD,
    variant: 'filter',
    shapes: CHIP_SHAPES,
    reducedMotion: true,
  }).transitionDuration).toBe(0)
  // An unknobbed legacy call stays on the fast-effects path.
  expect(chipShapeMotion(MD)).toEqual(legacyPlain)
})

test('hit slop: a 32dp chip lifts +8 and the 18dp ✕ lifts to the hub\'s 48dp target (+15)', () => {
  expect(hitSlopForTarget(32, 32)).toBe(8)
  expect(hitSlopForTarget(18, 18, 48)).toBe(15)
})

test('element gap: a gap reaches the content row and the two-action trailing padding; omitted, the hub\'s 8dp', () => {
  // The expressive 4dp gap rides `gap`; the baseline keeps the Measurements-table 8dp.
  const slots = {
    avatar: false,
    leading: true,
    trailing: false,
    twoActions: true,
    iconSize: 18,
  }
  expect(chipEdgePadding(slots).right).toBe(8 + 18 + 8)
  expect(chipEdgePadding({ ...slots, gap: 4 }).right).toBe(8 + 18 + 4)
  // The two-action trailing padding is the only edge the gap reaches: the others stay.
  expect(chipEdgePadding({ ...slots, gap: 4 }).left).toBe(chipEdgePadding(slots).left)
  const rowGap = (gap?: number) =>
    chipContainerFrame({
      height: 32,
      radius: 12,
      outlineWidth: 1,
      outlineColor: 'outline',
      container: undefined,
      shadow: undefined,
      paddingLeft: 8,
      paddingRight: 16,
      gap,
    }).columnGap
  expect(rowGap()).toBe(8)
  expect(rowGap(4)).toBe(4)
})

test('two-action minimum width: 88dp is applied only when passed', () => {
  const base = {
    height: 32,
    radius: 12,
    outlineWidth: 1,
    outlineColor: 'outline',
    container: undefined,
    shadow: undefined,
    paddingLeft: 8,
    paddingRight: 16,
  }
  expect(MIN_TWO_ACTION_WIDTH).toBe(88)
  expect(chipContainerFrame(base).minWidth).toBeUndefined()
  expect(chipContainerFrame({ ...base, minWidth: MIN_TWO_ACTION_WIDTH }).minWidth).toBe(88)
})

test('elevated chips draw no flat outline', () => {
  for (const variant of ['assist', 'filter', 'suggestion'] as const) {
    const row = chipColors({ variant, elevated: true }, TREE)
    expect(row.outline).toBeNull()
    expect(row.outlineWidth).toBe(0)
  }
  const disabled = chipColors({ variant: 'assist', elevated: true, disabled: true }, TREE)
  expect(disabled.outline).toBeNull()
  expect(disabled.outlineWidth).toBe(0)
})

test('focus indicator: the appearance and variant pick the indicator row; a null row draws no ring', () => {
  // Distinct rows per set so the test shows WHICH row the rule selects, not what it resolves to.
  const ring = (thickness: number | null, offset: number | null, color: string) => ({
    thickness: () => thickness,
    outline: {
      offset: () => offset,
    },
    color: () => color,
  })
  const stub = (
    assist: unknown,
    filter: unknown,
    input: unknown,
    suggestion: unknown,
    chips: unknown,
  ) =>
    ({
      assist: {
        focus: { indicator: assist },
      },
      filter: {
        focus: { indicator: filter },
      },
      input: {
        focus: { indicator: input },
      },
      suggestion: {
        focus: { indicator: suggestion },
      },
      chips: {
        focused: { indicator: chips },
      },
    }) as ChipTokenTrees
  const sets = stub(
    ring(5, 4, '#6750a4'),
    ring(4, 1, '#ff0000'),
    ring(2, 6, '#00ff00'),
    ring(1, 5, '#0000ff'),
    ring(6, 3, '#000000'),
  )
  // Expressive filter and input pick the chips set's row...
  expect(chipFocusIndicator(sets, 'filter')).toEqual({
    outlineWidth: 6,
    outlineOffset: 3,
    outlineColor: '#000000',
    outlineStyle: 'solid',
  })
  expect(chipFocusIndicator(sets, 'input')).toEqual({
    outlineWidth: 6,
    outlineOffset: 3,
    outlineColor: '#000000',
    outlineStyle: 'solid',
  })
  // ...baseline filter and input pick their own set's row...
  expect(chipFocusIndicator(sets, 'filter', 'baseline')).toEqual({
    outlineWidth: 4,
    outlineOffset: 1,
    outlineColor: '#ff0000',
    outlineStyle: 'solid',
  })
  expect(chipFocusIndicator(sets, 'input', 'baseline')).toEqual({
    outlineWidth: 2,
    outlineOffset: 6,
    outlineColor: '#00ff00',
    outlineStyle: 'solid',
  })
  // ...and the two action variants keep their own row under either appearance.
  for (const appearance of ['expressive', 'baseline'] as const) {
    expect(chipFocusIndicator(sets, 'assist', appearance)).toEqual({
      outlineWidth: 5,
      outlineOffset: 4,
      outlineColor: '#6750a4',
      outlineStyle: 'solid',
    })
    expect(chipFocusIndicator(sets, 'suggestion', appearance)).toEqual({
      outlineWidth: 1,
      outlineOffset: 5,
      outlineColor: '#0000ff',
      outlineStyle: 'solid',
    })
  }
  // A null thickness/offset (or a non-positive thickness) draws no ring.
  expect(chipFocusIndicator(
    stub(ring(null, 2, '#6750a4'), ring(3, null, '#ff0000'), ring(0, 2, '#00ff00'), ring(1, 5, '#0000ff'), ring(null, 2, '#000000')),
    'filter',
  )).toEqual({})
  expect(chipFocusIndicator(
    stub(ring(null, 2, '#6750a4'), ring(3, null, '#ff0000'), ring(0, 2, '#00ff00'), ring(1, 5, '#0000ff'), ring(3, null, '#000000')),
    'filter',
    'baseline',
  )).toEqual({})
})

test('a11y: a single-select ChipGroup is a named radiogroup of radios; the multiple default is no radiogroup; action chips stay buttons', async () => {
  // Opened on web: the platform the list and radio suites read a named radio group on.
  const app = await open('../../fixtures/chip.tsx', { clock: {}, platform: 'web' })
  // chips/accessibility.md §Labeling elements: "single-select chips … should use a Radio button
  // role" — the group is the radiogroup and each selectable chip a radio.
  expect(app.count('role:radiogroup[Sort order]')).toBe(1)
  expect(app.count('role:group[Sort order]')).toBe(0)
  for (const label of ['Relevance', 'Newest', 'Rating'])
    expect(app.count(`role:radio[${label}]`)).toBe(1)
  expect(app.count('role:checkbox[Relevance]')).toBe(0)
  // `checked` follows the caller's one selection, and a press moves it (the group itself
  // never selects: the item's own `onPress` did).
  expect(app.accessibility('id:chip-radio-two')?.checked).toBe('true')
  expect(app.accessibility('id:chip-radio-one')?.checked).toBe('false')
  await app.press('id:chip-radio-one')
  await app.waitFor('text:radio: focus none · selected r1')
  expect(app.accessibility('id:chip-radio-one')?.checked).toBe('true')
  expect(app.accessibility('id:chip-radio-two')?.checked).toBe('false')
  // The default model (`selectionMode` omitted) is not the radio one: the multiple group
  // reports no radiogroup and its chips no radio (their checkbox/group rows are the roving
  // test's above).
  expect(app.count('role:radiogroup[Filters]')).toBe(0)
  expect(app.count('role:radio[One]')).toBe(0)
  // An action chip keeps the button role under the expressive default.
  expect(app.count('role:button[Expressive assist]')).toBe(1)
  expect(app.count('role:checkbox[Expressive assist]')).toBe(0)
})

test('single-select keyboard: Tab enters on the selected chip, the arrows move the focus without selecting, Enter moves the one selection', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:chip-radio-focus-before')
  await app.waitFor('text:radio: focus before · selected r2')
  // The radio convention (radio-button/accessibility.md §Keyboard navigation): the Tab stop is
  // the SELECTED chip — the second here — not the first.
  await app.keyboard.press('tab')
  await app.waitFor('text:radio: focus r2 · selected r2')
  // Arrows move the focus alone (chips/accessibility.md §Keyboard navigation): the selection
  // waits for the focused chip's own activation.
  await app.keyboard.press('right')
  await app.waitFor('text:radio: focus r3 · selected r2')
  expect(app.accessibility('id:chip-radio-three')?.checked).toBe('false')
  await app.keyboard.press('enter')
  await app.waitFor('text:radio: focus r3 · selected r3')
  expect(app.accessibility('id:chip-radio-three')?.checked).toBe('true')
  expect(app.accessibility('id:chip-radio-two')?.checked).toBe('false')
  // Home walks back to the first chip; Enter there moves the selection again — exactly one
  // radio stays checked, because the caller's handler moves ONE id.
  await app.keyboard.press('home')
  await app.waitFor('text:radio: focus r1 · selected r3')
  await app.keyboard.press('enter')
  await app.waitFor('text:radio: focus r1 · selected r1')
  expect(
    ['one', 'two', 'three'].filter(id => app.accessibility(`id:chip-radio-${id}`)?.checked === 'true'),
  ).toEqual(['one'])
})

test('a11y: `selectionRole` on a chip wins over the group\'s model and the standalone default', async () => {
  const app = await open('../../fixtures/chip.tsx', { clock: {} })
  // Outside a group a selectable chip is a checkbox…
  expect(app.count('role:checkbox[Lone checkbox]')).toBe(1)
  expect(app.count('role:radio[Lone checkbox]')).toBe(0)
  // …until it names its own role (with its `checked` state).
  expect(app.count('role:radio[Lone radio]')).toBe(1)
  expect(app.count('role:checkbox[Lone radio]')).toBe(0)
  expect(app.accessibility('id:chip-role-radio')?.checked).toBe('true')
  // Inside a single-select group an item inherits the radio…
  expect(app.count('role:radio[Inherited]')).toBe(1)
  // …unless it says otherwise: the chip's word beats the group's model.
  expect(app.count('role:checkbox[Override]')).toBe(1)
  expect(app.count('role:radio[Override]')).toBe(0)
})
