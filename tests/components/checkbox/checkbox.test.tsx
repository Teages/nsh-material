/**
 * Checkbox — the token-definition shape pins and the drawn mark's geometry.
 *
 * The per-state colors are DECLARED in `./tokens.ts`; their resolution is
 * the token suite's contract (`tests/foundation/component-tokens.test.tsx`,
 * `token-node.test.tsx`, `material-theme.test.tsx`), the row ADDRESSES are
 * guarded once, globally, by `tests/foundation/token-naming.test.tsx`, and a
 * scoped/theme override is the token core's own test — so this suite does not
 * replay `comp.checkbox.* → md.sys.* → #hex` (a Checkbox renders no text of
 * its own: the mark is a Canvas icon and the box/host are Views, so those
 * probes never proved more than the resolver).
 *
 * The prop combinations — the boolean/mixed press cycle, disabled gating on
 * all three selection states, the label as the row's target, the rounded-mark
 * branch and the platform press branches — are
 * `./checkbox-playground.test.tsx`'s. What is left here is what a declaration
 * cannot answer either: the token-definition shape pins (pure data, no theme
 * read), the state-layer resolver's rows, and the rounded-stroke treatment and
 * `checkmarkPath` geometry. Painted pixels are `tools/screenshots/`'s to show, not
 * asserted.
 */

import { expect, test } from 'nsh/test'

import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  CHECKBOX_ROUNDED_STROKES,
  checkboxColors,
  checkmarkPath,
} from '../../../src/components/checkbox'
import { CHECKBOX_TOKENS } from '../../../src/components/checkbox/tokens'
import { STATE_LAYER_OPACITY } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/**
 * baseline data (src/foundation/theme/tokens/color.ts) light values the
 * remaining resolver reads below pin to (spanStyle reports `#rrggbbaa`; the
 * baseline data stores 6-digit hex the engine normalizes).
 */
const LIGHT = {
  primary: '#6750a4ff',
  onSurface: '#1d1b20ff',
}

test('token shapes: no mixed group, error sets carry no disabled rows, disabled rows no layers', () => {
  // Mixed renders through the SELECTED rows (androidx boxColor/borderColor/
  // checkmarkColor share the checked rows for Indeterminate), so the tree
  // has no `mixed` group to drift from them.
  const def = CHECKBOX_TOKENS as Record<string, any>
  expect(def.mixed).toBe(undefined)
  // Disabled wins over error and its rows color no layers (the engine skips
  // hover/focus/active while disabled) — they live on the selection sets.
  expect(Object.keys(def.error)).toEqual([
    'unselected',
    'selected',
    'hover',
    'focus',
    'pressed',
  ])
  expect(def.error.unselected.disabled).toBe(undefined)
  expect(def.error.selected.disabled).toBe(undefined)
  for (const row of [def.unselected.disabled, def.selected.disabled]) {
    expect(row.stateLayer).toBe(undefined)
    expect(Object.keys(row).sort()).toEqual(['container', 'icon', 'outline'])
  }
})

test('token shapes: every set is structurally complete (pure data, no theme context)', () => {
  const isLeaf = (value: unknown): boolean =>
    typeof value === 'function'
    || (value !== null && typeof value === 'object' && 'derive' in value)
  const def = CHECKBOX_TOKENS as Record<string, any>
  const sets = [
    def.unselected,
    def.selected,
    def.error.unselected,
    def.error.selected,
  ]
  for (const set of sets) {
    // Rest row.
    expect(set.container.color === null || isLeaf(set.container.color)).toBe(true)
    expect(set.outline.color === null || isLeaf(set.outline.color)).toBe(true)
    expect([0, 2]).toContain(set.outline.width)
    expect(isLeaf(set.icon.color)).toBe(true)
    // Interaction rows: all four slots each.
    for (const state of ['hover', 'focus', 'pressed']) {
      const row = set[state]
      expect(isLeaf(row.stateLayer.color)).toBe(true)
      expect(isLeaf(row.stateLayer.opacity)).toBe(true)
      expect(row.container.color === null || isLeaf(row.container.color)).toBe(true)
      expect(row.outline.color === null || isLeaf(row.outline.color)).toBe(true)
      expect([0, 2]).toContain(row.outline.width)
      expect(isLeaf(row.icon.color)).toBe(true)
    }
  }
  for (const row of [def.unselected.disabled, def.selected.disabled]) {
    expect(row.container.color === null || isLeaf(row.container.color)).toBe(true)
    expect(row.container.opacity).toBe(0.38)
    expect(row.outline.color === null || isLeaf(row.outline.color)).toBe(true)
    expect([0, 2]).toContain(row.outline.width)
    expect(isLeaf(row.icon.color)).toBe(true)
    expect(typeof row.icon.opacity).toBe('number')
  }
  // The deprecated top-level disabled icon rows are gone.
  expect(def.disabled).toBe(undefined)
})

test('resolver: the state-layer opacities are the sys tokens, not constants', () => {
  const tokens = componentTokenTree(CHECKBOX_TOKENS, BASE, 'checkbox')
  const hover = checkboxColors({ interaction: 'hover' }, tokens)
  const focus = checkboxColors({ interaction: 'focus' }, tokens)
  const pressed = checkboxColors({ interaction: 'pressed' }, tokens)
  expect(hover.stateLayerOpacity).toBe(STATE_LAYER_OPACITY.hover)
  expect(focus.stateLayerOpacity).toBe(STATE_LAYER_OPACITY.focus)
  expect(pressed.pressedLayerOpacity).toBe(STATE_LAYER_OPACITY.pressed)
  // A theme override of a state row changes the resolver output (the same
  // read the component's `computed` performs).
  expect(pressed.pressedLayer).toBe(LIGHT.primary.slice(0, 7))
  expect(checkboxColors({ checked: true, interaction: 'pressed' }, tokens).pressedLayer).toBe(
    LIGHT.onSurface.slice(0, 7),
  )
})

test('resolver: error + mixed resolves the selected-error rows (mixed folds into checked)', () => {
  // The RULE, at the resolver-probe boundary: error wins over the plain
  // selection set and `"mixed"` renders through the checked rows (androidx
  // Checkbox.kt:945-1003: checkmarkColor/boxColor/borderColor treat
  // Indeterminate as On; the hub publishes only unselected.error/
  // selected.error rows, specs.md:44-115, and CheckboxTokens.kt has no
  // indeterminate/error group). So error+mixed is the SAME resolver output
  // as checked+error — not a separate row group and not the plain selected
  // set.
  const tokens = componentTokenTree(CHECKBOX_TOKENS, BASE, 'checkbox')
  const mixed = checkboxColors({ checked: 'mixed', error: true }, tokens)
  expect(mixed).toEqual(checkboxColors({ checked: true, error: true }, tokens))
  expect(checkboxColors({ checked: 'mixed', error: true, interaction: 'hover' }, tokens))
    .toEqual(checkboxColors({ checked: true, error: true, interaction: 'hover' }, tokens))
  // The declared rows it picks: comp.checkbox.error.selected for the box /
  // outline / mark, the shared error.hover state layer for the rest layer.
  const set = tokens.error.selected
  expect(mixed.box).toBe(set.container.color())
  expect(mixed.outline).toBe(set.outline.color())
  expect(mixed.outlineWidth).toBe(set.outline.width())
  expect(mixed.mark).toBe(set.icon.color())
  const layer = tokens.error.hover.stateLayer
  expect(mixed.stateLayer).toBe(layer.color())
  expect(mixed.stateLayerOpacity).toBe(layer.opacity())
  // …and NOT the plain selected rows (the stale placeholder's claim).
  expect(mixed.box).not.toBe(tokens.selected.container.color())
})

test('rounded strokes: the Expressive treatment constants are pinned field-wise (androidx Checkbox.kt)', () => {
  // The hub snapshot ships no stroke rows (only the 2dp container corner),
  // so the treatment cites the androidx source: CheckboxDefaults.StrokeWidth
  // = 2dp; the rounded-strokes samples stroke with StrokeCap.Round +
  // StrokeJoin.Round; the path is drawCheck's styling-fix fractions.
  expect(CHECKBOX_ROUNDED_STROKES.strokeWidth).toBe(2)
  expect(CHECKBOX_ROUNDED_STROKES.cap).toBe('round')
  expect(CHECKBOX_ROUNDED_STROKES.join).toBe('round')
  expect(CHECKBOX_ROUNDED_STROKES.path.leftX).toBe(0.25)
  expect(CHECKBOX_ROUNDED_STROKES.path.leftY).toBe(0.5)
  expect(CHECKBOX_ROUNDED_STROKES.path.crossX).toBe(0.4)
  expect(CHECKBOX_ROUNDED_STROKES.path.crossY).toBe(0.65)
  expect(CHECKBOX_ROUNDED_STROKES.path.rightX).toBe(0.75)
  expect(CHECKBOX_ROUNDED_STROKES.path.rightY).toBe(0.3)
})

test('rounded strokes: checkmarkPath draws the check and the gravitated dash (drawCheck geometry)', () => {
  // The check at icon size 18 — fractions × 18 (the doubles are the IEEE
  // products, asserted literally).
  expect(checkmarkPath(18, 0)).toEqual([
    { x: 4.5, y: 9 },
    { x: 7.2, y: 11.700000000000001 },
    { x: 13.5, y: 5.3999999999999995 },
  ])
  // Gravitation 1 (mixed): the cross point lerps to the exact center and
  // both end Ys to the vertical center while the end Xs stay pinned
  // ("gravitate only Y for end") — a centered 9dp dash (the 25%..75% row),
  // drawn round-ended through the stroke.
  expect(checkmarkPath(18, 1)).toEqual([
    { x: 4.5, y: 9 },
    { x: 9, y: 9 },
    { x: 13.5, y: 9 },
  ])
})
