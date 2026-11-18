/**
 * SegmentedButton — selection semantics, gating and the token tree's shape.
 *
 * The selected/unselected/disabled tiers and the label typescale are
 * DECLARED in `./tokens.ts`; their resolution is the token suite's contract
 * (`tests/foundation/component-tokens.spec.tsx`, `token-node.spec.tsx`,
 * `material-theme.spec.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.spec.tsx`, and an override reaching the
 * real segment is that same core's own test — so this suite no longer
 * replays `comp.outlinedSegmentedButton.* → md.sys.* → #hex` through label
 * spans or `segmentedButtonColors` fixture probes.
 *
 * What is left is what a declaration cannot answer: single- and multi-select
 * through `onChange`, disabled gating (enabled siblings keep reporting), the
 * icon contract, the unselected-container null row (a pure-data read, no
 * theme), the hub geometry/state rows' presence, the touch-target math and
 * the platform press-feedback branches.
 */

import type { SegmentedButtonTokenContract } from '../../../src/components/segmented-button/tokens'

import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { equalSegmentWidth, reservedSegmentWidth, segmentedButtonColors } from '../../../src/components/segmented-button'
import { SEGMENTED_BUTTON_TOKENS } from '../../../src/components/segmented-button/tokens'
import { hitSlopForTarget } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('single-select: pressing moves the selection to exactly one id', async () => {
  const app = await open('./tests/fixtures/segmented-button.tsx', { clock: {} })
  expect(app.texts()).toContain('Plan: days')
  await app.press('id:seg-single-weeks')
  await app.waitFor('text:Plan: weeks')
  await app.press('id:seg-single-months')
  await app.waitFor('text:Plan: months')
})

test('multiple: presses toggle ids in and out of the value array', async () => {
  const app = await open('./tests/fixtures/segmented-button.tsx', { clock: {} })
  expect(app.texts()).toContain('Filters: 0')
  await app.press('id:seg-multi-low')
  await app.waitFor('text:Filters: 1')
  await app.press('id:seg-multi-mid')
  await app.waitFor('text:Filters: 2')
  // Toggling a selected segment off.
  await app.press('id:seg-multi-low')
  await app.waitFor('text:Filters: 1')
})

test('segmented button tokens: the unselected container color row is null (pure data)', () => {
  // The definition's null default. The defaults' public type is the
  // CONTRACT, so a nested group can also be a whole reference/derive —
  // narrow to the inline defaults we wrote (the card.test precedent).
  const unselected = SEGMENTED_BUTTON_TOKENS.unselected as {
    container: { color: string | null }
  }
  expect(unselected.container.color).toBeNull()
  // …and the leaves over a theme-less tree. Only the LITERAL leaves are read
  // here: any role reference or derive() needs a mounted app (no scope has a
  // value outside one), and the themed values are the declaration's, resolved
  // by the token suite.
  const tokens: ComponentTokenTree<SegmentedButtonTokenContract> = componentTokenTree(
    SEGMENTED_BUTTON_TOKENS,
    BASE,
    'outlinedSegmentedButton',
  )
  expect(tokens.unselected.container.color()).toBeNull()
  const colors = segmentedButtonColors({}, tokens)
  expect(colors.container).toBeNull()
  // The disabled container is the androidx extension: a ROLE reference, not a
  // null literal (unselected disables still paint no fill, via the resolver).
  expect(segmentedButtonColors({ disabled: true }, tokens).container).toBeNull()
  expect(colors.labelOpacity).toBe(1)
})

test('role contract: single-select is a radiogroup of radios, multi-select a group of checkboxes', async () => {
  // Hub labeling: "Single-select segmented buttons behave like radio buttons
  // … The label is Radiogroup" / "Multi-select buttons behave like checkboxes
  // … The role for the multi-select segmented button is Checkbox".
  const app = await open('./tests/fixtures/segmented-button.tsx', { platform: 'web', clock: {} })
  expect(app.count('role:radiogroup[Plan]')).toBe(1)
  expect(app.count('id:seg-single >> role:radio[Days]')).toBe(1)
  expect(app.count('id:seg-single >> role:checkbox')).toBe(0)
  expect(app.count('role:group[Filters]')).toBe(1)
  expect(app.count('id:seg-multi >> role:checkbox[Low]')).toBe(1)
  expect(app.count('id:seg-multi >> role:radio')).toBe(0)
  // The radios are still activatable by their a11y name.
  await app.press('id:seg-single >> role:radio[Weeks]')
  await app.waitFor('text:Plan: weeks')
})

test('icon-only segments carry the action label as their name', async () => {
  // Hub: "If the segmented button displays icons without label text, the
  // accessibility label describes the action that the button is expressing".
  const app = await open('./tests/fixtures/segmented-button.tsx', { clock: {} })
  expect(app.count('role:radio[Light theme]')).toBe(1)
  expect(app.count('role:radio[Dark theme]')).toBe(1)
  await app.press('role:radio[Dark theme]')
  await app.waitFor('text:Theme: dark')
})

test('disabled: presses are swallowed and enabled siblings still report', async () => {
  const app = await open('./tests/fixtures/segmented-button.tsx', { clock: {} })
  expect(app.enabled('id:seg-disabled-days')).toBe(false)
  await expect(() => app.press('id:seg-disabled-days')).rejects.toThrow()
  expect(app.texts()).toContain('Pick: days')
  expect(app.texts()).toContain('Taps: 0')
  // Enabled segments still report.
  await app.press('id:seg-disabled-weeks')
  await app.waitFor('text:Pick: weeks')
  await app.waitFor('text:Taps: 1')
})

test('icon contract: named icons render (Canvas) and the group stays pressable', async () => {
  const app = await open('./tests/fixtures/segmented-button.tsx', { clock: {} })
  // Icon slots with names draw on Canvas (unreadable by spanStyle) —
  // the contract check is that they render and presses still land.
  await app.press('id:seg-icon-night')
  await app.waitFor('text:View: night')
  await app.press('id:seg-icon-day')
  await app.waitFor('text:View: day')
})

test('presses: every group reports through onChange', async () => {
  const app = await open('./tests/fixtures/segmented-button.tsx', { clock: {} })
  await app.press('id:seg-sm-weeks')
  await app.waitFor('text:Scale: weeks')
  await app.press('id:seg-sm-months')
  await app.waitFor('text:Scale: months')
})

test('touch targets: the 40dp container lifts to 48 vertically (connected group — no horizontal slop)', () => {
  // The component applies this math to { top, bottom } only; a symmetric
  // slop would overlap the adjacent segment's target. The 1dp outline is
  // inside the 40dp frame, so the slop is taken from the 38dp inner box.
  expect(hitSlopForTarget(40, 40)).toBe(4)
  expect(hitSlopForTarget(38, 38)).toBe(5)
})

test('segment widths: the check slot is reserved and every segment shares the widest', () => {
  // Unselected label-only content grows by the 18dp check and the 8dp gap,
  // so selecting it does not change the reserved width. The floor is 58.
  expect(reservedSegmentWidth(50, false, true, 18)).toBe(76)
  expect(reservedSegmentWidth(76, true, true, 18)).toBe(76)
  expect(reservedSegmentWidth(20, false, true, 18)).toBe(58)
  expect(equalSegmentWidth([76, 88, 76], 3)).toBe(88)
  expect(equalSegmentWidth([76], 3)).toBeUndefined()
})

test('platforms: android (native ripple) and web (ink) both render and press', async () => {
  const android = await open('./tests/fixtures/segmented-button.tsx', { clock: {}, platform: 'android' })
  await android.press('id:seg-single-weeks')
  await android.waitFor('text:Plan: weeks')

  const web = await open('./tests/fixtures/segmented-button.tsx', { clock: {}, platform: 'web' })
  await web.press('id:seg-single-months')
  await web.waitFor('text:Plan: months')
  await web.hover('id:seg-single-days') // hover state layer path must not throw
})
