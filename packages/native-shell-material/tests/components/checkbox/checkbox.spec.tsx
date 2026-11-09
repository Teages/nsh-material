/**
 * Checkbox — the tri-state press semantics and the drawn mark's geometry.
 *
 * The per-state colors are DECLARED in `./tokens.ts`; their resolution is
 * the token suite's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `token-node.spec.tsx`, `material-theme.spec.tsx`), the row ADDRESSES are
 * guarded once, globally, by `tests/foundation/token-naming.spec.tsx`, and a
 * scoped/theme override is the token core's own test — so this suite no
 * longer replays `comp.checkbox.* → md.sys.* → #hex` through fixture probes
 * (a Checkbox renders no text of its own: the mark is a Canvas icon and the
 * box/host are Views, so those probes never proved more than the resolver).
 *
 * What is left is what a declaration cannot answer: the boolean/mixed press
 * cycle, disabled gating on all three selection states, the platform
 * press-feedback branches, the rounded-stroke treatment and `checkmarkPath`
 * geometry, plus the token-definition shape pins (pure data, no theme read).
 * Painted pixels stay with `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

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

test('toggle cycle: presses flip the boolean state and report through onChange', async () => {
  const app = await open('./tests/fixtures/checkbox.tsx', { clock: {} })
  expect(app.texts()).toContain('sync: false')
  await app.press('id:cb-basic')
  await app.waitFor('text:sync: true')
  await app.press('id:cb-basic')
  await app.waitFor('text:sync: false')
})

test('mixed: pressing the indeterminate parent selects all (onChange(true))', async () => {
  const app = await open('./tests/fixtures/checkbox.tsx', { clock: {} })
  expect(app.texts()).toContain('parent: mixed')
  await app.press('id:cb-parent')
  await app.waitFor('text:parent: true')
  // From there it behaves like a boolean checkbox (flip back).
  await app.press('id:cb-parent')
  await app.waitFor('text:parent: false')
})

test('error rows are visual only: they still toggle', async () => {
  const app = await open('./tests/fixtures/checkbox.tsx', { clock: {} })
  expect(app.texts()).toContain('error-unchecked: false')
  await app.press('id:cb-error-unchecked')
  await app.waitFor('text:error-unchecked: true')
  // The combined state (R24, checkbox#1): error + mixed reports the tri-state
  // and its press selects all exactly like a plain mixed box (error is
  // visual only — no onChange/changed-state semantics ride it).
  expect(app.texts()).toContain('error-mixed: mixed')
  await app.press('id:cb-error-mixed')
  await app.waitFor('text:error-mixed: true')
  await app.press('id:cb-error-mixed')
  await app.waitFor('text:error-mixed: false')
})

test('disabled: presses are rejected in all three selection states', async () => {
  const app = await open('./tests/fixtures/checkbox.tsx', { clock: {} })
  for (const id of ['disabled-unchecked', 'disabled-checked', 'disabled-mixed']) {
    await expect(() => app.press(`id:cb-${id}`)).rejects.toThrow()
    expect(app.enabled(`id:cb-${id}`)).toBe(false)
  }
  // The captions never moved.
  expect(app.texts()).toContain('disabled-unchecked: false')
  expect(app.texts()).toContain('disabled-checked: true')
  expect(app.texts()).toContain('disabled-mixed: mixed')
})

test('labelled row: one checkbox element, and the label is part of the target', async () => {
  const app = await open('./tests/fixtures/checkbox.tsx', { clock: {} })
  // One control for the row: the 18dp box inside it is not a second stop.
  expect(app.count('role:checkbox[Label sync]')).toBe(1)
  expect(app.texts()).toContain('label-sync: false')
  // The hub: "Users should be able to select either the text label or the
  // checkbox to select an option" — the label press reaches the row.
  await app.press('text:Label sync')
  await app.waitFor('text:label-sync: true')
  await app.press('role:checkbox[Label sync]')
  await app.waitFor('text:label-sync: false')
})

test('labelled row: an indeterminate row selects all from its label too', async () => {
  const app = await open('./tests/fixtures/checkbox.tsx', { clock: {} })
  expect(app.texts()).toContain('label-mixed: mixed')
  await app.press('text:Label mixed')
  await app.waitFor('text:label-mixed: true')
})

test('labelled row: disabled rejects the label press and reports a disabled state', async () => {
  const app = await open('./tests/fixtures/checkbox.tsx', { clock: {} })
  expect(app.count('role:checkbox[Label off]')).toBe(1)
  expect(app.enabled('role:checkbox[Label off]')).toBe(false)
  await expect(() => app.press('text:Label off')).rejects.toThrow()
  expect(app.texts()).toContain('label-off: false')
})

test('platform branches: android (native ripple) and web (ink) press and hover without error', async () => {
  const android = await open('./tests/fixtures/checkbox.tsx', { clock: {}, platform: 'android' })
  await android.press('id:cb-basic')
  await android.waitFor('text:sync: true')

  const web = await open('./tests/fixtures/checkbox.tsx', { clock: {}, platform: 'web' })
  await web.press('id:cb-parent')
  await web.waitFor('text:parent: true')
  // The hover + interaction-signal paths (state layer + outline swap)
  // must not throw.
  await web.hover('id:cb-basic')
  await web.hover('id:cb-error-unchecked')
})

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

test('rounded strokes: the Canvas mark mounts only on the rounded branch and the box still toggles', async () => {
  // The mark branches carry `-mark-icon` / `-mark-canvas` testIDs — Canvas
  // marks render no text, so structural presence IS the branch evidence here.
  // The tri-state press rule is the parent row's business (the suite's own
  // tri-state tests), so this test keeps the branch + the plain toggle.
  const app = await open('./tests/fixtures/checkbox.tsx', { clock: {} })
  expect(app.shows('id:cb-basic-mark-icon')).toBe(true)
  expect(app.shows('id:cb-basic-mark-canvas')).toBe(false)
  expect(app.shows('id:cb-rounded-mark-canvas')).toBe(true)
  expect(app.shows('id:cb-rounded-mark-icon')).toBe(false)
  // The treatment is visual only: the rounded box toggles like any other…
  // (the two ids share no prefix relation — the id: selector prefix-matches,
  // so "rounded" would press BOTH rows at once).
  await app.press('id:cb-rounded')
  await app.waitFor('text:rounded: true')
  // …and the Canvas stays the mark across the toggle.
  expect(app.shows('id:cb-rounded-mark-canvas')).toBe(true)
  // The mixed row draws its round-ended dash through the same Canvas branch.
  expect(app.shows('id:cb-rounded-mixed-mark-canvas')).toBe(true)
})
