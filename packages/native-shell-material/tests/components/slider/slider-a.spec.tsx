/**
 * The Slider family's behavior half: the enabled control reporting FIRST
 * (drag + center tap-seek with a change counter pinning continuous vs single
 * reports), the directional-drag window, step-grid snapping including the
 * non-divisible-range top, range mode (nearest-end grab, slot-order reports,
 * slot crossing), disabled gating and the platform branches.
 *
 * SPLIT: the family's suite is two files so the runner can parallelize
 * them. This file owns the reporting/snapping/range/gating behavior and the
 * platform branches; slider-b.spec.tsx owns the token definitions, the
 * Expressive centers/vertical orientations (including the topToBottom flip)
 * and the thumb/track render slots. No declaration is repeated across the
 * two files.
 *
 * COLORS are not probed here: the active/inactive track, handle, stop and
 * value-indicator rows are DECLARED in `./tokens.ts`, and resolution is the
 * token core's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `material-theme.spec.tsx`, `token-node.spec.tsx`) while the row ADDRESSES
 * are guarded once by `tests/foundation/token-naming.spec.tsx`. A slider
 * renders no text of its own (every segment is View-drawn), so painted
 * pixels stay with `tools/catalog-visual.mts`.
 *
 * Drag assertions use clamp-drags (±400/800pt, far past the track) or the
 * center tap-seek, so asserted values are exact regardless of the headless
 * screen width. The centered/vertical TRACK TOPOLOGIES stay View-drawn;
 * their VALUE MATH (axis mapping, mirroring, snapping, reporting) is what the
 * headless tests pin.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { sliderPageDelta } from '../../../src/components/slider'

/** Parses `"<id> picks: N"` out of the fixture's caption texts. */
function picksOf(texts: string[], id: string): number {
  const prefix = `${id} picks: `
  const line = texts.find(t => t.startsWith(prefix))
  return line
    ? parseInt(line.slice(prefix.length), 10)
    : -1
}

/** The one caption line with the given prefix (for window regexes). */
function lineOf(texts: string[], prefix: string): string | undefined {
  return texts.find(t => t.startsWith(prefix))
}

/**
 * Parses `"flip frame: WxH"` (the mounted SliderThumb bar's own laid-out
 * size, from its forwarded onLayout) out of the fixture's captions.
 */
/**
 * Parses `"flip pos: X,Y"` (the thumb anchor's page position, from the
 * fixture's measure() probe).
 */
test('enabled control reports FIRST: a clamp-drag walks the value with MANY reports; a center tap seeks 50 with EXACTLY one; a short drag lands in the directional window', async () => {
  const app = await open('./tests/fixtures/slider.tsx', { clock: {} })
  expect(app.texts()).toContain('main value: 10')
  // A drag far past the right end clamps to the max — and the counter
  // proves the CONTINUOUS reporting (a multi-frame drag reports per move;
  // the drag driver moves 10pt per frame, so 400pt ⇒ ~41 reports).
  await app.drag('id:slider-main', { x: 400, y: 0 })
  await app.waitFor('text:main value: 100')
  expect(picksOf(app.texts(), 'main')).toBeGreaterThan(20)
  // A center TAP seeks to mid-range (press taps the view's middle) —
  // exactly ONE report (the seek, not a drag stream).
  const before = picksOf(app.texts(), 'main')
  await app.press('id:slider-main')
  await app.waitFor('text:main value: 50')
  expect(picksOf(app.texts(), 'main')).toBe(before + 1)
  // A SHORT drag from center (+15pt) increases the value but cannot reach
  // the end for any plausible fixture width — the window (51..99) pins
  // monotone following without pinning px (the claim lands ~6-10pt into
  // the move, so exact values would be width-dependent).
  await app.drag('id:slider-main', { x: 15, y: 0 })
  const line = lineOf(app.texts(), 'main value: ')
  expect(line).toMatch(/^main value: (5[1-9]|[6-9]\d)$/)
})

test('step-grid snapping: min 0 / max 10 / step 3 clamps-drags to 0 and tops out at 9 — never the off-grid max', async () => {
  const app = await open('./tests/fixtures/slider.tsx', { clock: {} })
  expect(app.texts()).toContain('step value: 3')
  // Drag far left: the seek clamps to the first grid point.
  await app.drag('id:slider-step', { x: -400, y: 0 })
  await app.waitFor('text:step value: 0')
  // Drag far right: the grid (0,3,6,9) — NOT the max 10 — is the top
  // (the value is always ON the grid).
  await app.drag('id:slider-step', { x: 400, y: 0 })
  await app.waitFor('text:step value: 9')
  expect(app.texts()).not.toContain('step value: 10')
  expect(picksOf(app.texts(), 'step')).toBeGreaterThanOrEqual(2)
})

test('range mode: an exact tie takes slot 0 and HOLDS it; the report stays in slot order and slots may CROSS', async () => {
  const app = await open('./tests/fixtures/slider.tsx', { clock: {} })
  expect(app.texts()).toContain('range range: 80..80')
  // Both handles mount on 80, so a grab ANYWHERE ties nearestEnd exactly
  // (d0 == d1 ⇒ slot 0) and holds it for the whole gesture — the claim
  // lands a few points into the move, which cannot break a tie of equal
  // distances. Dragging right then drives slot 0 to 100, CROSSING slot
  // 1; the report stays in SLOT order (100..80), never sorted (80..100).
  await app.drag('id:slider-range', { x: 400, y: 0 })
  await app.waitFor('text:range range: 100..80')
  // A second gesture now picks the STRICTLY nearest end: grant ≈ center
  // puts slot 1 (at 0.8W) ~0.2W nearer than slot 0 (at 1.0W); dragging
  // left drives slot 1 to 0 — the other crossing.
  await app.drag('id:slider-range', { x: -400, y: 0 })
  await app.waitFor('text:range range: 100..0')
  expect(picksOf(app.texts(), 'range')).toBeGreaterThanOrEqual(2)
})

test('a11y contract: single sliders are one adjustable element; a range is one PER THUMB', async () => {
  // The hub's "It should have the slider role" maps to nsh's `adjustable`
  // (the framework's own slider/stepper role), named by the adjacent label.
  const app = await open('./tests/fixtures/slider.tsx', { clock: {} })
  expect(app.count('role:adjustable[row main]')).toBe(1)
  // A RANGE is TWO elements, one per thumb — the pinned source gives each
  // thumb its own semantics, contentDescription and focus
  // (Slider.kt:1440-1545 `rangeSliderStartThumbSemantics` /
  // `...EndThumbSemantics` + each thumb's focusable key-event box), and each
  // thumb's value range ends at the other thumb (Slider.kt:2891-3030). The
  // names are the caller's label plus the endpoint ("start" / "end").
  // Strings.SliderRangeStart/End are identifiers only; a label that
  // already says "range" is not repeated.
  expect(app.count('id:slider-range >> role:adjustable')).toBe(2)
  expect(app.count('role:adjustable[row range, start]')).toBe(1)
  expect(app.count('role:adjustable[row range, end]')).toBe(1)
  // The root is a plain press host now (`accessible={false}` keeps iOS from
  // merging the subtree into one element) — it is not an element.
  expect(app.count('role:adjustable[row range]')).toBe(0)
})

test('range keyboard: the focused thumb steps alone and clamps at the other end', async () => {
  // `increment`/`decrement` cannot be fired headlessly; they call the SAME
  // `stepEnd` the arrow keys use, so the keyboard pins the arithmetic and
  // the per-thumb targeting. The fixture's first Tab stops: main, step,
  // then the range's TWO thumb elements (the root is not a stop).
  const app = await open('./tests/fixtures/slider.tsx', { platform: 'macos', clock: {} })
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
  const app = await open('./tests/fixtures/slider.tsx', { platform: 'macos', clock: {} })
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
  const app = await open('./tests/fixtures/slider.tsx', { platform: 'macos', clock: {} })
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

test('disabled: rejects presses, reports enabled=false, and its value freezes (gating asserted AFTER the enabled rows report)', async () => {
  const app = await open('./tests/fixtures/slider.tsx', { clock: {} })
  // The enabled rows of this same fixture report (the inert-control
  // lesson: gating tests are meaningless against an inert component).
  await app.drag('id:slider-main', { x: 400, y: 0 })
  await app.waitFor('text:main value: 100')
  // The disabled row: the press host refuses, the caption freezes.
  expect(app.enabled('id:slider-off')).toBe(false)
  await expect(() => app.press('id:slider-off')).rejects.toThrow()
  expect(app.texts()).toContain('off value: 40')
  expect(app.texts()).toContain('off picks: 0')
})

test('platform branches: android and web drag, seek and report without error (the slider has NO ripple branch — its pressed cue is the handle narrowing)', async () => {
  const android = await open('./tests/fixtures/slider.tsx', { clock: {}, platform: 'android' })
  await android.drag('id:slider-main', { x: 400, y: 0 })
  await android.waitFor('text:main value: 100')
  await android.press('id:slider-main')
  await android.waitFor('text:main value: 50')

  const web = await open('./tests/fixtures/slider.tsx', { clock: {}, platform: 'web' })
  await web.drag('id:slider-main', { x: 400, y: 0 })
  await web.waitFor('text:main value: 100')
  // The labeled row's drag mounts the transient value indicator (its
  // enter/exit fade is an Animated visual, asserted via the token DATA —
  // not gated here).
  await web.drag('id:slider-labeled', { x: 200, y: 0 })
})
