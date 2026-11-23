/**
 * Chip — press/selection/delete behavior, the shape ladder and the shape
 * motion, plus the two pure geometry helpers.
 *
 * The four hub sets' color, typography and container rows are DECLARED in
 * `./tokens.ts` and consumed by `chipColors`/`chipContainer`; that declaration
 * IS the transcription, so nothing here replays `comp.*Chip.* → md.sys.* →
 * #hex`, flips the scheme to prove the label recolors, or inventories the
 * leaves. Resolution and the override path belong to the token suite
 * (`tests/foundation/component-tokens.spec.tsx`, `material-theme.spec.tsx`) and
 * the row ADDRESSES to the single global walk in
 * `tests/foundation/token-naming.spec.tsx` (which already enumerates all four
 * namespaces). Painted pixels stay with `tools/catalog-visual.mts`.
 *
 * What is left is what a declaration cannot answer: which press reports what,
 * the filter/input selection cycle, ✕ delete routing, disabled gating, the
 * androidx shape ladder's precedence, the fastSpatial shape transition, the
 * hit-slop math, the focus-indicator mapping and the two catalog demos.
 *
 * The BADGE has its own suite (`../badge/badge.spec.tsx`): both components
 * share the chip catalog screen (`packages/native-shell-material/tests/fixtures/chip.tsx`) but not a
 * token set.
 */

import type { ChipTokenTrees } from '../../../src/components/chip'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, extendSys, lightSys, materialRef, themeOf } from '../../../src'
import {
  CHIP_SHAPES,
  chipColors,
  chipContainer,
  chipCornerRadius,
  chipFocusIndicator,
  chipShape,
  chipShapeMotion,

} from '../../../src/components/chip'
import {
  ASSIST_CHIP_TOKEN_NAME,
  ASSIST_CHIP_TOKENS,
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
 * The four component-token trees (one registration namespace per hub set),
 * built from the definitions at the baseline scope — the same shape the
 * component binds through `useCompTokens`, but readable without a mounting
 * component so the shape math stays pure.
 */
const TREE = {
  assist: componentTokenTree(ASSIST_CHIP_TOKENS, BASE, ASSIST_CHIP_TOKEN_NAME),
  filter: componentTokenTree(FILTER_CHIP_TOKENS, BASE, FILTER_CHIP_TOKEN_NAME),
  input: componentTokenTree(INPUT_CHIP_TOKENS, BASE, INPUT_CHIP_TOKEN_NAME),
  suggestion: componentTokenTree(SUGGESTION_CHIP_TOKENS, BASE, SUGGESTION_CHIP_TOKEN_NAME),
}

/** The four `container.{shape,height}` rows (the shape resolver's input). */
const CONTAINER = {
  assist: chipContainer(TREE, 'assist'),
  filter: chipContainer(TREE, 'filter'),
  input: chipContainer(TREE, 'input'),
  suggestion: chipContainer(TREE, 'suggestion'),
}

/** The baseline reading scope (the token readers take a BaseTheme). */
const MD = themeOf(BASE)

/** `chipShape` bound to the baseline reading scope and the variant's row. */
function shapeOf(state: Omit<Parameters<typeof chipShape>[1], 'md'>) {
  return chipShape(MD, state, CONTAINER[(state.variant ?? 'assist') as keyof typeof CONTAINER])
}

test('press cycle: assist and suggestion chips report every press (the controls report before any gating test)', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  expect(app.texts()).toContain('assist: taps 0')
  expect(app.texts()).toContain('suggestion: taps 0')
  await app.press('id:chip-assist')
  await app.waitFor('text:assist: taps 1')
  await app.press('id:chip-assist')
  await app.waitFor('text:assist: taps 2')
  await app.press('id:chip-suggestion')
  await app.waitFor('text:suggestion: taps 1')
})

test('filter chip: presses toggle the selection (bare and name-icon rows)', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  expect(app.texts()).toContain('filter: selected false')
  await app.press('id:chip-filter')
  await app.waitFor('text:filter: selected true')
  await app.press('id:chip-filter')
  await app.waitFor('text:filter: selected false')
  // The name-icon filter shares the toggle (its leading slot swaps to the
  // check while selected — that swap is an Animated value the headless API
  // cannot read and a Canvas glyph no span records).
  await app.press('id:chip-filter-icon')
  await app.waitFor('text:filter-icon: selected true')
  await app.press('id:chip-filter-icon')
  await app.waitFor('text:filter-icon: selected false')
})

test('input chip delete: the ✕ fires onDelete WITHOUT the chip\'s onPress (innermost pressable wins)', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  expect(app.texts()).toContain('input: taps 0 · removed 0')
  // The chip body reports its own press…
  await app.press('id:chip-input')
  await app.waitFor('text:input: taps 1 · removed 0')
  // …the ✕ reports ONLY onDelete (the fx-chip contract).
  await app.press('id:chip-input-delete')
  await app.waitFor('text:input: taps 1 · removed 1')
  await app.press('id:chip-input-delete')
  await app.waitFor('text:input: taps 1 · removed 2')
})

test('a11y: selectable chips are checkboxes; remove-only is one button; two actions are two elements', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  // Filter and input are the selectable sets → checkbox, not button/pressed.
  expect(app.shows('role:checkbox[Filter]')).toBe(true)
  expect(app.shows('role:checkbox[Wifi]')).toBe(true)
  expect(app.shows('role:checkbox[ada@example.com]')).toBe(true)
  // A disabled selected filter is still a checkbox, unavailable.
  expect(app.shows('role:checkbox[Off filter]')).toBe(true)
  expect(app.enabled('id:chip-off-filter')).toBe(false)
  // Assist and suggestion are plain action buttons.
  expect(app.shows('role:button[Assist]')).toBe(true)
  expect(app.shows('role:button[Suggestion]')).toBe(true)
  // Two actions: the body checkbox and a separate "Remove {content}" button.
  expect(app.count('role:checkbox[ada@example.com]')).toBe(1)
  expect(app.count('role:button[Remove ada@example.com]')).toBe(1)
  // Remove-only: the whole chip is the one button named Remove {content};
  // the visual ✕ has no button role of its own.
  expect(app.count('role:button[Remove only@example.com]')).toBe(1)
  await app.press('id:chip-input-only')
  await app.waitFor('text:input: taps 0 · removed 1')
})

test('disabled chips reject presses across the sets (including the disabled ✕)', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  for (const id of [
    'chip-off-assist',
    'chip-off-filter',
    'chip-off-input',
    'chip-off-input-delete',
  ]) {
    expect(app.enabled(id)).toBe(false)
    await expect(() => app.press(`id:${id}`)).rejects.toThrow()
  }
  // The counters never moved (the disabled input's delete bumps by 1000 —
  // a leak would be unmistakable).
  expect(app.texts()).toContain('input: taps 0 · removed 0')
})

test('input avatar: the with-avatar slot takes precedence over the icon and the icon slot still works', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/chip.tsx', { clock: {}, platform: 'macos' })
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
  const app = await open('./tests/fixtures/chip.tsx', { clock: {}, platform: 'macos' })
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
  const app = await open('./tests/fixtures/chip.tsx', { clock: {}, platform: 'macos' })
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

test('platform branches: android (native ripple) and web (ink) press, delete and hover without error', async () => {
  const android = await open('./tests/fixtures/chip.tsx', { clock: {}, platform: 'android' })
  await android.press('id:chip-filter')
  await android.waitFor('text:filter: selected true')
  await android.press('id:chip-input-delete')
  await android.waitFor('text:input: taps 0 · removed 1')

  const web = await open('./tests/fixtures/chip.tsx', { clock: {}, platform: 'web' })
  await web.press('id:chip-assist')
  await web.waitFor('text:assist: taps 1')
  await web.press('id:chip-input-delete')
  await web.waitFor('text:input: taps 0 · removed 1')
  // The hover paths (state layers + ink origin tracking) must not throw.
  await web.hover('id:chip-assist')
  await web.hover('id:chip-filter')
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

test('shape resolver: only filter/input take a ladder; assist/suggestion ignore the shapes prop', () => {
  // androidx gives only FilterChip/ElevatedFilterChip/InputChip a shapes
  // overload; assist/suggestion keep the container's static corner.
  const plain = shapeOf({ variant: 'filter' })
  expect(plain.morph).toBe(false)
  const plainSelected = shapeOf({ variant: 'filter', selected: true })
  expect(plainSelected.morph).toBe(false)
  // The ladder is ignored: the same corner as with no shapes at all.
  const assist = shapeOf({ variant: 'assist', selected: true, shapes: CHIP_SHAPES })
  expect(assist.morph).toBe(false)
  expect(assist.corner).toBe(shapeOf({ variant: 'assist', selected: true }).corner)
  const suggestion = shapeOf({ variant: 'suggestion', selected: true, shapes: CHIP_SHAPES })
  expect(suggestion.morph).toBe(false)
  expect(suggestion.corner).toBe(shapeOf({ variant: 'suggestion', selected: true }).corner)
  // Elevated filter is still the filter variant and morphs; input morphs too.
  expect(shapeOf({ variant: 'filter', selected: true, shapes: CHIP_SHAPES }).morph).toBe(true)
  expect(shapeOf({ variant: 'input', selected: true, shapes: CHIP_SHAPES }).morph).toBe(true)
})

test('shape motion: borderRadius joins the SHAPE transition on fastSpatial; reduced motion zeroes it', () => {
  const morph = chipShapeMotion({ md: MD, variant: 'filter', shapes: CHIP_SHAPES })
  expect(morph.transitionProperty).toContain('borderRadius')
  expect(morph.transitionDuration).toBe(
    springTransition(spring('fastSpatial'), bezier('standard')).transitionDuration,
  )
  expect(morph.transitionTimingFunction).toBe(
    springTransition(spring('fastSpatial'), bezier('standard')).transitionTimingFunction,
  )
  expect(morph.transitionDuration).not.toBe(
    springTransition(spring('fastEffects'), bezier('standard')).transitionDuration,
  )
  const reduced = chipShapeMotion({
    md: MD,
    variant: 'filter',
    shapes: CHIP_SHAPES,
    reducedMotion: true,
  })
  expect(reduced.transitionDuration).toBe(0)
  // The default path is unchanged: no shape property, fastEffects timing.
  const plain = chipShapeMotion({ md: MD, variant: 'filter' })
  expect(plain.transitionProperty).not.toContain('borderRadius')
  expect(plain.transitionDuration).toBe(
    springTransition(spring('fastEffects'), bezier('standard')).transitionDuration,
  )
})

test('corner morph fixture: real filter/input chips report the target ladder on presses', async () => {
  const app = await open('./tests/fixtures/chip.tsx', { clock: {} })
  expect(app.texts()).toContain('morph-filter: unselected radius 12')
  await app.press('id:chip-morph-filter')
  await app.waitFor('text:morph-filter: selected radius 16')
  await app.press('id:chip-morph-filter')
  await app.waitFor('text:morph-filter: unselected radius 12')
  expect(app.texts()).toContain('morph-input: unselected radius 12')
  await app.press('id:chip-morph-input')
  await app.waitFor('text:morph-input: selected radius 16')
})

test('hit slop: a 32dp chip lifts +8 and the 18dp ✕ lifts to the hub\'s 48dp target (+15)', () => {
  expect(hitSlopForTarget(32, 32)).toBe(8)
  expect(hitSlopForTarget(18, 18, 48)).toBe(15)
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

test('focus indicator: the hub\'s 3dp / 2dp ring reaches every set\'s rows; an assigned row wins and a null one draws none', () => {
  // The rows resolve the hub's focus indicator (3dp thick, 2dp outside); the
  // color stays the set's own secondary indicator row.
  const specRing = (variant: 'assist' | 'filter' | 'input' | 'suggestion') => ({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: TREE[variant].focus.indicator.color(),
    outlineStyle: 'solid' as const,
  })
  expect(chipFocusIndicator(TREE, 'assist')).toEqual(specRing('assist'))
  expect(chipFocusIndicator(TREE, 'filter')).toEqual(specRing('filter'))
  expect(chipFocusIndicator(TREE, 'input')).toEqual(specRing('input'))
  expect(chipFocusIndicator(TREE, 'suggestion')).toEqual(specRing('suggestion'))

  // A theme assignment at the published rows is CONSUMED: nsh's outline is
  // the native channel for a line OUTSIDE the chip's own outline row (a
  // borderWidth would replace it), so the ring never eats the container.
  const ring = (thickness: number | null, offset: number | null, color: string) => ({
    thickness: () => thickness,
    outline: {
      offset: () => offset,
    },
    color: () => color,
  })
  const stub = (assist: unknown, filter: unknown) =>
    ({
      assist: {
        focus: { indicator: assist },
      },
      filter: {
        focus: { indicator: filter },
      },
    }) as ChipTokenTrees
  expect(chipFocusIndicator(stub(ring(5, 4, '#6750a4'), ring(4, 1, '#ff0000')), 'assist')).toEqual({
    outlineWidth: 5,
    outlineOffset: 4,
    outlineColor: '#6750a4',
    outlineStyle: 'solid',
  })
  // Each set reads its OWN focus.indicator rows (a filter override must not
  // leak into the assist chip).
  expect(chipFocusIndicator(stub(ring(5, 4, '#6750a4'), ring(4, 1, '#ff0000')), 'filter')).toEqual({
    outlineWidth: 4,
    outlineOffset: 1,
    outlineColor: '#ff0000',
    outlineStyle: 'solid',
  })
  // A null row draws no ring (the theme's off switch).
  expect(chipFocusIndicator(stub(ring(null, 2, '#6750a4'), ring(3, null, '#ff0000')), 'assist')).toEqual({})
  expect(chipFocusIndicator(stub(ring(null, 2, '#6750a4'), ring(3, null, '#ff0000')), 'filter')).toEqual({})
})

test('chipCornerRadius maps the corner row it is handed (a "full" corner is height / 2)', () => {
  const rounder = themeOf(createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, {
      shape: {
        corner: { small: 11 },
      },
    }),
  }))
  // The caller's theme is the one read — not a module-level baseline.
  expect(chipCornerRadius(rounder, 'small', 32)).toBe(11)
})
