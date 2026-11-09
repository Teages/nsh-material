/**
 * SplitButton — the menu cycle, press reporting and gating.
 *
 * Every color row (variant content/container/outline, the disabled pair) is
 * DECLARED in `./tokens.ts` / the re-used `md.comp.button.*` set; their
 * resolution is the token suite's contract (`tests/foundation/
 * component-tokens.spec.tsx`, `token-node.spec.tsx`,
 * `material-theme.spec.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.spec.tsx`, and overrides are that same
 * core's — so nothing here replays `comp.splitButton.* → md.sys.* → #hex`
 * through fixture probes or the per-size typescale through label spans.
 *
 * What is left is what a declaration cannot answer: the action press count,
 * the attached menu (open → select closes + reports → toggle closes),
 * disabled gating on both segments, the leading-icon / icon-only branches,
 * the platform press-feedback branches, the hub size-set geometry read
 * through the shape scale (`cornerRadius`), the touch-target math and the
 * androidx corner-morph spring.
 */

import type { CornerToken } from '../../../src/foundation/token/keys'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { BUTTON_TOKENS } from '../../../src/components/button/tokens'
import { SPLIT_BUTTON_TOKENS } from '../../../src/components/split-button/tokens'
import { hitSlopForTarget, springTransition } from '../../../src/foundation/style'
import { bezier, cornerRadius, spring } from '../../../src/foundation/theme/static'

test('variants: every leading action reports its press', async () => {
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {} })
  for (const id of [
    'filled',
    'tonal',
    'elevated',
    'outlined',
  ]) {
    // Each variant's leading segment (real `<testID>-action` row) counts
    // its own presses; its content/container colors are the declaration's.
    await app.press(`id:sb-${id}-action`)
    await app.waitFor(`text:${id}:1`)
  }
})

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
  // `tools/catalog-visual.mts`'s).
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

test('menu: action press, open, select closes + reports, toggle closes', async () => {
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {} })
  // The trailing toggle's fixed accessibility label (hub a11y: label the
  // button to clearly indicate that there are more options).
  expect(app.shows('label:More options')).toBe(true)
  await app.press('id:sb-filled-action')
  await app.waitFor('text:filled:1')
  // The trailing toggle opens the attached menu.
  await app.press('id:sb-filled-menu')
  await app.waitFor('id:sb-filled-panel')
  await app.waitFor('text:Save as draft')
  // Selecting an item closes the menu and reports the pick.
  await app.press('id:sb-filled-item-offline')
  await app.waitFor('text:Pick: offline')
  await app.waitFor('id:sb-filled-panel', { state: 'gone' })
  // The toggle opens and closes it again cleanly.
  await app.press('id:sb-filled-menu')
  await app.waitFor('id:sb-filled-panel')
  await app.press('id:sb-filled-menu')
  await app.waitFor('id:sb-filled-panel', { state: 'gone' })
  expect(app.texts()).toContain('filled:1')
  expect(app.texts()).toContain('Pick: offline')
})

test('custom panel: a group (not a menu), caller-focused first control, and Escape/outside/its own close dismiss', async () => {
  // The keyboard focus needs a desktop platform (the headless phone has no
  // View keyboard focus).
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {}, platform: 'macos' })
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

test('default menu role + focus: the panel announces a menu and the first row takes the keyboard focus', async () => {
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:sb-filled-menu')
  await app.waitFor('id:sb-filled-panel')
  // The default list keeps the menu role and the open-focus pass (the menu
  // suites' contract, exercised through the split button's anchored surface).
  expect(app.count('role:menu')).toBe(1)
  await app.keyboard.press('enter')
  await app.waitFor('text:Pick: draft')
  await app.waitFor('id:sb-filled-panel', { state: 'gone' })
})

test('menu trigger a11y: the label ties the extra choices to the action and press by name opens the menu', async () => {
  // split-button/accessibility.md: the trailing label "should indicate that it
  // provides additional choices related to the action of the main button",
  // such as "More watch options"; the default stays "More options".
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {} })
  expect(app.shows('label:More options')).toBe(true)
  expect(app.shows('label:More save options')).toBe(true)
  await app.press('label:More save options')
  await app.waitFor('id:sb-icononly-panel')
  await app.press('label:More save options')
  await app.waitFor('id:sb-icononly-panel', { state: 'gone' })
})

test('menu rows: a disabled entry is shown, not selectable, and the menu stays open', async () => {
  // menus/guidelines.md: an item that only works under specific conditions
  // "should appear disabled rather than be removed"; menus/accessibility.md:
  // "Disabled menu items can receive focus but aren't selectable."
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {} })
  await app.press('id:sb-filled-menu')
  await app.waitFor('id:sb-filled-panel')
  expect(app.enabled('id:sb-filled-item-locked')).toBe(false)
  await expect(() => app.press('id:sb-filled-item-locked')).rejects.toThrow()
  // The panel is still up and the enabled rows still report.
  await app.waitFor('text:Save locked copy')
  await app.press('id:sb-filled-item-offline')
  await app.waitFor('text:Pick: offline')
})

test('disabled: both segments reject presses and nothing reports', async () => {
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {} })
  await expect(() => app.press('id:sb-disabled-action')).rejects.toThrow()
  await expect(() => app.press('id:sb-disabled-menu')).rejects.toThrow()
  expect(app.enabled('id:sb-disabled-action')).toBe(false)
  expect(app.texts()).toContain('disabled:0')
  expect(app.texts()).toContain('Pick: none')
})

test('icon contract: a named leading icon renders and the action stays pressable', async () => {
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {} })
  await app.press('id:sb-icon-action')
  await app.waitFor('text:1')
})

test('icon-only: the label-less leading action reports presses and keeps the menu arm', async () => {
  // Label omitted, icon kept (hub anatomy: the leading button is "icon, label
  // text, or both"); the caller's `actionAccessibilityLabel` names the action.
  const app = await open('./tests/fixtures/split-button.tsx', { clock: {} })
  // The component renders only suffixed ids (`<testID>-action` etc. — the
  // wrapper View takes no testID), so probe the leading segment.
  expect(app.shows('id:sb-icononly-action')).toBe(true)
  expect(app.shows('label:Save document')).toBe(true)
  // The icon-only action reports like any leading action.
  await app.press('id:sb-icononly-action')
  await app.waitFor('text:icon-only:1')
  // The trailing chevron arm opens the attached menu unchanged.
  await app.press('id:sb-icononly-menu')
  await app.waitFor('id:sb-icononly-panel')
  await app.press('id:sb-icononly-item-draft')
  await app.waitFor('id:sb-icononly-panel', { state: 'gone' })
})

test('platform branches: android (native ripple) and web (ink) render, press and open the menu', async () => {
  const android = await open('./tests/fixtures/split-button.tsx', { clock: {}, platform: 'android' })
  await android.press('id:sb-filled-action')
  await android.waitFor('text:filled:1')
  await android.press('id:sb-filled-menu')
  await android.waitFor('id:sb-filled-panel')

  const web = await open('./tests/fixtures/split-button.tsx', { clock: {}, platform: 'web' })
  await web.press('id:sb-filled-action')
  await web.waitFor('text:filled:1')
  await web.hover('id:sb-filled-action') // hover state layer path must not throw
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
