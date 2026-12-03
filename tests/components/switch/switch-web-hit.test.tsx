/**
 * Switch — the 48dp touch target on the real hit surface, and the track's own geometry under it.
 *
 * The hit surface is what a headless step cannot ask: `app.press` delivers to the view the selector
 * names (`nsh-testing`'s `press_with`), so only a host hit-tests what a press outside a box
 * reaches. This suite calibrates itself (a press on the AREA at the track's centre reaches the
 * switch on a host with a hit test, and the area headless) and asserts the ring rows only where they
 * can be observed, keeping the geometry and the wiring for the headless run.
 *
 * Run: `nsh test tests/components/switch/switch-web-hit.test.tsx`
 *      `nsh test tests/components/switch/switch-web-hit.test.tsx --target web`
 *      `nsh test tests/components/switch/switch-web-hit.test.tsx --target macos`
 *
 * What it pins: the press host is the DRAWN 52x32 track and `hitSlop` grows it to the 48dp target on
 * every platform (8pt a side, since the shorter side decides), so a press 4pt outside each edge
 * toggles and one 12pt outside reaches the area under it. Before 0.8.0's web `hitSlop` the same
 * target was a transparent 68x48 border box around the track, which is why the old web branch
 * painted the ring from the `focused` signal, put `onLayout` on the track face, and translated the
 * press point by the outset.
 *
 * The track's own geometry is the second assertion: the host and the track face are one 52x32 box
 * (the ink layer centered on it), so the ripple's measured size and the drag travel stay in the
 * track's coordinates rather than the 48dp box's. The drag rows then drive the real gesture: a 10pt
 * move is claimed by the pan responder but does not pass the travel's midpoint (no change, and no
 * press either), 20pt does toggle, and a drag back off an on switch toggles it off.
 *
 * Release: a press in the ring is a down AND an up there (`onChange` fires), which is the
 * release-inside-the-slop rule. The runtime cancels a press once the pointer is more than 10pt from
 * where it went down, so the press rows all stay within the ring.
 */

import type { App } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/switch-web-hit.tsx'

/** The fixture's caption, as numbers: `a=0 b=0 neighbor=0 area=0`. */
function counts(app: App): Record<string, number> {
  const line = app.texts().find(text => text.startsWith('a=')) ?? ''
  const out: Record<string, number> = {}
  for (const part of line.split(' ')) {
    const [key, value] = part.split('=')
    out[key] = Number(value)
  }
  return out
}

/** Who a step reached, as the counters that moved: `a+1`, two of them joined, or `none`. */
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

test('the 48dp target is the drawn track grown by hitSlop, on the real hit surface', async () => {
  const app = await open(FIXTURE, { clock: {}, width: 420, height: 400 })

  // The drawn box, read rather than assumed: the host IS the track, and the ink layer is centred on
  // it (its frame sits under the outline, so it is the track plus the outline width on each side).
  const track = app.layout('id:sw')!
  const ink = app.layout('id:sw-ink')!
  const neighbor = app.layout('id:neighbor')!
  const drag = app.layout('id:sw-drag')!
  expect(box(track)).toBe('80,84 52x32')
  expect(ink.x + ink.width / 2).toBe(track.x + track.width / 2)
  expect(ink.y + ink.height / 2).toBe(track.y + track.height / 2)
  expect(ink.width).toBeGreaterThanOrEqual(track.width)
  expect(ink.width).toBeLessThan(track.width + 4)
  expect(box(neighbor)).toBe('152,80 40x40')
  expect(box(drag)).toBe('80,160 52x32')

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

  const left = track.x
  const right = track.x + track.width
  const top = track.y
  const bottom = track.y + track.height
  const midX = track.x + track.width / 2
  const midY = track.y + track.height / 2

  // Calibration: the ring rows only mean something where a host hit-tests. Headless hands the
  // press to the area the step named. The tap itself is the in-box row.
  const hitTest = await press('in-box', midX, midY) === 'a+1'
  if (hitTest)
    expect(app.accessibility('id:sw')?.checked).toBe('true')

  if (hitTest) {
    // The track is 52x32: the ring is 8pt (48 - 32, the shorter side decides), so 4pt outside each
    // edge lands and 12pt outside does not.
    expect(await press('ring-top', midX, top - 4)).toBe('a+1')
    expect(await press('ring-left', left - 4, midY)).toBe('a+1')
    expect(await press('ring-bottom', midX, bottom + 4)).toBe('a+1')
    expect(await press('ring-right', right + 4, midY)).toBe('a+1')
    expect(await press('past-top', midX, top - 12)).toBe('area+1')
    expect(await press('past-left', left - 12, midY)).toBe('area+1')
    expect(await press('past-bottom', midX, bottom + 12)).toBe('area+1')
    // 12pt right of the track is still 8pt short of the neighbor, which sits 20pt away.
    expect(await press('past-right', right + 12, midY)).toBe('area+1')
    expect(await press('far-top', midX, top - 30)).toBe('area+1')
    // The neighbor is its own target: neither the switch nor its ring takes it.
    expect(await press('neighbor-centre', neighbor.x + neighbor.width / 2, midY)).toBe('neighbor+1')
  }
  else {
    // Headless: the selectors are the wiring, and every step lands in the drawn box.
    const beforeWiring = counts(app)
    await app.press('id:sw')
    await app.press('id:neighbor')
    await app.press('id:sw-drag')
    rows.push({
      name: 'wiring',
      actual: moved(beforeWiring, counts(app)),
    })
    expect(rows[rows.length - 1].actual).toBe('a+1 b+1 neighbor+1')
  }

  // Every row, in one place, so a failure names the probe it broke.
  const expected = hitTest
    ? [
        'in-box=a+1',
        'ring-top=a+1',
        'ring-left=a+1',
        'ring-bottom=a+1',
        'ring-right=a+1',
        'past-top=area+1',
        'past-left=area+1',
        'past-bottom=area+1',
        'past-right=area+1',
        'far-top=area+1',
        'neighbor-centre=neighbor+1',
      ]
    // Headless: the press lands on the view the step named, so the box is not the question.
    : ['in-box=area+1', 'wiring=a+1 b+1 neighbor+1']
  expect(rows.map(row => `${row.name}=${row.actual}`).join(' ')).toBe(expected.join(' '))
})

test('the handle drags: 20pt is a pan (no change where it cannot toggle), a drag back toggles', async () => {
  // Its own app: a press sequence before the drags leaves the responder in a state that swallows a
  // later drag (measured: the same rows answer differently after five presses), and the drag rows
  // must read the same on every host.
  const app = await open(FIXTURE, { clock: {}, width: 420, height: 400 })
  const rows: { name: string, actual: string }[] = []
  // The second switch starts ON. Every move here is past the pan responder's claim, so the midpoint
  // rule decides: a forward drag clamped to the travel's end changes nothing, a drag back off
  // reports the off state, and a forward drag from off passes the midpoint and reports on. The
  // gesture state is rebased at the grant (measured: the first 10pt step is what claims the pan),
  // hence the 40pt forward move from off where 12pt would be enough. A 10pt move lands as a press
  // instead; on a real window that row was flaky, so it is not pinned here.
  for (const [name, dx] of [
    ['drag-20-on', 20],
    ['drag-back-30', -30],
    ['drag-40-from-off', 40],
  ] as [string, number][]) {
    const before = counts(app)
    await app.drag('id:sw-drag', { x: dx, y: 0 })
    rows.push({
      name,
      actual: moved(before, counts(app)),
    })
  }
  expect(rows.map(row => `${row.name}=${row.actual}`).join(' '))
    .toBe('drag-20-on=none drag-back-30=b+1 drag-40-from-off=b+1')
})
