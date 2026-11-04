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
import { buttonGroupColors, segmentGrow } from '../../../src/components/button-group'
import {
  BUTTON_GROUP_TOKEN_NAME,
  BUTTON_GROUP_TOKENS,
} from '../../../src/components/button-group/tokens'
import { hitSlopForTarget } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('actions: single-select reports the pressed id and re-fires on repeat presses', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/button-group.tsx', { clock: {} })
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
  const app = await open('./packages/native-shell-material/tests/fixtures/button-group.tsx', { clock: {} })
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
  const app = await open('./packages/native-shell-material/tests/fixtures/button-group.tsx', { clock: {} })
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
  const app = await open('./packages/native-shell-material/tests/fixtures/button-group.tsx', { clock: {} })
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
  const app = await open('./packages/native-shell-material/tests/fixtures/button-group.tsx', { clock: {} })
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
  const android = await open('./packages/native-shell-material/tests/fixtures/button-group.tsx', { clock: {}, platform: 'android' })
  await android.press('id:bg-single-copy')
  await android.waitFor('text:Action: copy')

  const web = await open('./packages/native-shell-material/tests/fixtures/button-group.tsx', { clock: {}, platform: 'web' })
  await web.press('id:bg-single-paste')
  await web.waitFor('text:Action: paste')
  await web.hover('id:bg-single-cut') // hover state layer path must not throw
})

test('custom item: caller content rides the managed slot and reports like any segment', async () => {
  // Fixtures are frozen for this change — the catalog's custom-item demo
  // drives the REAL component (mixed common layout per the hub specs:
  // labeled + icon-only + a caller element replacing the icon/label
  // slots; androidx ButtonGroupScope.customItem is the content model).
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-button-groups')
  await app.waitFor('id:detail-page')
  // The demo renders, not the placeholder.
  expect(app.shows('id:example-button-groups-custom-item')).toBe(true)
  expect(app.shows('id:not-implemented-button-groups-custom-item')).toBe(false)
  // The custom element's caller-owned Text renders (its icon draws on
  // Canvas, unreadable by spanStyle — the icon contract boundary).
  expect(app.texts()).toContain('3')
  // A press on the custom item reports through the group's selection
  // model.
  await app.press('id:demo-buttongroup-custom-Shared')
  await app.waitFor('text:Selected: Shared')
})

test('vertical group: stacked segments report through one selection model', async () => {
  // The androidx kdoc ships VerticalButtonGroupSample against the
  // connected group (body outside the snapshot); the hub's stacked-groups
  // guidance pins the semantics: groups don't interact vertically — each
  // segment stays its own press host. Both variants here (the resting
  // hug stack and the definite-height expand pool) mount the real
  // component with orientation: "vertical".
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-button-groups')
  await app.waitFor('id:detail-page')
  expect(app.shows('id:example-button-groups-vertical-group')).toBe(true)
  expect(app.shows('id:not-implemented-button-groups-vertical-group')).toBe(false)
  // The resting stack reports...
  await app.press('id:demo-buttongroup-vertical-Shared')
  await app.waitFor('text:Selected: Shared')
  // ...and the expand pool reports through the SAME selection signal —
  // pressing across the two stacked groups never wires one press into
  // the other (they share the readout, not the press machinery).
  await app.press('id:demo-buttongroup-vertical-expand-Starred')
  await app.waitFor('text:Selected: Starred')
})

test('platforms (new modes): android and web render + press the custom item and vertical group', async () => {
  const android = await open('./playground/src/App.tsx', { clock: {}, platform: 'android' })
  await android.press('id:entry-button-groups')
  await android.waitFor('id:detail-page')
  await android.press('id:demo-buttongroup-custom-Shared')
  await android.waitFor('text:Selected: Shared')
  await android.press('id:demo-buttongroup-vertical-expand-Starred')
  await android.waitFor('text:Selected: Starred')

  const web = await open('./playground/src/App.tsx', { clock: {}, platform: 'web' })
  await web.press('id:entry-button-groups')
  await web.waitFor('id:detail-page')
  await web.press('id:demo-buttongroup-vertical-Shared')
  await web.waitFor('text:Selected: Shared')
  await web.hover('id:demo-buttongroup-custom-All') // hover state layer path must not throw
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
    'stateLayer',
  ])
})
