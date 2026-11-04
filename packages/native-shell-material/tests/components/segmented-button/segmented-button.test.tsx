/**
 * SegmentedButton — selection semantics, gating and the token tree's shape.
 *
 * The selected/unselected/disabled tiers and the label typescale are
 * DECLARED in `./tokens.ts`; their resolution is the token suite's contract
 * (`tests/foundation/component-tokens.test.tsx`, `token-node.test.tsx`,
 * `material-theme.test.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.test.tsx`, and an override reaching the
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
import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { segmentedButtonColors } from '../../../src/components/segmented-button'
import { SEGMENTED_BUTTON_TOKENS } from '../../../src/components/segmented-button/tokens'
import { hitSlopForTarget } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('single-select: pressing moves the selection to exactly one id', async () => {
  const app = await open('../../../../../playground/tests/fixtures/segmented-button.tsx', { clock: {} })
  expect(app.texts()).toContain('Plan: days')
  await app.press('id:seg-single-weeks')
  await app.waitFor('text:Plan: weeks')
  await app.press('id:seg-single-months')
  await app.waitFor('text:Plan: months')
})

test('multiple: presses toggle ids in and out of the value array', async () => {
  const app = await open('../../../../../playground/tests/fixtures/segmented-button.tsx', { clock: {} })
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

test('disabled: presses are swallowed and enabled siblings still report', async () => {
  const app = await open('../../../../../playground/tests/fixtures/segmented-button.tsx', { clock: {} })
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
  const app = await open('../../../../../playground/tests/fixtures/segmented-button.tsx', { clock: {} })
  // Icon slots with names draw on Canvas (unreadable by spanStyle) —
  // the contract check is that they render and presses still land.
  await app.press('id:seg-icon-night')
  await app.waitFor('text:View: night')
  await app.press('id:seg-icon-day')
  await app.waitFor('text:View: day')
})

test('presses: every group reports through onChange', async () => {
  const app = await open('../../../../../playground/tests/fixtures/segmented-button.tsx', { clock: {} })
  await app.press('id:seg-sm-weeks')
  await app.waitFor('text:Scale: weeks')
  await app.press('id:seg-sm-months')
  await app.waitFor('text:Scale: months')
})

test('token definitions: the spec rows are the override keys', () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern).
  const paths: string[] = []
  const leafKinds: Record<string, string> = {}
  const kind = (value: unknown): string =>
    typeof value === 'function'
      ? 'reference'
      : value !== null && typeof value === 'object' && 'derive' in value
        ? 'derive'
        : 'literal'
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object' && !('derive' in value)) {
        walk(value as Record<string, unknown>, [...prefix, key])
      }
      else {
        const path = prefix.concat(key).join('.')
        paths.push(path)
        leafKinds[path] = kind(value)
      }
    }
  }
  walk(SEGMENTED_BUTTON_TOKENS as Record<string, unknown>, [
    'comp',
    'outlinedSegmentedButton',
  ])
  // The hub's container/outline columns.
  for (const path of [
    'comp.outlinedSegmentedButton.container.height',
    'comp.outlinedSegmentedButton.container.shape',
    'comp.outlinedSegmentedButton.withIcon.icon.size',
    'comp.outlinedSegmentedButton.outline.color',
    'comp.outlinedSegmentedButton.outline.width',
  ]) {
    expect(paths).toContain(path)
  }
  // The five label-text columns AND the derived aggregate.
  for (const field of [
    'font',
    'size',
    'lineHeight',
    'tracking',
    'weight',
    'type',
  ]) {
    expect(paths).toContain(`comp.outlinedSegmentedButton.labelText.${field}`)
  }
  // The three interaction opacities and the focus-indicator rows.
  for (const state of ['hover', 'focus', 'pressed']) {
    expect(paths).toContain(`comp.outlinedSegmentedButton.${state}.stateLayer.opacity`)
  }
  for (const path of [
    'comp.outlinedSegmentedButton.focus.indicator.color',
    'comp.outlinedSegmentedButton.focus.indicator.thickness',
    'comp.outlinedSegmentedButton.focus.indicator.outline.offset',
  ]) {
    expect(paths).toContain(path)
  }
  // Selection rows: container/label/icon + the three interaction colors.
  for (const state of ['selected', 'unselected']) {
    for (const path of [
      `${state}.container.color`,
      `${state}.labelText.color`,
      `${state}.icon.color`,
      `${state}.hover.stateLayer.color`,
      `${state}.focus.labelText.color`,
      `${state}.pressed.icon.color`,
    ]) {
      expect(paths).toContain(`comp.outlinedSegmentedButton.${path}`)
    }
  }
  // The global disabled rows (color + opacity kept separate) and the androidx
  // disabled-container extension.
  for (const path of [
    'disabled.outline.color',
    'disabled.outline.opacity',
    'disabled.labelText.color',
    'disabled.labelText.opacity',
    'disabled.icon.color',
    'disabled.icon.opacity',
    'disabled.container.color',
  ]) {
    expect(paths).toContain(`comp.outlinedSegmentedButton.${path}`)
  }
  // Leaf kinds: sizes/opacities are literals, colors are role references,
  // the type aggregate and the smoke shape are derivations.
  expect(leafKinds['comp.outlinedSegmentedButton.container.height']).toBe('literal')
  expect(leafKinds['comp.outlinedSegmentedButton.container.shape']).toBe('derive')
  expect(leafKinds['comp.outlinedSegmentedButton.labelText.type']).toBe('derive')
  expect(leafKinds['comp.outlinedSegmentedButton.labelText.size']).toBe('reference')
  expect(leafKinds['comp.outlinedSegmentedButton.selected.container.color']).toBe('reference')
  expect(leafKinds['comp.outlinedSegmentedButton.unselected.container.color']).toBe('literal')
  expect(leafKinds['comp.outlinedSegmentedButton.disabled.labelText.opacity']).toBe('literal')
  // The legacy non-spec rows are gone.
  for (const path of [
    'comp.outlinedSegmentedButton.outlineWidth',
    'comp.outlinedSegmentedButton.divider',
    'comp.outlinedSegmentedButton.dividerWidth',
    'comp.outlinedSegmentedButton.selected.content',
  ]) {
    expect(paths).not.toContain(path)
  }
  // Values: the hub rows, field-wise.
  const def = SEGMENTED_BUTTON_TOKENS as Record<string, any>
  expect(def.container.height).toBe(40)
  expect(def.withIcon.icon.size).toBe(18)
  expect(def.outline.width).toBe(1)
  expect(def.unselected.container.color).toBeNull()
  expect(def.disabled.labelText.opacity).toBe(0.38)
  expect(def.disabled.outline.opacity).toBe(0.12)
  // The shape is the corner-full resolution (half the 40dp container).
  const tokens: ComponentTokenTree<SegmentedButtonTokenContract> = componentTokenTree(
    SEGMENTED_BUTTON_TOKENS,
    BASE,
    'outlinedSegmentedButton',
  )
  expect(tokens.container.shape()).toBe(20)
  // The focus-indicator numeric rows are sys nulls (no fabricated ring).
  expect(tokens.focus.indicator.thickness()).toBeNull()
  expect(tokens.focus.indicator.outline.offset()).toBeNull()
})

test('touch targets: the 40dp container lifts to 48 vertically (connected group — no horizontal slop)', () => {
  // The component applies this math to { top, bottom } only; a symmetric
  // slop would overlap the adjacent segment's target.
  expect(hitSlopForTarget(40, 40)).toBe(4)
})

test('platforms: android (native ripple) and web (ink) both render and press', async () => {
  const android = await open('../../../../../playground/tests/fixtures/segmented-button.tsx', { clock: {}, platform: 'android' })
  await android.press('id:seg-single-weeks')
  await android.waitFor('text:Plan: weeks')

  const web = await open('../../../../../playground/tests/fixtures/segmented-button.tsx', { clock: {}, platform: 'web' })
  await web.press('id:seg-single-months')
  await web.waitFor('text:Plan: months')
  await web.hover('id:seg-single-days') // hover state layer path must not throw
})
