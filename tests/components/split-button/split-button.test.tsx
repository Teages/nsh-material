/**
 * SplitButton — the menu cycle, press reporting and gating.
 *
 * Every color row (variant content/container/outline, the disabled pair) is
 * DECLARED in `./tokens.ts` / the re-used `md.comp.button.*` set; their
 * resolution is the token suite's contract (`tests/foundation/
 * component-tokens.test.tsx`, `token-node.test.tsx`,
 * `material-theme.test.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.test.tsx`, and overrides are that same
 * core's — so nothing here replays `comp.splitButton.* → md.sys.* → #hex`
 * through fixture probes or the per-size typescale through label spans.
 *
 * What is left is what a declaration cannot answer: the caller-owned custom
 * panel (a JSX slot with its own initial-focus pass and its dismiss paths),
 * the custom trailing-toggle name, the hub size-set geometry read through the
 * shape scale (`cornerRadius`), the touch-target math and the androidx corner
 * morph spring. The prop combinations (press routing, the menu cycle and its
 * disabled row, the disabled gate on both segments, the leading-icon and
 * icon-only branches, the platform press branches) are
 * `./split-button-playground.test.tsx`'s.
 */

import type { CornerToken } from '../../../src/foundation/token/keys'

import { expect, open, test } from 'nsh/test'
import { BUTTON_TOKENS } from '../../../src/components/button/tokens'
import { SPLIT_BUTTON_TOKENS } from '../../../src/components/split-button/tokens'
import { hitSlopForTarget, springTransition } from '../../../src/foundation/style'
import { bezier, cornerRadius, spring } from '../../../src/foundation/theme/static'

test('geometry: the token definitions pin the hub size sets (heights, trailing toggle, corners)', () => {
  const sets = SPLIT_BUTTON_TOKENS as Record<
    string,
    {
      container: { height: number, shape: CornerToken | 'full' }
      betweenSpace: number
      innerCorner: {
        cornerSize: CornerToken
        hovered: { cornerSize: CornerToken }
        pressed: { cornerSize: CornerToken }
      }
      outerCorner?: { cornerSize: number }
      leadingButton: { leadingSpace: number, trailingSpace: number }
      trailingButton: {
        icon: { size: number }
        leadingSpace: number
        trailingSpace: number
        innerCorner: { selected: { cornerSize: number } }
      }
    }
  >
  // Heights 32/40/56/96/136; the 2dp between-space of the hub layout is
  // consumed as the real row gap (painted/measured evidence is
  // `tools/screenshots/`'s).
  expect(sets.xsmall.container.height).toBe(32)
  expect(sets.small.container.height).toBe(40)
  expect(sets.medium.container.height).toBe(56)
  expect(sets.large.container.height).toBe(96)
  expect(sets.xlarge.container.height).toBe(136)
  for (const key of Object.keys(sets)) expect(sets[key].betweenSpace).toBe(2)
  // Trailing toggle width = leading space + icon + trailing space:
  // 48/48/56/96/136 (equals the height for md and above).
  const trailingWidth = (key: string) =>
    sets[key].trailingButton.leadingSpace
    + sets[key].trailingButton.icon.size
    + sets[key].trailingButton.trailingSpace
  expect(trailingWidth('xsmall')).toBe(48)
  expect(trailingWidth('small')).toBe(48)
  expect(trailingWidth('medium')).toBe(56)
  expect(trailingWidth('large')).toBe(96)
  expect(trailingWidth('xlarge')).toBe(136)
  // Inner-corner tokens (hub Measurements: 4dp rest at XS/S/M, 8dp L,
  // 12dp XL) resolve through the shape scale; the selected trailing
  // corner goes full (half the height) on every size.
  expect(cornerRadius(sets.medium.innerCorner.cornerSize, 56)).toBe(4)
  expect(cornerRadius(sets.medium.innerCorner.pressed.cornerSize, 56)).toBe(12)
  expect(cornerRadius(sets.small.innerCorner.hovered.cornerSize, 40)).toBe(12)
  expect(cornerRadius(sets.large.innerCorner.cornerSize, 96)).toBe(8)
  expect(cornerRadius(sets.xlarge.innerCorner.cornerSize, 136)).toBe(12)
  expect(cornerRadius(sets.large.innerCorner.pressed.cornerSize, 96)).toBe(20)
  for (const key of Object.keys(sets)) {
    expect(sets[key].trailingButton.innerCorner.selected.cornerSize).toBe(
      sets[key].container.height / 2,
    )
  }
  // Outer corners stay the full pill in every state (50 percent): the four
  // sets without an explicit outer-corner row use container.shape
  // (md.sys.shape.corner.full), xsmall consumes its own 50-percent row.
  for (const key of Object.keys(sets)) {
    const shape = sets[key].outerCorner?.cornerSize ?? cornerRadius(sets[key].container.shape, sets[key].container.height)
    expect(shape).toBe(sets[key].container.height / 2)
  }
  expect(sets.xsmall.outerCorner?.cornerSize).toBe(16)
  for (const key of ['small', 'medium', 'large', 'xlarge']) {
    expect('outerCorner' in sets[key]).toBe(false)
  }
})

test('touch targets: hitSlop lifts the sub-48dp segments to the 48dp minimum', () => {
  expect(hitSlopForTarget(32, 32)).toBe(8) // xs leading, by height
  expect(hitSlopForTarget(40, 40)).toBe(4) // sm leading
  expect(hitSlopForTarget(48, 40)).toBe(4) // sm trailing toggle (48x40)
  expect(hitSlopForTarget(56, 56)).toBe(undefined) // md+
})

test('custom panel: a group (not a menu), caller-focused first control, and Escape/outside/its own close dismiss', async () => {
  // The keyboard focus needs a desktop platform (the headless phone has no
  // View keyboard focus).
  const app = await open('../../fixtures/split-button.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:sb-panel-menu')
  await app.waitFor('id:sb-panel-panel')
  expect(app.shows('id:sb-panel-custom')).toBe(true)
  expect(app.texts()).toContain('Share with a card')
  // The built-in MenuItem list is replaced (items omitted on this row).
  expect(app.shows('id:sb-panel-item-draft')).toBe(false)
  // A custom panel is a GROUP, not a menu: AT must not expect menuitems.
  expect(app.count('role:menu')).toBe(0)
  // The CALLER focuses its first control when the panel mounts.
  await app.waitFor('text:panel-focus:yes')
  // Keyboard-reachable: Enter activates the focused panel action, which
  // closes through the menu's own dismissal path.
  await app.keyboard.press('enter')
  await app.waitFor('id:sb-panel-panel', { state: 'gone' })
  // Reopen: the panel control is focused again; Escape dismisses from it.
  await app.press('id:sb-panel-menu')
  await app.waitFor('id:sb-panel-panel')
  await app.waitFor('text:panel-focus:yes')
  await app.keyboard.press('escape')
  await app.waitFor('id:sb-panel-panel', { state: 'gone' })
  // Reopen: an outside press dismisses the anchored surface too.
  await app.press('id:sb-panel-menu')
  await app.waitFor('id:sb-panel-panel')
  await app.press('id:sb-filled-action')
  await app.waitFor('id:sb-panel-panel', { state: 'gone' })
})

test('menu trigger a11y: the label ties the extra choices to the action and press by name opens the menu', async () => {
  // split-button/accessibility.md: the trailing label "should indicate that it
  // provides additional choices related to the action of the main button",
  // such as "More watch options"; the default stays "More options".
  const app = await open('../../fixtures/split-button.tsx', { clock: {} })
  expect(app.shows('label:More options')).toBe(true)
  expect(app.shows('label:More save options')).toBe(true)
  await app.press('label:More save options')
  await app.waitFor('id:sb-icononly-panel')
  await app.press('label:More save options')
  await app.waitFor('id:sb-icononly-panel', { state: 'gone' })
})

test('motion: the corner morph rides the androidx DefaultEffects spring (hub silent)', () => {
  // androidx SplitButton.kt defaultAnimationSpec; the hub's split-button sets
  // publish no motion row. Its CSS approximation via springTransition is
  // critically damped (~150ms, no overshoot control point).
  const morph = springTransition(spring('defaultEffects'), bezier('standard'))
  expect(morph.transitionDuration).toBeGreaterThanOrEqual(100)
  expect(morph.transitionDuration).toBeLessThanOrEqual(200)
  expect(morph.transitionTimingFunction).not.toContain('1.') // ζ ≥ 1: no overshoot fold
})

test('colors: the state-layer and elevation rows are the Button family\'s', () => {
  // The hub's split-button Color section reuses md.comp.button.* verbatim.
  const buttonDefaults = BUTTON_TOKENS as Record<string, any>
  expect(typeof buttonDefaults.elevated.container.elevation).toBe('function')
  expect(buttonDefaults.outlined.container.color).toBeNull()
})
