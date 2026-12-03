/**
 * FAB — the 48dp touch target on the real hit surface.
 *
 * The hit surface is what a headless step cannot ask: `app.press` delivers to the view the selector
 * names (`nsh-testing`'s `press_with`), so only a host hit-tests what a press outside a box
 * reaches. This suite therefore calibrates itself (a press on the AREA at the FAB's centre reaches
 * the FAB on a host with a hit test, and the area headless) and asserts the ring rows only where
 * they can be observed, keeping the geometry and the wiring for the headless run.
 *
 * Run: `nsh test tests/components/fab/fab-web-hit.test.tsx`
 *      `nsh test tests/components/fab/fab-web-hit.test.tsx --target web`
 *      `nsh test tests/components/fab/fab-web-hit.test.tsx --target macos`
 *
 * What it pins: the press host is the DRAWN box (40dp) and `hitSlop` grows it to 48 on every
 * platform, so a press 2pt outside each edge lands on the FAB, 5pt outside does not, and neither
 * the area nor the neighbor beside it takes a ring press. Before 0.8.0's web `hitSlop` the same
 * target was a transparent 48dp host with the face inset by 4pt, which is why the old web branch
 * translated the press point (`fabTouchInset`) and painted its own state layers.
 *
 * The ink's frame is the same assertion: `id:fab-face` (the clipped layer the ink fills, and the
 * layer whose `onLayout` sizes it) is the host's box, so the ink's size is the drawn box and a
 * press point needs no inset. The ripple's own origin math is `tests/foundation/ripple.test.tsx`'s.
 *
 * Release: a press in the ring is a down AND an up there (`onPress` fires), which is the
 * release-inside-the-slop rule. The runtime cancels a press once the pointer is more than 10pt
 * from where it went down, so the drag rows pin that threshold; the wider tolerance
 * (`box + slop + 8`) is unreachable from `app.drag`, which starts at a view's middle.
 */

import type { App } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/fab-web-hit.tsx'

/** The fixture's caption, as numbers: `fab=0 neighbor=0 area=0`. */
function counts(app: App): Record<string, number> {
  const line = app.texts().find(text => text.startsWith('fab=')) ?? ''
  const out: Record<string, number> = {}
  for (const part of line.split(' ')) {
    const [key, value] = part.split('=')
    out[key] = Number(value)
  }
  return out
}

/** Who a step reached, as the counters that moved: `fab+1`, two of them joined, or `none`. */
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

const FAB_BOX = '60,60 40x40'

test('the 48dp target is the drawn box grown by hitSlop, on the real hit surface', async () => {
  const app = await open(FIXTURE, { clock: {}, width: 420, height: 300 })

  // The drawn box, read rather than assumed: the host and the layer the ink fills are one box.
  const host = app.layout('id:fab')!
  const face = app.layout('id:fab-face')!
  const neighbor = app.layout('id:neighbor')!
  expect(box(host)).toBe(FAB_BOX)
  // The ink's frame is the drawn box: same origin, same size (no 4pt inset to translate).
  expect(box(face)).toBe(FAB_BOX)
  expect(box(neighbor)).toBe('108,60 40x40')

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

  const midX = host.x + host.width / 2
  const midY = host.y + host.height / 2
  const right = host.x + host.width
  const bottom = host.y + host.height

  // Calibration: the ring rows only mean something where a host hit-tests. Headless hands the
  // press to the area the step named.
  const hitTest = await press('in-box', midX, midY) === 'fab+1'

  if (hitTest) {
    // The ring is 4pt (48 - 40): 2pt outside each edge lands on the FAB, 5pt outside does not.
    expect(await press('ring-top', midX, host.y - 2)).toBe('fab+1')
    expect(await press('ring-left', host.x - 2, midY)).toBe('fab+1')
    expect(await press('ring-bottom', midX, bottom + 2)).toBe('fab+1')
    expect(await press('ring-right', right + 2, midY)).toBe('fab+1')
    expect(await press('past-top', midX, host.y - 5)).toBe('area+1')
    expect(await press('past-left', host.x - 5, midY)).toBe('area+1')
    expect(await press('past-bottom', midX, bottom + 5)).toBe('area+1')
    // 5pt right of the FAB is still 2pt short of the neighbor, which sits 8pt away.
    expect(await press('past-right', right + 5, midY)).toBe('area+1')
    expect(await press('far-top', midX, host.y - 30)).toBe('area+1')
    // The neighbor is its own target: neither the FAB nor its ring takes it.
    expect(await press('neighbor-centre', neighbor.x + neighbor.width / 2, midY)).toBe('neighbor+1')

    // A press that wobbles 10pt still presses (it stays in the box); 20pt is cancelled.
    for (const [name, dy, expected] of [
      ['drag-10', -10, 'fab+1'],
      ['drag-20', -20, 'none'],
      ['drag-24', -24, 'none'],
    ] as [string, number, string][]) {
      const before = counts(app)
      await app.drag('id:fab', { x: 0, y: dy })
      rows.push({
        name,
        actual: moved(before, counts(app)),
      })
      expect(rows[rows.length - 1].actual).toBe(expected)
    }
  }
  else {
    // Headless: the selectors are the wiring, and every step lands in the drawn box.
    const beforeWiring = counts(app)
    await app.press('id:fab')
    await app.press('id:neighbor')
    rows.push({
      name: 'wiring',
      actual: moved(beforeWiring, counts(app)),
    })
    expect(rows[rows.length - 1].actual).toBe('fab+1 neighbor+1')
  }

  // Every row, in one place, so a failure names the probe it broke.
  const expected = hitTest
    ? [
        'in-box=fab+1',
        'ring-top=fab+1',
        'ring-left=fab+1',
        'ring-bottom=fab+1',
        'ring-right=fab+1',
        'past-top=area+1',
        'past-left=area+1',
        'past-bottom=area+1',
        'past-right=area+1',
        'far-top=area+1',
        'neighbor-centre=neighbor+1',
        'drag-10=fab+1',
        'drag-20=none',
        'drag-24=none',
      ]
    // Headless: the press lands on the view the step named, so the box is not the question.
    : ['in-box=area+1', 'wiring=fab+1 neighbor+1']
  expect(rows.map(row => `${row.name}=${row.actual}`).join(' ')).toBe(expected.join(' '))
})
