/**
 * Radio — the RadioGroup selection model and the bare-radio contract.
 *
 * The glyph/state-layer/label colors are DECLARED in `./tokens.ts`; their
 * resolution is the token suite's contract (`tests/foundation/
 * component-tokens.test.tsx`, `token-node.test.tsx`,
 * `material-theme.test.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.test.tsx`, and overrides belong to that
 * same core — so this suite no longer replays `comp.radioButton.* → md.sys.*
 * → #hex` through `radioColors` fixture probes (the glyph and the state
 * layers are View-drawn, so those probes never proved more than the
 * resolver).
 *
 * What is left is what a declaration cannot answer: the group's press →
 * onChange(id) → value cycle with its no-deselect re-press rule, per-option
 * disabled gating, the bare radio's report-every-press contract, the
 * platform press-feedback branches and the token tree's SHAPE (pure data,
 * no theme read).
 */

import { expect, open, test } from 'nsh/test'

import { RADIO_TOKENS } from '../../../src/components/radio/tokens'

test('selection cycle: presses move the value and count; a re-press of the selected row is a no-op', async () => {
  const app = await open('../../../../../playground/tests/fixtures/radio.tsx', { clock: {} })
  expect(app.texts()).toContain('main value: home')
  expect(app.texts()).toContain('main picks: 0')
  // Selecting another option reports it and moves the value.
  await app.press('id:rg-main-office')
  await app.waitFor('text:main value: office')
  await app.waitFor('text:main picks: 1')
  // Moving back counts again.
  await app.press('id:rg-main-home')
  await app.waitFor('text:main value: home')
  await app.waitFor('text:main picks: 2')
  // NO-DESELECT RULE (hub a11y: "Once a radio button is selected, the
  // group can't be deselected"; keyboard: "If already selected, does
  // nothing"): pressing the selected row calls NO onChange — the value
  // and the counter stay put.
  await app.press('id:rg-main-home')
  await app.waitFor('text:main value: home')
  expect(app.texts()).toContain('main picks: 2')
})

test('disabled option: rejects presses, never enters the cycle (the counter cannot move)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/radio.tsx', { clock: {} })
  await expect(() => app.press('id:rg-main-off')).rejects.toThrow()
  expect(app.enabled('id:rg-main-off')).toBe(false)
  // The rejected press left the counter at its fresh-app value.
  expect(app.texts()).toContain('main picks: 0')
  // An enabled sibling in the same group still works.
  await app.press('id:rg-main-office')
  await app.waitFor('text:main value: office')
  await app.waitFor('text:main picks: 1')
})

test('preset group: mounts selected without playing the dot entrance; still single-select', async () => {
  const app = await open('../../../../../playground/tests/fixtures/radio.tsx', { clock: {} })
  // Mounted with value "office" (the dot's animated values start from
  // the mount state — animation.md §Animated values).
  expect(app.texts()).toContain('preset value: office')
  await app.press('id:rg-preset-home')
  await app.waitFor('text:preset value: home')
  expect(app.texts()).toContain('preset picks: 1')
})

test('bare radios: onChange reports EVERY press (the fixture toggles its own signal); disabled rejects', async () => {
  const app = await open('../../../../../playground/tests/fixtures/radio.tsx', { clock: {} })
  expect(app.texts()).toContain('preset-on checked: true')
  await app.press('id:radio-plain')
  await app.waitFor('text:plain checked: true')
  // The bare contract: every press reports (the single-select no-
  // deselect rule belongs to the group, not the bare control).
  await app.press('id:radio-plain')
  await app.waitFor('text:plain checked: false')
  await app.press('id:radio-preset-on')
  await app.waitFor('text:preset-on checked: false')
  // The disabled bare radio takes no presses and keeps its state.
  await expect(() => app.press('id:radio-off')).rejects.toThrow()
  expect(app.enabled('id:radio-off')).toBe(false)
  expect(app.texts()).toContain('off checked: false')
})

test('platform branches: android (native ripple) and web (ink) press, select and hover without error', async () => {
  const android = await open('../../../../../playground/tests/fixtures/radio.tsx', { clock: {}, platform: 'android' })
  await android.press('id:rg-main-office')
  await android.waitFor('text:main value: office')
  await android.press('id:radio-plain')
  await android.waitFor('text:plain checked: true')

  const web = await open('../../../../../playground/tests/fixtures/radio.tsx', { clock: {}, platform: 'web' })
  await web.press('id:rg-main-office')
  await web.waitFor('text:main value: office')
  // The hover paths (row state layer + glyph interacted color, bare
  // radio's native hoverStyle + signals) must not throw.
  await web.hover('id:rg-main-home')
  await web.hover('id:radio-plain')
})

test('token definitions: the color table is component tokens whose paths are the override keys', () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern). The RESOLVED VALUES are the
  // declaration's; here only the tree's SHAPE is pinned.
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
  walk(RADIO_TOKENS as Record<string, unknown>, ['comp', 'radioButton'])
  // The hub's geometry rows are addressable tokens now.
  expect(paths).toContain('comp.radioButton.icon.size')
  expect(paths).toContain('comp.radioButton.stateLayer.size')
  // Each side carries its rest icon plus the three per-state rows, each of
  // which prints an icon color AND a state layer (color + sys opacity).
  for (const side of ['selected', 'unselected']) {
    expect(paths).toContain(`comp.radioButton.${side}.icon.color`)
    for (const state of ['hover', 'focus', 'pressed']) {
      expect(paths).toContain(`comp.radioButton.${side}.${state}.icon.color`)
      expect(paths).toContain(`comp.radioButton.${side}.${state}.stateLayer.color`)
      expect(paths).toContain(`comp.radioButton.${side}.${state}.stateLayer.opacity`)
    }
  }
  // The disabled rows split into the hub's two columns; the label is the
  // documented extension (hub Color rule, no token row).
  for (const side of ['selected', 'unselected']) {
    expect(paths).toContain(`comp.radioButton.disabled.${side}.icon.color`)
    expect(paths).toContain(`comp.radioButton.disabled.${side}.icon.opacity`)
  }
  expect(paths).toContain('comp.radioButton.label')
  // 2 geometry + 2 sides × (1 + 3 × 3) + 2 disabled × 2 + 1 label.
  expect(paths.length).toBe(2 + 2 * (1 + 3 * 3) + 2 * 2 + 1)
  // Disabled rows are live role references too (color) plus a literal
  // opacity; the resolver composes them with `withAlpha` at read time.
  expect(leafKinds['comp.radioButton.disabled.selected.icon.opacity']).toBe('literal')
  expect(leafKinds['comp.radioButton.disabled.unselected.icon.color']).toBe('reference')
  expect(leafKinds['comp.radioButton.selected.icon.color']).toBe('reference')
  expect(leafKinds['comp.radioButton.unselected.pressed.stateLayer.opacity']).toBe('reference')
  expect(leafKinds['comp.radioButton.label']).toBe('reference')
})
