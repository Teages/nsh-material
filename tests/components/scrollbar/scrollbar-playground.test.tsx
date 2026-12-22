/**
 * ScrollArea / Scrollbar — the prop combinations, driven through the scrollbar
 * playground.
 *
 * The playground's knobs are the scroll area's props, so a combination is an
 * address (`fade=false&horizontal=true`) rather than a fixture row. What is
 * asserted is the component's: the overlay's a11y anatomy (no scrollbar role,
 * the content still in the tree), the fade timeline the visibility callback
 * reports (shown on a scroll, faded after the idle delay, held when `fade` is
 * off), the `showScrollbar` gate, and the interactive bar's press (a thumb drag
 * scrolls by the track ratio, a track press jumps) and hover (it shows the bar
 * and holds it) on both axes, read back from the laid-out frames. The thumb geometry (the pure resolver), the real
 * cross-axis frames and the keyboard/touch focus path are the fixture's suite
 * (`tests/components/scrollbar/scrollbar.test.tsx`), where an onLayout probe and
 * the first Tab stop are available. The playground's own wiring is
 * `playgrounds/scrollbar/scrollbar.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const ORIENTATIONS = [false, true] as const

function openScrollbar(
  params: Record<string, unknown> = {},
  options: Parameters<typeof openPlayground>[2] = {},
): Promise<App> {
  return openPlayground('scrollbar', params, options)
}

/** The bar's effective visibility, as the component reported it on each change. */
function visibility(app: App): unknown[] {
  return events(app, 'onScrollbarVisibilityChange').map(event => event.detail)
}

/** Scrolls the area along its axis (x for a horizontal row, y otherwise). */
async function scrollTo(app: App, distance: number): Promise<void> {
  await app.scroll('id:subject-scroll', distance)
  await app.wait(50)
}

test('a11y: the overlay is not a scrollbar control, and the content stays in the tree', async () => {
  // The overlay is a testable visual node that is not a scrollbar control and
  // carries no accessible name; the real scroll view's content is what
  // assistive technology reads (the root hides it with
  // accessibilityElementsHidden + importantForAccessibility — a hidden flag the
  // headless model lacks). The scroll view itself is a group, so the rows stay
  // inside it. The bar is drawn only while `showScrollbar` is on, and neither
  // case turns the area into a control.
  for (const horizontal of ORIENTATIONS) {
    for (const showScrollbar of [true, false]) {
      const app = await openScrollbar({ horizontal, showScrollbar })
      expect(app.count('role:scrollbar')).toBe(0)
      expect(app.count('role:group')).toBeGreaterThan(0)
      expect(app.shows('text:Row 1')).toBe(true)
      expect(app.shows('id:subject-bar')).toBe(showScrollbar)
    }
  }
})

test('fade: a scroll shows the bar and the idle delay fades it; fade=false holds it on', async () => {
  for (const horizontal of ORIENTATIONS) {
    // Measured, not yet shown: the bar has a geometry before any scroll (the
    // content is taller/wider than the viewport), and nothing is visible.
    const app = await openScrollbar({ horizontal })
    expect(app.shows('id:subject-bar')).toBe(true)
    expect(visibility(app)).toEqual([false])

    await scrollTo(app, 300)
    expect(visibility(app)).toEqual([false, true])

    // 400ms idle + 250ms fade: the effective visibility flips off.
    await app.clock!.runFor(700)
    expect(visibility(app)).toEqual([false, true, false])
    // The node stays mounted — only its visibility went away.
    expect(app.shows('id:subject-bar')).toBe(true)
  }

  // fade=false: the overflow alone keeps the bar shown, so the same idle
  // delay never reports it gone.
  for (const horizontal of ORIENTATIONS) {
    const app = await openScrollbar({ horizontal, fade: false })
    // A non-fading bar reports itself visible as soon as it has content to
    // scroll.
    expect(visibility(app)).toEqual([false, true])
    await scrollTo(app, 300)
    await app.clock!.runFor(700)
    expect(visibility(app)).toEqual([false, true])
    expect(app.shows('id:subject-bar')).toBe(true)
  }
})

test('showScrollbar: the gate removes the overlay and no scroll ever reports it visible', async () => {
  for (const horizontal of ORIENTATIONS) {
    const app = await openScrollbar({ horizontal, showScrollbar: false })
    await scrollTo(app, 300)
    expect(visibility(app)).toEqual([false])
    expect(app.shows('id:subject-bar')).toBe(false)
  }
})

/**
 * The area's scroll geometry, read from the real frames: the scroll view's
 * viewport, the content's extent (the first row's top to the last row's
 * bottom) and how far the content has moved along the axis. The frames are in
 * root points, a scrolled-out row's included, so a moved content still reads.
 */
function areaGeometry(app: App, horizontal: boolean) {
  const scroll = app.layout('id:subject-scroll')
  const first = app.layout('id:subject-row-1')
  const last = app.layout('id:subject-row-60')
  if (!scroll || !first || !last)
    throw new Error('the area laid out no scroll view or rows')
  return {
    contentSize: horizontal
      ? last.x + last.width - first.x
      : last.y + last.height - first.y,
    viewportSize: horizontal
      ? scroll.width
      : scroll.height,
    offset: horizontal
      ? scroll.x - first.x
      : scroll.y - first.y,
  }
}

/** Where the content is now along the axis, in whole points. */
function offsetOf(app: App, horizontal: boolean): number {
  return Math.round(areaGeometry(app, horizontal).offset)
}

/**
 * The track's numbers from the laid-out geometry, as the bar's resolver builds
 * them: the 2dp inset at each end, the 24dp minimum, the 0.9 maximum.
 */
function trackMath(app: App, horizontal: boolean) {
  const { contentSize, viewportSize } = areaGeometry(app, horizontal)
  const track = viewportSize - 4
  const thumb = Math.min(
    Math.max(24, track * 0.9),
    Math.max(24, (track * viewportSize) / contentSize),
  )
  return {
    track,
    thumb,
    travel: track - thumb,
    scroll: contentSize - viewportSize,
  }
}

/**
 * A point `on` along the track, in its own box: 2 across it (the knob view's
 * `thickness` is 4, so 2 is its middle; the box is half-open, its far edge is off).
 */
function onTrack(horizontal: boolean, on: number): { x: number, y: number } {
  return horizontal
    ? { x: on, y: 2 }
    : { x: 2, y: on }
}

/** One finger presses the track at `on` and lifts (two ticks: the down, then the up). */
function pressTrack(app: App, horizontal: boolean, on: number): Promise<void> {
  return app.touch([
    {
      id: 1,
      actions: [
        {
          type: 'down',
          target: 'id:subject-bar-track',
          position: onTrack(horizontal, on),
        },
        { type: 'up' },
      ],
    },
  ])
}

test('interactive: a thumb drag scrolls by the track ratio and a track press jumps, on both axes', async () => {
  for (const horizontal of ORIENTATIONS) {
    const app = await openScrollbar({ horizontal, interactive: true, fade: false })
    const { thumb, travel, scroll } = trackMath(app, horizontal)
    expect(travel).toBeGreaterThan(60)
    expect(offsetOf(app, horizontal)).toBe(0)
    // A finger lands on the resting thumb's middle (the track's own 0..thumb)
    // and drags 60: the grab offset is kept, so the thumb's start moves 60 of
    // its travel, and the content 60 / travel of what can scroll.
    await app.touch([
      {
        id: 1,
        actions: [
          {
            type: 'down',
            target: 'id:subject-bar-track',
            position: onTrack(horizontal, thumb / 2),
          },
        ],
      },
    ])
    await app.touch([
      {
        id: 1,
        actions: [
          {
            type: 'move',
            position: onTrack(horizontal, thumb / 2 + 60),
          },
        ],
      },
    ])
    await app.touch([
      {
        id: 1,
        actions: [
          { type: 'up' },
        ],
      },
    ])
    expect(offsetOf(app, horizontal)).toBe(Math.round((60 / travel) * scroll))
    // Further than the finger travelled: it was the thumb, not the content.
    expect(offsetOf(app, horizontal)).toBeGreaterThan(60)

    // A press beside the resting thumb centers the thumb on the pointer (its
    // start moves to half the thumb + 20 along); one at the track's very end
    // cannot center it any further and lands at the end of the scroll.
    const jumped = await openScrollbar({ horizontal, interactive: true, fade: false })
    const math = trackMath(jumped, horizontal)
    await pressTrack(jumped, horizontal, math.thumb + 20)
    expect(offsetOf(jumped, horizontal)).toBe(Math.round(((math.thumb / 2 + 20) / math.travel) * math.scroll))
    await pressTrack(jumped, horizontal, math.track - 1)
    expect(offsetOf(jumped, horizontal)).toBe(Math.round(math.scroll))
  }
})

test('interactive: the bar is still no scrollbar control, and the content stays in the tree', async () => {
  const app = await openScrollbar({ interactive: true, fade: false })
  expect(app.count('role:scrollbar')).toBe(0)
  expect(app.count('role:group')).toBeGreaterThan(0)
  expect(app.shows('text:Row 1')).toBe(true)
  expect(app.shows('id:subject-bar-track')).toBe(true)
})

test('interactive: a hover over the track shows the bar and keeps it; leaving lets it fade', async () => {
  // A desktop: the hover is a mouse's.
  const app = await openScrollbar({ interactive: true }, { platform: 'macos' })
  // Measured, not shown: nothing scrolled and nothing hovers yet.
  expect(visibility(app)).toEqual([false])
  // Over the track (its middle): the hidden bar wakes and is held.
  await app.hover('id:subject-bar-track')
  expect(visibility(app)).toEqual([false, true])
  // The idle delay passes under the pointer: still shown.
  await app.clock!.runFor(1000)
  expect(visibility(app)).toEqual([false, true])
  // Out of the bar, onto the content (its move reaches the area a frame
  // later): 400ms idle + 250ms fade, and it is gone.
  await app.hover('text:Row 2')
  await app.clock!.runFor(700)
  expect(visibility(app)).toEqual([false, true, false])
})
