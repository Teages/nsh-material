/**
 * List — SwipeToDismiss's `threshold` on tests/fixtures/list-swipe-threshold.tsx: the caller's
 * travel gate, as a function of the row's laid-out width or as a number, in place of the
 * component's 56dp. The swipe's direction gate, its visible alternative and the offset reader are
 * ./list-playground.test.tsx's and ./list.test.tsx's.
 *
 * EVIDENCE BOUNDARY: a release's projection is the travel plus a fifth of the release velocity, and
 * the drag harness moves at a speed of its own — so each case is placed clear of the band the
 * harness projects for that travel (a 40pt drag lands near 120–150, a near-full-width one past
 * 400), and the default threshold's own case is the control that says the same short drag is a
 * dismissal for it. A held-back row proves it is home by taking a press.
 */

import type { App, ViewLayout } from 'nsh/test'
import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/list-swipe-threshold.tsx'
/** A short drag: under the custom threshold, over the default one. */
const SHORT_DRAG = 40

/** A view's frame; a missing one fails the test naming the id. */
function frame(app: App, id: string): ViewLayout {
  const layout = app.layout(`id:${id}`)
  if (layout === null)
    throw new Error(`no view on screen matches id:${id}`)
  return layout
}

/** Drags the row by `x`, holds, and lifts it where it is; then lets the settle land. */
async function dragAtRest(app: App, id: string, x: number) {
  await app.dragAndHold(`id:${id}`, { x })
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
  // Past it: the same gesture, carried near the row's width, dismisses.
  await dragAtRest(app, 'sw-wide', -(width - 20))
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

test('the default threshold: the short drag the custom one held is a dismissal for it', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await dragAtRest(app, 'sw-default', -SHORT_DRAG)
  await app.waitUntil(() => app.texts().includes('default endToStart dismissed · 2 left'))
  expect(app.shows('id:sw-default')).toBe(false)
})
