/**
 * ScrollArea / Scrollbar — the prop combinations, driven through the scrollbar
 * playground.
 *
 * The playground's knobs are the scroll area's props, so a combination is an
 * address (`fade=false&horizontal=true`) rather than a fixture row. What is
 * asserted is the component's: the overlay's a11y anatomy (no scrollbar role,
 * the content still in the tree), the fade timeline the visibility callback
 * reports (shown on a scroll, faded after the idle delay, held when `fade` is
 * off) and the `showScrollbar` gate. The thumb geometry (the pure resolver), the
 * real cross-axis frames and the keyboard/touch focus path are the fixture's
 * suite (`tests/components/scrollbar/scrollbar.test.tsx`), where an onLayout
 * probe and the first Tab stop are available. The playground's own wiring is
 * `playgrounds/scrollbar/scrollbar.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const ORIENTATIONS = [false, true] as const

function openScrollbar(params: Record<string, unknown> = {}): Promise<App> {
  return openPlayground('scrollbar', params)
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
