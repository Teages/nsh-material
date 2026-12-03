/**
 * IconButton — the 48dp touch target on the real hit surface.
 *
 * The hit surface is what a headless step cannot ask: `app.press` delivers to the view the selector
 * names (`nsh-testing`'s `press_with`), so only a host hit-tests what a press outside a box
 * reaches. This suite calibrates itself (a press on the AREA at the button's centre reaches the
 * button on a host with a hit test, and the area headless) and asserts the ring rows only where
 * they can be observed, keeping the geometry and the wiring for the headless run.
 *
 * Run: `nsh test tests/components/button/icon-button-web-hit.test.tsx`
 *      `nsh test tests/components/button/icon-button-web-hit.test.tsx --target web`
 *      `nsh test tests/components/button/icon-button-web-hit.test.tsx --target macos`
 *
 * What it pins: the press host is the DRAWN box and `hitSlop` grows it to 48 on every platform, so
 * a 40dp `sm` takes a press 2pt outside each edge and not 5pt outside, and a 28x32 `xs`/narrow
 * takes one 8pt outside and not 12pt outside (the two-axis lift: 28 + 2x10 = 48 wide). Before
 * 0.8.0's web `hitSlop` the same target was a transparent 48dp host with the face inset onto it,
 * which is why the old web branch translated the ink's press point (`ripple.inFrame`) and painted
 * its own hover/focus/ring/pressed state — the face was not the focus stop and could not carry
 * `focusVisibleStyle`.
 *
 * The ink's frame is the same assertion: `id:<testID>-face` (the clipped layer the ink fills, and
 * the layer whose `onLayout` sizes it) is the host's box, so the ink's size is the drawn box and a
 * press point needs no inset. The ripple's own origin math is `tests/foundation/ripple.test.tsx`'s.
 *
 * Release: a press in the ring is a down AND an up there (`onPress` fires), which is the
 * release-inside-the-slop rule. The runtime cancels a press once the pointer is more than 10pt from
 * where it went down, so the drag rows pin that threshold; the wider tolerance (`box + slop + 8`)
 * is unreachable from `app.drag`, which starts at a view's middle.
 *
 * Hover: the host takes the hover (asserted where the platform has a mouse); the state layer's
 * paint is the engine's `hoverStyle`/`focusStyle` now, so its look is `screenshots/`' and the
 * pilot's capture A/B's, and the state rows resolve in `./button.test.tsx`.
 */

import type { App } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/icon-button-web-hit.tsx'

/** The fixture's caption, as numbers: `sm=0 xs=0 neighbor=0 area=0`. */
function counts(app: App): Record<string, number> {
  const line = app.texts().find(text => text.startsWith('sm=')) ?? ''
  const out: Record<string, number> = {}
  for (const part of line.split(' ')) {
    const [key, value] = part.split('=')
    out[key] = Number(value)
  }
  return out
}

/** Who a step reached, as the counters that moved: `sm+1`, two of them joined, or `none`. */
function moved(before: Record<string, number>, after: Record<string, number>): string {
  return Object.keys(after)
    .filter(key => after[key] !== before[key])
    .map(key => `${key}+${after[key] - before[key]}`)
    .join(' ') || 'none'
}

/** A layout as `x,y wxh`, for comparing boxes as one string. */
function box(layout: { x: number, y: number, width: number, height: number } | null): string {
  return layout == null
    ? 'none'
    : `${layout.x},${layout.y} ${layout.width}x${layout.height}`
}

test('the 48dp target is the drawn box grown by hitSlop, on the real hit surface', async () => {
  const app = await open(FIXTURE, { clock: {}, width: 420, height: 400 })

  // The drawn boxes, read rather than assumed: each host and the layer the ink fills are one box.
  const sm = app.layout('id:ib')!
  const smFace = app.layout('id:ib-face')!
  const xs = app.layout('id:ib-xs')!
  const xsFace = app.layout('id:ib-xs-face')!
  const neighbor = app.layout('id:neighbor')!
  expect(box(sm)).toBe('80,80 40x40')
  expect(box(smFace)).toBe('80,80 40x40')
  expect(box(xs)).toBe('80,160 28x32')
  expect(box(xsFace)).toBe('80,160 28x32')
  expect(box(neighbor)).toBe('128,80 40x40')

  const rows: { name: string, actual: string }[] = []
  const press = async (name: string, x: number, y: number) => {
    const before = counts(app)
    await app.press('id:area', {
      position: { x, y },
    })
    rows.push({
      name,
      actual: moved(before, counts(app)),
    })
    return rows[rows.length - 1].actual
  }

  const smRight = sm.x + sm.width
  const smBottom = sm.y + sm.height
  const smMidX = sm.x + sm.width / 2
  const smMidY = sm.y + sm.height / 2
  const xsRight = xs.x + xs.width
  const xsBottom = xs.y + xs.height
  const xsMidX = xs.x + xs.width / 2
  const xsMidY = xs.y + xs.height / 2

  // Calibration: the ring rows only mean something where a host hit-tests. Headless hands the
  // press to the area the step named.
  const hitTest = await press('in-box', smMidX, smMidY) === 'sm+1'

  if (hitTest) {
    // `sm` is 40x40: the ring is 4pt (48 - 40), so 2pt outside each edge lands, 5pt does not.
    expect(await press('sm-ring-top', smMidX, sm.y - 2)).toBe('sm+1')
    expect(await press('sm-ring-left', sm.x - 2, smMidY)).toBe('sm+1')
    expect(await press('sm-ring-bottom', smMidX, smBottom + 2)).toBe('sm+1')
    expect(await press('sm-ring-right', smRight + 2, smMidY)).toBe('sm+1')
    expect(await press('sm-past-top', smMidX, sm.y - 5)).toBe('area+1')
    expect(await press('sm-past-left', sm.x - 5, smMidY)).toBe('area+1')
    expect(await press('sm-past-bottom', smMidX, smBottom + 5)).toBe('area+1')
    // 5pt right of the button is still 3pt short of the neighbor, which sits 8pt away.
    expect(await press('sm-past-right', smRight + 5, smMidY)).toBe('area+1')
    expect(await press('sm-far-top', smMidX, sm.y - 30)).toBe('area+1')

    // `xs`/narrow is 28x32: the lift is the wider 10pt (28 + 2x10 = 48), on both axes.
    expect(await press('xs-ring-top', xsMidX, xs.y - 8)).toBe('xs+1')
    expect(await press('xs-ring-left', xs.x - 8, xsMidY)).toBe('xs+1')
    expect(await press('xs-ring-bottom', xsMidX, xsBottom + 8)).toBe('xs+1')
    expect(await press('xs-ring-right', xsRight + 8, xsMidY)).toBe('xs+1')
    expect(await press('xs-past-top', xsMidX, xs.y - 12)).toBe('area+1')
    expect(await press('xs-past-left', xs.x - 12, xsMidY)).toBe('area+1')
    expect(await press('xs-past-bottom', xsMidX, xsBottom + 12)).toBe('area+1')
    expect(await press('xs-past-right', xsRight + 12, xsMidY)).toBe('area+1')
    expect(await press('xs-far-top', xsMidX, xs.y - 30)).toBe('area+1')

    // The neighbor is its own target: neither the button nor its ring takes it.
    expect(await press('neighbor-centre', neighbor.x + neighbor.width / 2, smMidY)).toBe('neighbor+1')

    // A press that wobbles 10pt still presses (it stays in the box); 20pt is cancelled.
    for (const [name, dy, expected] of [
      ['drag-10', -10, 'sm+1'],
      ['drag-20', -20, 'none'],
      ['drag-24', -24, 'none'],
    ] as [string, number, string][]) {
      const before = counts(app)
      await app.drag('id:ib', { x: 0, y: dy })
      rows.push({
        name,
        actual: moved(before, counts(app)),
      })
      expect(rows[rows.length - 1].actual).toBe(expected)
    }

    // The hover state layer and the icon's hovered row are the engine's and the signal's now; what
    // a step can say is that the host is the view under the pointer (its paint is `screenshots/`'
    // and the pilot's capture A/B's: the state rows resolve in `./button.test.tsx`).
    await app.hover('id:ib')
    await app.hover('id:area')
  }
  else {
    // Headless: the selectors are the wiring, and every step lands in the drawn box.
    const beforeWiring = counts(app)
    await app.press('id:ib')
    await app.press('id:ib-xs')
    await app.press('id:neighbor')
    rows.push({
      name: 'wiring',
      actual: moved(beforeWiring, counts(app)),
    })
    expect(rows[rows.length - 1].actual).toBe('sm+1 xs+1 neighbor+1')
  }

  // Every row, in one place, so a failure names the probe it broke.
  const expected = hitTest
    ? [
        'in-box=sm+1',
        'sm-ring-top=sm+1',
        'sm-ring-left=sm+1',
        'sm-ring-bottom=sm+1',
        'sm-ring-right=sm+1',
        'sm-past-top=area+1',
        'sm-past-left=area+1',
        'sm-past-bottom=area+1',
        'sm-past-right=area+1',
        'sm-far-top=area+1',
        'xs-ring-top=xs+1',
        'xs-ring-left=xs+1',
        'xs-ring-bottom=xs+1',
        'xs-ring-right=xs+1',
        'xs-past-top=area+1',
        'xs-past-left=area+1',
        'xs-past-bottom=area+1',
        'xs-past-right=area+1',
        'xs-far-top=area+1',
        'neighbor-centre=neighbor+1',
        'drag-10=sm+1',
        'drag-20=none',
        'drag-24=none',
      ]
    // Headless: the press lands on the view the step named, so the box is not the question.
    : ['in-box=area+1', 'wiring=sm+1 xs+1 neighbor+1']
  expect(rows.map(row => `${row.name}=${row.actual}`).join(' ')).toBe(expected.join(' '))
})
