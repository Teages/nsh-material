/**
 * The Slider family's behavior half: the keyboard contract — the range
 * thumbs' per-thumb stepping and clamping, the PageUp/PageDown delta and its
 * pure table, keyboard activation not seeking to the track origin, and the
 * pure track-segment visibility and stop-grid rules.
 *
 * SPLIT: the family's suite is two files so the runner can parallelize
 * them. This file owns the keyboard walk and pure placement/grid math;
 * slider-b.test.tsx owns the
 * Expressive centers/vertical orientations (including the topToBottom flip),
 * the thumb/track render slots, the inset-icon slot and the token
 * definitions. No declaration is repeated across the two files.
 *
 * The prop combinations — the seek/drag report cadence, the step grid, range
 * mode's nearest-end grab and slot order, the role per thumb, the disabled
 * gate, the size/centered/vertical domains and the platform branches — are
 * `./slider-playground.test.tsx`'s, driven through `playgrounds/sliders/`.
 *
 * COLORS are not probed here: the active/inactive track, handle, stop and
 * value-indicator rows are DECLARED in `./tokens.ts`, and resolution is the
 * token core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `material-theme.test.tsx`, `token-node.test.tsx`) while the row ADDRESSES
 * are guarded once by `tests/foundation/token-naming.test.tsx`. A slider
 * renders no text of its own (every segment is View-drawn), so painted
 * pixels stay with `tools/screenshots/`.
 */

import { expect, open, test } from 'nsh/test'
import { sliderClampValue, sliderPageDelta } from '../../../src/components/slider'
import { sliderStopGrid } from '../../../src/components/slider/geometry'
import { sliderSegmentVisible } from '../../../src/components/slider/layout'

function segmentVisible(span: number, axisLength: number, gap: number, threshold: number): boolean {
  return sliderSegmentVisible({
    span,
    axisLength,
    gap,
    threshold,
  })
}

test('segment visibility: empty spans never render, pre-layout non-empty spans do', () => {
  expect(segmentVisible(0, 0, 0, 0)).toBe(false)
  expect(segmentVisible(-0.1, 100, 0, 8)).toBe(false)
  expect(segmentVisible(0.1, 0, 12, 8)).toBe(true)
  expect(segmentVisible(0.1, -1, 12, 8)).toBe(true)
})

test('segment visibility: strict threshold boundary per corner and gap', () => {
  // Trailing outer corner rows: XS 8dp, XL 28dp with the standard 12px thumb gap at a 100px axis.
  expect(segmentVisible(0.2, 100, 12, 8)).toBe(false)
  expect(segmentVisible(0.21, 100, 12, 8)).toBe(true)
  expect(segmentVisible(0.4, 100, 12, 28)).toBe(false)
  expect(segmentVisible(0.41, 100, 12, 28)).toBe(true)
  // Leading outer corner row (XS 8dp) at a 200px axis.
  expect(segmentVisible(0.1, 200, 12, 8)).toBe(false)
  expect(segmentVisible(0.101, 200, 12, 8)).toBe(true)
  // A widened custom thumb gap pushes the corner threshold out with it.
  expect(segmentVisible(0.32, 100, 24, 8)).toBe(false)
  expect(segmentVisible(0.33, 100, 24, 8)).toBe(true)
  expect(segmentVisible(0.52, 100, 24, 28)).toBe(false)
  expect(segmentVisible(0.53, 100, 24, 28)).toBe(true)
  // Active span in range/centered mode compares against its 2dp inner corner.
  expect(segmentVisible(0.25, 100, 23, 2)).toBe(false)
  expect(segmentVisible(0.26, 100, 23, 2)).toBe(true)
  // A standard single-mode active span instead compares against its outer corner.
  expect(segmentVisible(0.125, 100, 4.5, 8)).toBe(false)
  expect(segmentVisible(0.13, 100, 4.5, 8)).toBe(true)
})

test('stop grid: leading zero is owned by the end stop in range and centered modes', () => {
  const grid = (state: { range: boolean, centered?: boolean }) =>
    sliderStopGrid({
      min: 0,
      max: 100,
      step: 10,
      ...state,
    })
  expect(grid({ range: false })[0]).toBe(0)
  expect(grid({ range: false })).toEqual([
    0,
    0.1,
    0.2,
    0.3,
    0.4,
    0.5,
    0.6,
    0.7,
    0.8,
    0.9,
  ])
  expect(grid({ range: true })[0]).toBe(0.1)
  expect(grid({ range: false, centered: true })[0]).toBe(0.1)
  // The max end is always the trailing end stop's.
  const stepped = sliderStopGrid({
    min: 0,
    max: 100,
    step: 20,
    range: false,
  })
  expect(stepped).toEqual([0, 0.2, 0.4, 0.6, 0.8])
  expect(stepped).not.toContain(1)
})

test('range keyboard: the focused thumb steps alone and clamps at the other end', async () => {
  // `increment`/`decrement` cannot be fired headlessly; they call the SAME
  // `stepEnd` the arrow keys use, so the keyboard pins the arithmetic and
  // the per-thumb targeting. The fixture's first Tab stops: main, step,
  // then the range's TWO thumb elements (the root is not a stop).
  const app = await open('../../fixtures/slider.tsx', { platform: 'macos', clock: {} })
  for (let i = 0; i < 3; i++)
    await app.keyboard.press('tab')
  // The start thumb sits at the other end (80): right cannot cross it
  // (pinned Slider.kt:2891-2955: the start thumb's range is min..endValue).
  await app.keyboard.press('right')
  await app.waitFor('text:range range: 80..80')
  // Left moves only the start thumb.
  await app.keyboard.press('left')
  await app.waitFor('text:range range: 79..80')
  // Tab to the END thumb: left clamps at the start value, right moves it.
  await app.keyboard.press('tab')
  await app.keyboard.press('left')
  await app.waitFor('text:range range: 79..79')
  await app.keyboard.press('right')
  await app.waitFor('text:range range: 79..80')
  // Home/End map to the thumb's OWN range ends (pinned: the start thumb
  // Home=min, End=endValue; the end thumb Home=startValue, End=max).
  await app.keyboard.press('end')
  await app.waitFor('text:range range: 79..100')
  await app.keyboard.press('home')
  await app.waitFor('text:range range: 79..79')
})

test('vertical keyboard: Up increases and Down decreases; horizontal arrows do not step', async () => {
  const app = await open('../../fixtures/slider-vertical.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await app.keyboard.press('up')
  await app.waitFor('text:vertical value: 51')
  await app.keyboard.press('down')
  await app.waitFor('text:vertical value: 50')
  await app.keyboard.press('down')
  await app.waitFor('text:vertical value: 49')
  // Vertical sliders dispatch Up/Down; Left/Right are not consumed.
  await app.keyboard.press('left')
  await app.keyboard.press('right')
  expect(app.texts()).toContain('vertical value: 49')
})

test('a11y math: the reported value clamps a caller value into the slider range', () => {
  expect(sliderClampValue(-27, { min: 0, max: 100 })).toBe(0)
  expect(sliderClampValue(150, { min: 0, max: 100 })).toBe(100)
  expect(sliderClampValue(42, { min: 0, max: 100 })).toBe(42)
  expect(sliderClampValue(-25, { min: -50, max: 50 })).toBe(-25)
  expect(sliderClampValue(-75, { min: -50, max: 50 })).toBe(-50)
})

test('page step: the pinned PageUp/PageDown delta (clamp(intervals/10,1,10) steps)', () => {
  // The pinned scheme (Slider.kt:1101-1175): actualSteps = steps + 1
  // (100 when continuous), delta = range/actualSteps, page =
  // clamp(actualSteps/10, 1, 10), a page key moves page × delta. Our `step`
  // is the interval, so:
  // - continuous 0..100: 100 intervals → page 10 × 1 = 10
  expect(sliderPageDelta(0, 100)).toBe(10)
  // - continuous 0..10: 100 intervals → page 10 × 0.1 = 1 (10% of the range)
  expect(sliderPageDelta(0, 10)).toBe(1)
  // - continuous 50..150: still 10 (1% × 10)
  expect(sliderPageDelta(50, 150)).toBe(10)
  // - stepped 0..100 step 10: 10 intervals → page 1 × 10 = 10
  expect(sliderPageDelta(0, 100, 10)).toBe(10)
  // - stepped 0..100 step 20: 5 intervals → page clamps to 1 × 20 = 20
  expect(sliderPageDelta(0, 100, 20)).toBe(20)
  // - stepped 0..100 step 6: 16 intervals → Kotlin Int division 16/10 = 1
  //   (NOT a float 1.6) × the real interval 6 = 6 — a float page or a
  //   range/intervals delta would give 10 and snap to 12.
  expect(sliderPageDelta(0, 100, 6)).toBe(6)
  // - stepped 0..100 step 4: 25 intervals → 25/10 = 2 × 4 = 8 (a float page
  //   would give 2.5 × 4 = 10).
  expect(sliderPageDelta(0, 100, 4)).toBe(8)
})

test('page keys: a focused slider jumps by the pinned page, steps the grid and clamps', async () => {
  const app = await open('../../fixtures/slider.tsx', { platform: 'macos', clock: {} })
  // Main (0..100 continuous, initial 10): the first Tab stop.
  await app.keyboard.press('tab')
  await app.keyboard.press('pageup')
  await app.waitFor('text:main value: 20')
  await app.keyboard.press('pageup')
  await app.waitFor('text:main value: 30')
  await app.keyboard.press('pagedown')
  await app.waitFor('text:main value: 20')
  // The step slider (0..10 step 3, initial 3): 3 intervals → Kotlin Int
  // division 3/10 = 0 → clamped page 1 × the grid interval 3 = 3: 3 → 6.
  await app.keyboard.press('tab')
  await app.keyboard.press('pageup')
  await app.waitFor('text:step value: 6')
  await app.keyboard.press('pagedown')
  await app.waitFor('text:step value: 3')
  // Home/End still anchor (unchanged).
  await app.keyboard.press('end')
  await app.waitFor('text:step value: 9')
})

test('space does not seek to min: keyboard activation is consumed, not a press at the origin', async () => {
  const app = await open('../../fixtures/slider.tsx', { platform: 'macos', clock: {} })
  // Main (0..100 continuous, initial 10): the first Tab stop.
  await app.keyboard.press('tab')
  await app.keyboard.press('end')
  await app.waitFor('text:main value: 100')
  await app.waitFor('text:main picks: 1')
  await app.keyboard.press('space')
  const clock = app.clock
  if (!clock)
    throw new Error('expected a manual clock')
  await clock.runFor(50)
  // Space used to activate the press host. A press with no pointer seeks
  // to the track origin and writes min.
  expect(app.texts()).toContain('main value: 100')
  expect(app.texts()).toContain('main picks: 1')
})
