/**
 * List — SwipeToDismiss's `threshold` on tests/fixtures/list-swipe-threshold.tsx: the caller's
 * travel gate, as a function of the row's laid-out width or as a number, in place of the
 * component's 56dp — and what the gate is applied to, the projected release: the travel plus a
 * fifth of the release velocity, which a pointer that RESTED before lifting does not carry. The
 * swipe's direction gate, its visible alternative, the offset reader and the dismissal REPORT rule
 * (the settle that lands alone reports) are ./list-playground.test.tsx's and ./list.test.tsx's.
 *
 * EVIDENCE BOUNDARY: the drag harness moves 10pt a frame, and nsh's `PanResponder` keeps that
 * speed as `vx` through a pause before the lift — so a gesture is placed by HOW it ends. A flick
 * (`drag`) lifts while it moves and projects its travel plus ~120pt: a 40pt drag lands near
 * 120–160, a 300pt one past 400. A drag held, waited out past `SWIPE_VELOCITY_STALE_MS` and lifted
 * (`dragAtRest`) projects its travel alone. The row follows the drag from its grant, which the
 * `panActivation` gate and the 10pt frame steps put two steps (~20pt) in, so the finger travels
 * that much further than the row. A row that stayed proves it is home by taking a press.
 */

import type { App, ViewLayout } from 'nsh/test'
import { expect, open, test } from 'nsh/test'
import { SWIPE_VELOCITY_STALE_MS } from '../../../src/components/list/swipe-to-dismiss'

const FIXTURE = '../../fixtures/list-swipe-threshold.tsx'
/** A short drag: under the default threshold as a travel, over it as a flick. */
const SHORT_DRAG = 40
/** Past the release velocity's freshness: a pointer held this long lifts at rest. */
const REST_MS = SWIPE_VELOCITY_STALE_MS + 50

/** A view's frame; a missing one fails the test naming the id. */
function frame(app: App, id: string): ViewLayout {
  const layout = app.layout(`id:${id}`)
  if (layout === null)
    throw new Error(`no view on screen matches id:${id}`)
  return layout
}

/** Drags the row by `x`, holds it at rest past the release velocity, and lifts it there; then lets the settle land. */
async function dragAtRest(app: App, id: string, x: number) {
  await app.dragAndHold(`id:${id}`, { x })
  await app.wait(REST_MS)
  await app.drop()
  await app.clock!.runFor(800)
}

test('threshold as a function of the width: a drag short of it springs home although the default would dismiss, and one past it dismisses', async () => {
  const app = await open(FIXTURE, { clock: {} })
  const width = frame(app, 'sw-wide').width
  // Short of nine tenths of the row's width: the row is held…
  await dragAtRest(app, 'sw-wide', -SHORT_DRAG)
  expect(app.shows('id:sw-wide')).toBe(true)
  expect(app.texts()).toContain('none dismissed · 3 left')
  // …and it is home, not left displaced: it takes a press.
  await app.press('id:sw-row-wide')
  await app.waitFor('text:wide')
  // Past it: the same gesture at rest, carrying the row its own width (the finger's travel, less
  // the two steps before the grant), dismisses on the travel alone.
  await dragAtRest(app, 'sw-wide', -(width + 20))
  await app.waitUntil(() => app.texts().includes('wide endToStart dismissed · 2 left'))
  expect(app.shows('id:sw-wide')).toBe(false)
})

test('threshold as a number: a full fling short of it never dismisses, and the row stays usable', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // The harness's fling-level swipe — a certain dismissal at the default threshold.
  await app.drag('id:sw-never', { x: -300 })
  await app.clock!.runFor(800)
  expect(app.shows('id:sw-never')).toBe(true)
  expect(app.texts()).toContain('none dismissed · 3 left')
  await app.press('id:sw-row-never')
  await app.waitFor('text:never')
})

test('the default threshold: the same short travel dismisses as a flick and returns when the pointer rested before lifting', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // At rest: the pointer held the row 40pt over, waited out the release velocity and lifted there.
  // The projection is the travel alone, under the 56dp threshold — where the speed the drag
  // harness moved at, kept as `vx` through the pause, projected it near 160 and dismissed it.
  await dragAtRest(app, 'sw-default', -SHORT_DRAG)
  expect(app.shows('id:sw-default')).toBe(true)
  expect(app.texts()).toContain('none dismissed · 3 left')
  // Home, not left displaced: the row takes a press.
  await app.press('id:sw-row-default')
  await app.waitFor('text:default')
  // A flick of the same travel lifts while it moves: the projection carries the release velocity
  // across the threshold. The pause, not the travel, is what held the row above.
  await app.drag('id:sw-default', { x: -SHORT_DRAG })
  await app.waitUntil(() => app.texts().includes('default endToStart dismissed · 2 left'))
  expect(app.shows('id:sw-default')).toBe(false)
})
