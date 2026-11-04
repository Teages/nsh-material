/**
 * Cross-family integration: the slider gesture model that needs THIS fixture's
 * shape — a non-zero min with a step grid that overruns the max, the
 * gesture-claim direction rules, and the keyboard walk (the headless API cannot
 * SET focus, so the keyboard tests need the fixture's tab order).
 *
 * Each test opens `../packages/native-shell-material/tests/fixtures/library.tsx` (relative to this
 * file — `open` resolves entries against the test file, so `nsh test` works
 * from the repo root) and asserts the controlled state the fixture echoes into
 * caption texts.
 *
 * The rest of the former monolithic library.spec.tsx lives one file per
 * contract: library-date-picker / -date-range-picker / -time-picker (picker
 * boundaries), library-snackbar (host queue timing), library-escape (Escape
 * closes only the topmost overlay), library-keyboard (tabs arrows),
 * library-tristate (child-driven recompute) and library-tooltip (mid-show policy
 * flips). Plain toggles, echoes and open/close round-trips live with their
 * families (tests/components/<family>).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

// --- Slider -----------------------------------------------------------------
//
// The family suites (tests/components/slider/slider-{a,b}.spec.tsx) pin tap-seek, clamp-drag
// reporting, step-grid snapping on a divisible range, disabled gating and
// range-crossing. What only THIS fixture has: a non-zero min with a step
// grid that overruns the max, the gesture-claim direction rules, and the
// keyboard walk (the headless API cannot SET focus, so the keyboard tests
// need this fixture's tab order; see the Keyboard section below).

//
// `app.drag` lands the finger at the view's middle (the track is 358pt
// wide in the fixture: 390 − 2×16 padding), so a drag's grant seeks to the
// middle first and the moves continue from there. The captions echo the
// controlled value after every seek.

const TRACK = 358 // fixture track width in points
const HALF = TRACK / 2 // the drag's landing point, and 50% of every range

const pointsFor = (fraction: number) => Math.round(fraction * TRACK) - HALF

test('slider with a non-zero min snaps to the last in-range step', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  expect(app.texts()).toContain('Offset: 20')
  // 20–80 by 7: 20, 27, … 76 are in range; the step grid's next value (83)
  // is not, so a seek to the very end reports 76 — the nearest step to 80
  // within the range — and never 80 or 83.
  await app.drag('id:fx-slider-offset', {
    x: pointsFor(1),
  })
  await app.waitFor('text:Offset: 76')
  // And a drag to the start edge reports the min itself.
  await app.drag('id:fx-slider-offset', { x: -TRACK })
  await app.waitFor('text:Offset: 20')
})

test('a mostly vertical drag starting on the slider never seeks', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  expect(app.texts()).toContain('Drag: 0')
  // 4pt across is under the 6pt claim threshold and 160pt down is far from
  // horizontal intent: the slider must not claim, so nothing seeks — the
  // surrounding Scroll scrolls the page instead.
  await app.drag('id:fx-slider-drag', { x: 4, y: 160 })
  expect(app.texts()).toContain('Drag: 0')
  // 8pt across clears the threshold but is still vertically dominated:
  // dominance decides, not the threshold alone.
  await app.drag('id:fx-slider-drag', { x: 8, y: 160 })
  expect(app.texts()).toContain('Drag: 0')
})

test('a drag with horizontal intent claims and follows', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {} })
  expect(app.texts()).toContain('Drag: 0')
  // 40pt right vs 8pt down: horizontal intent dominates, the slider claims
  // and keeps the touch. The grant (the first claim) seeks to where the
  // finger then is — the view's middle, 50 — and the moves continue from
  // there: 50 + 40/358·100 = 61.2 → the nearest step of 5 is 60.
  await app.drag('id:fx-slider-drag', { x: 40, y: 8 })
  await app.waitFor('text:Drag: 60')
})

test('slider keyboard: arrows step and home/end anchor while focused', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('Level: 20')
  // First Tab stop in the fixture (tree order): the fx-slider root.
  await app.keyboard.press('tab')
  await app.keyboard.press('right')
  expect(app.texts()).toContain('Level: 21')
  await app.keyboard.press('left')
  expect(app.texts()).toContain('Level: 20')
  await app.keyboard.press('end')
  expect(app.texts()).toContain('Level: 100')
  await app.keyboard.press('home')
  expect(app.texts()).toContain('Level: 0')
})

test('slider keyboard respects the step grid and stays on it', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
  // The capped slider's range is NOT on the step grid (min 0 max 10 step
  // 6 — in-range steps 0 and 6 only), exercising clampStep on every key.
  // It is the third Tab stop: fx-slider, fx-slider-drag, fx-slider-capped.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('end')
  expect(app.texts()).toContain('Capped: 6')
  await app.keyboard.press('left')
  expect(app.texts()).toContain('Capped: 0')
  // `left` at min clamps — no wraparound, no change.
  await app.keyboard.press('left')
  expect(app.texts()).toContain('Capped: 0')
})

test('slider keyboard does nothing while disabled', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
  // Fifth stop: the disabled slider (fx-slider, drag, capped, offset).
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  await app.keyboard.press('end')
  await app.keyboard.press('right')
  expect(app.texts()).toContain('Frozen: 40 · 0')
})
