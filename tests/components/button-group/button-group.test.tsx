/**
 * ConnectedButtonGroup — the press-expand weight model, the roving keyboard
 * walk, the width rule and the pure geometry/radius math.
 *
 * The selected/unselected/disabled colors and the label typescale are
 * DECLARED in `./tokens.ts`; their resolution is the token suite's contract
 * (`tests/foundation/component-tokens.test.tsx`, `token-node.test.tsx`,
 * `material-theme.test.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.test.tsx`, and overrides are that same
 * core's — so this suite no longer replays `comp.buttonGroup.* → md.sys.* →
 * #hex` through label spans or `buttonGroupColors` fixture probes.
 *
 * What is left is what a declaration cannot answer and the playground cannot
 * hold: the exported `segmentGrow`/`standardPressWidths` weight models, the
 * published connected/standard geometry and radius rows, the touch-target
 * math, the roving keyboard walk (app-owned focus sinks) and the measured
 * width rule. The prop combinations (selection reporting, multi-select
 * toggling, gating, the icon/custom slots, the sizes, the orientation, the
 * overflow and the platform press branches) are
 * `./button-group-playground.test.tsx`'s.
 *
 * EXPANSION BOUNDARY: the squeeze animates LAYOUT frames — a scoped layout
 * animation over the measured main-axis sizes, or the flex weights of the
 * stretched row — and a frame read sees the settled frame, so the intermediate
 * geometry, its frame count and the reduced-motion snap are not headlessly
 * assertable. The model is pinned through `cappedPressSizes` and `segmentGrow`
 * plus the standard set's `pressed.item.width.multiplier` token, including the
 * padding-free shell the weights ride (the engine floors a flex item's basis at
 * its padding+border sum, so weights on the padded segment itself would
 * dilute to ≈3.7%–8.3%). The settled geometry — the main axis, the donor cap,
 * the release — is `./button-group-playground.test.tsx`'s; painted frames stay
 * with `tools/screenshots/`.
 */

import { expect, open, test } from 'nsh/test'

import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  buttonGroupColors,
  buttonGroupSegmentRadii,
  buttonGroupStandardRadius,
  segmentGrow,
  standardPressWidths,
} from '../../../src/components/button-group'
import { cappedPressSizes } from '../../../src/components/button-group/geometry'
import {
  BUTTON_GROUP_TOKEN_NAME,
  BUTTON_GROUP_TOKENS,
} from '../../../src/components/button-group/tokens'
import { hitSlopForTarget } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('expansion weights: pressed +15% of its resting share, neighbors fund proportionally', () => {
  // The hub's 15% width multiplier over the flexBasis-0 weight model —
  // segmentGrow is the exact function the component renders with, so the
  // model is pinned here; the animated frames are `tools/screenshots/`'s to show.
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

test('roving: ONE Tab stop, horizontal arrows (disabled skipped, no wrap), Enter activates', async () => {
  const app = await open('../../fixtures/button-group.tsx', { clock: {}, platform: 'macos' })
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

test('width rule: the connected group spans its parent, the standard hugs its buttons', async () => {
  const app = await open('../../fixtures/button-group.tsx', { clock: {} })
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

test('a share below the segments\' own minimum: they tile instead of painting over each other', async () => {
  const app = await open('../../fixtures/button-group.tsx', { clock: {} })
  const group = app.layout('id:bg-narrow')!
  const frames = ['nA', 'nB', 'nC'].map(id => app.layout(`id:bg-narrow-${id}`)!)
  for (let index = 1; index < frames.length; index++)
    expect(frames[index]!.x).toBeGreaterThanOrEqual(frames[index - 1]!.x + frames[index - 1]!.width)
  // The row is at its floor: it runs past the group's 120dp parent.
  expect(frames[2]!.x + frames[2]!.width).toBeGreaterThan(group.x + group.width)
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

test('capped press sizes: the gain is what the visible donors can surrender above the floor', () => {
  // No donor (one visible segment): nothing funds a gain, so nothing grows.
  expect(cappedPressSizes([100], 0, 0.15, 48)).toEqual([100])
  // Donors already at the floor surrender nothing.
  expect(cappedPressSizes([48, 100, 48], 1, 0.15, 48)).toEqual([48, 100, 48])
  // A partial cap: 24pt of donor slack limits a 30pt gain; each donor gives its
  // own slack and lands exactly on the floor, never under it.
  expect(cappedPressSizes([60, 200, 60], 1, 0.15, 48)).toEqual([48, 224, 48])
  // The total is conserved with a cap too: 60 + 200 + 60 = 48 + 224 + 48.
  // A floor of 0 is the uncapped proportional model.
  const uncapped = standardPressWidths([100, 100, 100], 1, 0.15)
  cappedPressSizes([100, 100, 100], 1, 0.15, 0).forEach((size, index) => {
    expect(Math.abs(size - uncapped[index]!)).toBeLessThan(1e-9)
  })
  // No press (or an out-of-range index) passes the sizes through.
  expect(cappedPressSizes([100, 100, 100], -1, 0.15, 48)).toEqual([100, 100, 100])
})

// The resolver stays import-consistent with the component's consumers (the
// surface check guards against the exported signature drifting away).
test('resolver surface: exported colors shape matches the resolver contract', () => {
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
