/**
 * ConnectedButtonGroup — reporting semantics, gating and the press-expand
 * weight model.
 *
 * The selected/unselected/disabled colors and the label typescale are
 * DECLARED in `./tokens.ts`; their resolution is the token suite's contract
 * (`tests/foundation/component-tokens.spec.tsx`, `token-node.spec.tsx`,
 * `material-theme.spec.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.spec.tsx`, and overrides are that same
 * core's — so this suite no longer replays `comp.buttonGroup.* → md.sys.* →
 * #hex` through label spans or `buttonGroupColors` fixture probes.
 *
 * What is left is what a declaration cannot answer: momentary action
 * reporting (single, re-firing) and multi-select toggling through the
 * expandOnPress machinery, the exported `segmentGrow` weight model, disabled
 * gating, the icon contract, the custom item (`ButtonGroupOption.content`)
 * and vertical orientation through the catalog's real demos, the
 * connected/standard geometry rows, the touch-target math and the platform
 * press-feedback branches.
 *
 * EXPANSION BOUNDARY: the press-expand machinery animates LAYOUT frames
 * (LayoutAnimation over flex weights) and the headless test API exposes no
 * bounds/layout reads, so the animated geometry itself is not headlessly
 * assertable — the model is pinned through `segmentGrow` plus the standard
 * set's `pressed.item.width.multiplier` token, including the padding-free
 * shell the weights ride (the engine floors a flex item's basis at its
 * padding+border sum, so weights on the padded segment itself would dilute
 * to ≈3.7%–8.3%). Painted frames stay with `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  buttonGroupColors,
  buttonGroupSegmentRadii,
  buttonGroupStandardRadius,
  segmentGrow,
  standardPressWidths,
} from '../../../src/components/button-group'
import {
  BUTTON_GROUP_TOKEN_NAME,
  BUTTON_GROUP_TOKENS,
} from '../../../src/components/button-group/tokens'
import { hitSlopForTarget } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('actions: single-select reports the pressed id and re-fires on repeat presses', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  expect(app.texts()).toContain('Action: cut')
  await app.press('id:bg-single-copy')
  await app.waitFor('text:Action: copy')
  // A different segment replaces the reported id...
  await app.press('id:bg-single-paste')
  await app.waitFor('text:Action: paste')
  // ...and pressing the CURRENT one re-fires the action (momentary
  // action semantics, not a selection toggle).
  await app.press('id:bg-single-paste')
  await app.waitFor('text:Action: paste')
})

test('multiple + expandOnPress: presses toggle ids through the expand machinery', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  expect(app.texts()).toContain('Multi: 0')
  await app.press('id:bg-multi-low')
  await app.waitFor('text:Multi: 1')
  await app.press('id:bg-multi-mid')
  await app.waitFor('text:Multi: 2')
  // Toggling a fired segment back off.
  await app.press('id:bg-multi-low')
  await app.waitFor('text:Multi: 1')
})

test('disabled: presses are swallowed and enabled siblings still report', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  expect(app.enabled('id:bg-disabled-days')).toBe(false)
  await expect(() => app.press('id:bg-disabled-days')).rejects.toThrow()
  expect(app.texts()).toContain('Pick: days')
  expect(app.texts()).toContain('Taps: 0')
  // Enabled segments still report.
  await app.press('id:bg-disabled-weeks')
  await app.waitFor('text:Pick: weeks')
  await app.waitFor('text:Taps: 1')
})

test('icon contract: named + element icons render (Canvas) and presses land', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  // Icon slots draw on Canvas (unreadable by spanStyle) — the contract
  // check is that they render (named AND the caller-built element) and
  // presses still land.
  await app.press('id:bg-icon-night')
  await app.waitFor('text:View: night')
  await app.press('id:bg-icon-custom')
  await app.waitFor('text:View: custom')
  await app.press('id:bg-icon-day')
  await app.waitFor('text:View: day')
})

test('sm size: the 40dp group reports like the default', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  await app.press('id:bg-sm-weeks')
  await app.waitFor('text:Scale: weeks')
  await app.press('id:bg-sm-months')
  await app.waitFor('text:Scale: months')
})

test('expansion weights: pressed +15% of its resting share, neighbors fund proportionally', () => {
  // The hub's 15% width multiplier over the flexBasis-0 weight model —
  // segmentGrow is the exact function the component renders with (the
  // headless API cannot read layout, so the model is pinned here; the
  // animated frames remain CDP-wave pending).
  const rest = segmentGrow(3, null, 0, 0.15)
  expect(rest).toBe(1)
  expect(segmentGrow(3, null, 2, 0.15)).toBe(1)
  const pressed = segmentGrow(3, 1, 1, 0.15)
  const neighbor = segmentGrow(3, 1, 0, 0.15)
  // 1 + 0.15 pressed, 1 − 0.15/2 per neighbor (banded: float literals).
  expect(pressed).toBeGreaterThan(1.1499)
  expect(pressed).toBeLessThan(1.1501)
  expect(neighbor).toBeGreaterThan(0.9249)
  expect(neighbor).toBeLessThan(0.9251)
  // Weight conservation: the neighbors fund the pressed gain exactly.
  const total = pressed + neighbor + segmentGrow(3, 1, 2, 0.15)
  expect(total).toBeGreaterThan(2.9999)
  expect(total).toBeLessThan(3.0001)
  // The pressed share grows by exactly 15% of its resting share
  // (resting = 1/3 of the group under equal weights).
  const share = 1 / 3
  const gain = pressed / total - share
  expect(gain).toBeGreaterThan(0.15 * share - 1e-9)
  expect(gain).toBeLessThan(0.15 * share + 1e-9)
  // Each neighbor compresses by half the pressed gain (proportional:
  // equal resting shares), funding it exactly.
  const neighborLoss = share - neighbor / total
  expect(neighborLoss).toBeGreaterThan(gain / 2 - 1e-9)
  expect(neighborLoss).toBeLessThan(gain / 2 + 1e-9)
  // A single-segment group has no neighbors: its weight scales but the
  // share stays 1 (weight / itself).
  const single = segmentGrow(1, 0, 0, 0.15)
  expect(single).toBeGreaterThan(1.1499)
  expect(single / single).toBe(1)
})

// The former "expansion mechanism (basis floor root cause pinned)" test asserted
// only the widthMultiplier row's DESCRIPTION wording — it passed even if
// the component regressed to bare flexBasis weights. The enforceable pin
// is segmentGrow above (the exact function the renderer consumes).

test('touch targets: the 40dp sm size lifts to 48 vertically (connected group — no horizontal slop)', () => {
  // The component applies this math to { top, bottom } only; a symmetric
  // slop would overlap the adjacent segment's target across the 2dp gap.
  expect(hitSlopForTarget(40, 40)).toBe(4)
  expect(hitSlopForTarget(56, 56)).toBe(undefined)
})

test('platforms: android (native ripple) and web (ink) both render and press', async () => {
  const android = await open('./tests/fixtures/button-group.tsx', { clock: {}, platform: 'android' })
  await android.press('id:bg-single-copy')
  await android.waitFor('text:Action: copy')

  const web = await open('./tests/fixtures/button-group.tsx', { clock: {}, platform: 'web' })
  await web.press('id:bg-single-paste')
  await web.waitFor('text:Action: paste')
  await web.hover('id:bg-single-cut') // hover state layer path must not throw
})

test('custom item: caller content rides the managed slot and reports like any segment', async () => {
  // Mixed common layout per the hub specs: labeled + icon-only + a caller
  // element replacing the icon/label slots (androidx
  // ButtonGroupScope.customItem is the content model).
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  // The custom element's caller-owned Text renders (its icon draws on
  // Canvas, unreadable by spanStyle — the icon contract boundary).
  expect(app.texts()).toContain('3')
  // A press on the custom item reports through the group's selection model.
  await app.press('id:bg-custom-Shared')
  await app.waitFor('text:Custom: Shared')
})

test('segment a11y: an icon-only option is named by its accessibilityLabel and pressable by it', async () => {
  // An icon-only (or custom-`content`) segment carries no text of its own, so
  // the group passes the option's accessibilityLabel to the segment's button
  // role (button-groups/accessibility.md: label each button; icon-buttons:
  // describe the action).
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  expect(app.shows('label:Starred')).toBe(true)
  await app.press('label:Starred')
  await app.waitFor('text:Custom: Starred')
})

test('vertical group: stacked segments report through one selection model', async () => {
  // The androidx kdoc ships VerticalButtonGroupSample against the connected
  // group (body outside the snapshot); the hub's stacked-groups guidance
  // pins the semantics: groups don't interact vertically — each segment
  // stays its own press host. Both variants here (the resting hug stack and
  // the definite-height expand pool) mount the real component with
  // orientation: "vertical".
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  // The resting stack reports...
  await app.press('id:bg-vertical-Shared')
  await app.waitFor('text:Vertical: Shared')
  // ...and the expand pool reports through the SAME selection signal —
  // pressing across the two stacked groups never wires one press into the
  // other (they share the readout, not the press machinery).
  await app.press('id:bg-vertical-expand-Starred')
  await app.waitFor('text:Vertical: Starred')
})

test('platforms (new modes): android and web render + press the custom item and vertical group', async () => {
  const FIXTURE = './tests/fixtures/button-group.tsx'
  const android = await open(FIXTURE, { clock: {}, platform: 'android' })
  await android.press('id:bg-custom-Shared')
  await android.waitFor('text:Custom: Shared')
  await android.press('id:bg-vertical-expand-Starred')
  await android.waitFor('text:Vertical: Starred')

  const web = await open(FIXTURE, { clock: {}, platform: 'web' })
  await web.press('id:bg-vertical-Shared')
  await web.waitFor('text:Vertical: Shared')
  await web.hover('id:bg-custom-All') // hover state layer path must not throw
})

test('roving: ONE Tab stop, horizontal arrows (disabled skipped, no wrap), Enter activates', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {}, platform: 'macos' })
  // The disabled third segment is inert and skipped by the arrows.
  expect(app.enabled('id:bg-rove-three')).toBe(false)
  await expect(() => app.press('id:bg-rove-three')).rejects.toThrow()
  await app.press('id:bg-rove-focus-before')
  await app.waitFor('text:Rove: one · focus before')
  // ONE Tab stop: the Tab from the before sink lands on the first enabled
  // segment; Right/Enter activates the next.
  await app.keyboard.press('tab')
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Rove: two · focus before')
  // Right from two skips the disabled three.
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Rove: four · focus before')
  // No wrap (the hub's keyboard table publishes no wrap row).
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Rove: four · focus before')
  // The group contributes exactly ONE Tab stop: the next Tab leaves it.
  await app.keyboard.press('tab')
  await app.waitFor('text:Rove: four · focus after')
})

test('standard variant: independent segments report their selection', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  expect(app.texts()).toContain('Standard: left')
  await app.press('id:bg-standard-center')
  await app.waitFor('text:Standard: center')
  await app.press('id:bg-standard-right')
  await app.waitFor('text:Standard: right')
})

test('sizes: the xs/lg/xl sets report like sm/md', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  await app.press('id:bg-xs-xs-one')
  await app.waitFor('text:Sizes: xs-one')
  await app.press('id:bg-lg-lg-one')
  await app.waitFor('text:Sizes: lg-one')
  await app.press('id:bg-xl-xl-one')
  await app.waitFor('text:Sizes: xl-one')
})

test('overflow: the trailing options collapse into the trigger menu and keep their behavior', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  // Options from `from` onward are not segments; the trailing trigger is.
  expect(app.shows('id:bg-overflow-a')).toBe(true)
  expect(app.shows('id:bg-overflow-b')).toBe(true)
  expect(app.shows('id:bg-overflow-c')).toBe(false)
  expect(app.shows('id:bg-overflow-overflow')).toBe(true)
  await app.press('id:bg-overflow-overflow')
  await app.waitFor('id:bg-overflow-overflow-c')
  // The hidden disabled option stays disabled in the menu.
  expect(app.enabled('id:bg-overflow-overflow-d')).toBe(false)
  await expect(() => app.press('id:bg-overflow-overflow-d')).rejects.toThrow()
  // A menu row keeps the group's selection behavior and closes the menu.
  await app.press('id:bg-overflow-overflow-c')
  await app.waitFor('text:Overflow: c')
  await app.waitFor('id:bg-overflow-overflow-c', { state: 'gone' })
})

test('width rule: the connected group spans its parent, the standard hugs its buttons', async () => {
  const app = await open('./tests/fixtures/button-group.tsx', { clock: {} })
  await app.press('id:bg-measure')
  await app.waitUntil(() => {
    const caption = app.texts().find(text => text.startsWith('Widths:')) ?? ''
    return caption.includes('connected 420') && !caption.endsWith('standard 0')
  })
  const caption = app.texts().find(text => text.startsWith('Widths:')) ?? ''
  const standardWidth = Number(caption.split('standard ')[1])
  expect(standardWidth).toBeGreaterThan(0)
  expect(standardWidth).toBeLessThan(420)
})

test('shape: the square silhouette derives its outer corners from the published inner-corner row; a standard selection flips round↔square', () => {
  const rows = {
    outer: 20,
    inner: 8,
    pressedInner: 4,
    selectedInner: 20,
  }
  // Round: the outer corners are container.shape (the resolved full radius).
  expect(buttonGroupSegmentRadii('start', 'round', false, false, rows, false)).toEqual({
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
  })
  // Square: the outer corners use the published inner-corner row (8) — the
  // only non-full connected corner row, so the derivation invents no token.
  expect(buttonGroupSegmentRadii('start', 'square', false, false, rows, false)).toEqual({
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
  })
  // The pressed/selected facing edges keep their own published rows.
  expect(buttonGroupSegmentRadii('middle', 'round', false, true, rows, false)).toEqual({ borderRadius: 4 })
  expect(buttonGroupSegmentRadii('middle', 'round', true, false, rows, false)).toEqual({ borderRadius: 20 })
  // A vertical group transposes the outer/facing axes.
  expect(buttonGroupSegmentRadii('start', 'round', false, false, rows, true)).toEqual({
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  })
  // The standard's single radius flips on selection (round↔square).
  expect(buttonGroupStandardRadius('square', false, 12, 28)).toBe(12)
  expect(buttonGroupStandardRadius('square', true, 12, 28)).toBe(28)
  expect(buttonGroupStandardRadius('round', false, 12, 28)).toBe(28)
  expect(buttonGroupStandardRadius('round', true, 12, 28)).toBe(12)
})

test('standard press widths: the held button gains 15% of its width, the neighbors fund it proportionally', () => {
  const widths = [100, 100, 100]
  const next = standardPressWidths(widths, 1, 0.15)
  expect(Math.round(next[1] * 100) / 100).toBe(115)
  expect(Math.round(next[0] * 100) / 100).toBe(92.5)
  expect(Math.round(next[2] * 100) / 100).toBe(92.5)
  // The total is conserved — the growth is funded exactly.
  const total = next.reduce((sum, width) => sum + width, 0)
  expect(total).toBeGreaterThan(299.999)
  expect(total).toBeLessThan(300.001)
  // Uneven natural widths: the gain comes off the neighbors in proportion to
  // their own widths (80:60).
  const uneven = standardPressWidths([80, 160, 60], 1, 0.15)
  expect(uneven[1]).toBeGreaterThan(183.999)
  expect(uneven[1]).toBeLessThan(184.001)
  expect(uneven[0] + uneven[2]).toBeGreaterThan(115.999)
  expect(uneven[0] + uneven[2]).toBeLessThan(116.001)
  expect(uneven[0] / uneven[2]).toBeGreaterThan(1.333)
  expect(uneven[0] / uneven[2]).toBeLessThan(1.334)
  // No press (or an out-of-range index) passes the widths through.
  expect(standardPressWidths(widths, -1, 0.15)).toEqual([100, 100, 100])
})

// The resolver stays import-consistent with the fixture's probes (the
// surface check guards against the exported signature drifting away from
// what the probes bind).
test('resolver surface: exported colors shape matches the fixture probes', () => {
  const tokens = componentTokenTree(BUTTON_GROUP_TOKENS, BASE, BUTTON_GROUP_TOKEN_NAME)
  const colors = buttonGroupColors({ selected: true }, tokens)
  expect(Object.keys(colors).sort()).toEqual([
    'container',
    'icon',
    'labelText',
    'outline',
    'stateLayer',
  ])
})
