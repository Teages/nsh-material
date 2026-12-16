/**
 * RichTooltip — the caller's `content` body, the hover `delay` and `disabled`, on
 * tests/fixtures/rich-tooltip-content.tsx. The persistence matrix, the dismissal paths, the single
 * open slot and the keyboard reveals of the TEXT pill are ./rich-tooltip.test.tsx's.
 *
 * EVIDENCE BOUNDARY: the announcement is the screen reader's channel and headless has no reader,
 * so `accessibilityLabel` is pinned by the source; what is asserted here is what it goes with — a
 * `content` body keeps its own press inside the pill, and the pill's own paths still close it. The
 * timers run on the manual clock: a delay is read as "not yet" before it and "shown" past it.
 */

import type { App } from 'nsh/test'
import { expect, open, test } from 'nsh/test'
import { TOOLTIP_WARM_WINDOW_MS } from '../../../src/components/tooltip/open-tooltips'

const FIXTURE = '../../fixtures/rich-tooltip-content.tsx'
/** The delayed rows' `delay` (the fixture's). */
const DELAY = 400

/** The fixture's counters (`c-rc`). */
function counters(app: App): string {
  return app.texts().find(text => text.startsWith('actions:')) ?? 'missing counters'
}

test('content: the caller\'s body renders in the pill in place of the text and keeps its own press; the action and Escape still close the pill', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.longPress('id:rc-content')
  await app.waitFor('id:rc-content-tooltip')
  // The body is the caller's, inside the pill, once.
  expect(app.count('id:rc-content-tooltip >> id:rc-body')).toBe(1)
  expect(app.texts()).toContain('Saved 2 minutes ago')
  // Its own control takes a press, and that press is no hide: the pill stays up.
  await app.press('id:rc-pin')
  await app.waitFor('text:actions:1 dismissals:0')
  expect(app.shows('id:rc-content-tooltip')).toBe(true)
  // The action row is still the pill's: it runs, and it closes.
  await app.press('id:rc-content-action')
  await app.waitFor('id:rc-content-action', { state: 'gone' })
  await app.waitFor('text:actions:2 dismissals:1')
  // Reopened, Escape closes it like any rich tooltip.
  await app.longPress('id:rc-content')
  await app.waitFor('id:rc-content-tooltip')
  await app.keyboard.press('escape')
  await app.waitFor('id:rc-content-tooltip', { state: 'gone' })
  await app.waitFor('text:actions:2 dismissals:2')
})

test('content under a headline: the headline keeps its row above the caller\'s body, with no text line between them', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.longPress('id:rc-mixed')
  await app.waitFor('id:rc-mixed-tooltip')
  expect(app.count('id:rc-mixed-tooltip >> text:Save status')).toBe(1)
  expect(app.count('id:rc-mixed-tooltip >> id:rc-mixed-body')).toBe(1)
  // The headline sits directly above the body it introduces: no line is drawn for the absent
  // `text` (an empty supporting line would open the 4dp gap and its own line box between them).
  const headline = app.layout('id:rc-mixed-tooltip >> text:Save status')
  const body = app.layout('id:rc-mixed-body')
  expect(headline).not.toBeNull()
  expect(body).not.toBeNull()
  expect(body!.y).toBe(headline!.y + headline!.height)
})

test('delay: no delay reveals on the hover at once; a delay reveals only once it has passed, and leaving first cancels the reveal or hides at once', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  // The control: without a `delay` the hover has revealed within a frame or two.
  await app.hover('id:rc-now-anchor')
  await app.clock!.runFor(50)
  expect(app.shows('id:rc-now-tooltip')).toBe(true)
  // …and the pointer leaving is the hide, at once (androidx `PointerEventType.Exit` →
  // `state.dismiss()`): 600ms carries the exit fade, where a 1500ms linger would still show it.
  await app.hover('id:rc-away')
  await app.clock!.runFor(600)
  expect(app.shows('id:rc-now-tooltip')).toBe(false)

  // The delayed one: nothing before the delay…
  await app.hover('id:rc-delay-anchor')
  await app.clock!.runFor(DELAY / 2)
  expect(app.shows('id:rc-delay-tooltip')).toBe(false)
  // …shown once it has passed…
  await app.clock!.runFor(DELAY / 2 + 50)
  await app.waitFor('id:rc-delay-tooltip')
  // …and closed by the pointer leaving, at once like the undelayed one's.
  await app.hover('id:rc-away')
  await app.clock!.runFor(600)
  expect(app.shows('id:rc-delay-tooltip')).toBe(false)

  // The pointer leaving before the delay cancels the reveal: nothing comes, even past the delay…
  await app.hover('id:rc-delay-anchor')
  await app.clock!.runFor(DELAY / 2)
  await app.hover('id:rc-away')
  await app.clock!.runFor(DELAY)
  expect(app.shows('id:rc-delay-tooltip')).toBe(false)
  // …and coming back INSIDE the old delay starts a fresh one: the leave cancelled the old timer, so
  // nothing reveals when that one would have been due, only a full delay after the return.
  await app.hover('id:rc-delay-anchor')
  await app.clock!.runFor(DELAY / 2)
  await app.hover('id:rc-away')
  await app.hover('id:rc-delay-anchor')
  await app.clock!.runFor(DELAY / 2 + 20)
  expect(app.shows('id:rc-delay-tooltip')).toBe(false)
  await app.clock!.runFor(DELAY / 2 + 50)
  await app.waitFor('id:rc-delay-tooltip')
})

/* The delay is a FRESH reveal's. A hover that follows another tooltip — while one is shown, or
 * within the warm window after one closed — is the pointer moving on from one tooltip to the next
 * (guidelines §Behavior's hand-off), and reveals at once. The window is the component's constant;
 * the clock is the manual one, so the gap is exactly what the test says. */
test('delay is a fresh reveal\'s: a hover within the warm window after another tooltip closed, or while one is shown, reveals at once; past the window the delay applies again', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  // Cold (nothing has shown on this screen): the delay applies.
  await app.hover('id:rc-delay-anchor')
  await app.clock!.runFor(DELAY / 2)
  expect(app.shows('id:rc-delay-tooltip')).toBe(false)
  await app.clock!.runFor(DELAY / 2 + 50)
  await app.waitFor('id:rc-delay-tooltip')
  // The hand-off: the pointer leaves and lands on the next anchor. The one before closed as the
  // pointer left it — inside the warm window — so the next reveals AT ONCE, though it carries the
  // same delay.
  await app.hover('id:rc-next-anchor')
  await app.clock!.runFor(50)
  expect(app.shows('id:rc-next-tooltip')).toBe(true)
  // Past the window: the pointer leaves (the tooltip closes) and waits the window out — the same
  // hover on the next anchor is a fresh reveal again, and waits the delay like the first one did.
  await app.hover('id:rc-away')
  await app.clock!.runFor(TOOLTIP_WARM_WINDOW_MS + 50)
  await app.hover('id:rc-next-anchor')
  await app.clock!.runFor(DELAY / 2)
  expect(app.shows('id:rc-next-tooltip')).toBe(false)
  await app.clock!.runFor(DELAY / 2 + 50)
  await app.waitFor('id:rc-next-tooltip')
  // While another is shown: the persistent tooltip a tap reveals stays up whatever the pointer
  // does, and the hover that comes over a delayed anchor is warm through it alone — it reveals at
  // once with no tooltip of its own having closed before.
  await app.hover('id:rc-away')
  await app.clock!.runFor(600)
  await app.press('id:rc-tap')
  await app.waitFor('id:rc-tap-action')
  await app.hover('id:rc-delay-anchor')
  await app.clock!.runFor(50)
  expect(app.shows('id:rc-delay-tooltip')).toBe(true)
})

test('disabled: while off the hover reveals nothing, and a tooltip that is showing hides at once — with no hide reported, and no return when back on', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  // The control: on, the hover shows the long-windowed tooltip.
  await app.hover('id:rc-off-anchor')
  await app.waitFor('id:rc-off-tooltip')
  // Turned off while it shows, it hides. A transient tooltip ignores an outside press, so only
  // the flag did it — and nothing reported a hide (the caller turned it off themselves).
  await app.press('id:dx-off')
  await app.waitFor('text:Tooltips off')
  await app.waitFor('id:rc-off-tooltip', { state: 'gone' })
  expect(counters(app)).toBe('actions:0 dismissals:0')
  // Turning it back on does not bring the old tooltip back: it was hidden, not merely covered.
  await app.press('id:dx-off')
  await app.waitFor('text:Tooltips on')
  await app.clock!.runFor(100)
  expect(app.shows('id:rc-off-tooltip')).toBe(false)
  // Off again: a fresh hover reveals nothing…
  await app.press('id:dx-off')
  await app.waitFor('text:Tooltips off')
  await app.hover('id:rc-away')
  await app.hover('id:rc-off-anchor')
  await app.clock!.runFor(600)
  expect(app.shows('id:rc-off-tooltip')).toBe(false)
  // …nor on the row without a delay…
  await app.hover('id:rc-away')
  await app.hover('id:rc-now-anchor')
  await app.clock!.runFor(600)
  expect(app.shows('id:rc-now-tooltip')).toBe(false)
  // …and back on, the same hover reveals again.
  await app.press('id:dx-off')
  await app.waitFor('text:Tooltips on')
  await app.hover('id:rc-away')
  await app.hover('id:rc-off-anchor')
  await app.waitFor('id:rc-off-tooltip')
  expect(counters(app)).toBe('actions:0 dismissals:0')
})

test('disabled: while off the long press, the tap and the keyboard focus reveal nothing, and each reveals again once back on', async () => {
  const app = await open(FIXTURE, { platform: 'macos', clock: {} })
  // Off.
  await app.press('id:dx-off')
  await app.waitFor('text:Tooltips off')
  await app.longPress('id:rc-tap')
  await app.clock!.runFor(600)
  expect(app.shows('id:rc-tap-tooltip')).toBe(false)
  await app.press('id:rc-tap')
  await app.clock!.runFor(600)
  expect(app.shows('id:rc-tap-tooltip')).toBe(false)
  // From a fresh start the second Tab lands on `rc-tap`'s wrapper (the toggle is the screen's first
  // pressable), and the focus reveals nothing while off.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.clock!.runFor(600)
  expect(app.shows('id:rc-tap-tooltip')).toBe(false)
  // No other wrapper revealed either: every tooltip on the screen is off.
  expect(app.texts()).not.toContain('Saved 2 minutes ago')
  expect(app.shows('id:rc-content-tooltip')).toBe(false)
  expect(app.shows('id:rc-mixed-tooltip')).toBe(false)
  // Back on. A press clears the keyboard focus, so the two Tabs land on the wrapper again, and
  // the focus coming onto it reveals.
  await app.press('id:dx-off')
  await app.waitFor('text:Tooltips on')
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.waitFor('id:rc-tap-tooltip')
  await app.keyboard.press('escape')
  await app.waitFor('id:rc-tap-tooltip', { state: 'gone' })
  // The tap reveals a persistent tooltip again, and so does the long press.
  await app.press('id:rc-tap')
  await app.waitFor('id:rc-tap-tooltip')
  await app.keyboard.press('escape')
  await app.waitFor('id:rc-tap-tooltip', { state: 'gone' })
  await app.longPress('id:rc-tap')
  await app.waitFor('id:rc-tap-tooltip')
  expect(counters(app)).toBe('actions:0 dismissals:2')
})
