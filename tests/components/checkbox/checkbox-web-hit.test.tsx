/**
 * Checkbox — the 48dp touch target on the real hit surface, and the labelled row's own target.
 *
 * The hit surface is what a headless step cannot ask: `app.press` delivers to the view the selector
 * names (`nsh-testing`'s `press_with`), so only a host hit-tests what a press outside a box
 * reaches. This suite calibrates itself (a press on the AREA at the circle's centre reaches the
 * circle on a host with a hit test, and the area headless) and asserts the ring rows only where
 * they can be observed, keeping the geometry, the mark's frame and the wiring for the headless run.
 *
 * Run: `nsh test tests/components/checkbox/checkbox-web-hit.test.tsx`
 *      `nsh test tests/components/checkbox/checkbox-web-hit.test.tsx --target web`
 *      `nsh test tests/components/checkbox/checkbox-web-hit.test.tsx --target macos`
 *
 * What it pins: the press host is the DRAWN 40dp circle and `hitSlop` grows it to 48 on every
 * platform, so a press 2pt outside each edge toggles the box and one 5pt outside reaches the area
 * under it. Before 0.8.0's web `hitSlop` the same target was a transparent 48dp hit box with the
 * circle centred inside it, which is why the old web branch drew its layer and ring from the
 * signals (the circle was a projected frame, not the focus stop) and translated the ink's press
 * point (`checkboxInkInset`).
 *
 * The drawing frame is the same assertion: the resident mark is centred in the circle, and the
 * ink's clip frame is the circle's own box (`checkboxInkFrame`), so the wave's size is the drawn
 * circle and a press point needs no inset. The label is part of the target (the hub makes the row
 * ONE control), so a press on the text toggles it.
 *
 * Release: a press in the ring is a down AND an up there (`onChange` fires), which is the
 * release-inside-the-slop rule. The runtime cancels a press once the pointer is more than 10pt from
 * where it went down, so the drag rows pin that threshold; the wider tolerance (`box + slop + 8`)
 * is unreachable from `app.drag`, which starts at a view's middle.
 */

import type { App } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/checkbox-web-hit.tsx'

/** The fixture's caption, as numbers: `box=0 row=0 neighbor=0 area=0`. */
function counts(app: App): Record<string, number> {
  const line = app.texts().find(text => text.startsWith('box=')) ?? ''
  const out: Record<string, number> = {}
  for (const part of line.split(' ')) {
    const [key, value] = part.split('=')
    out[key] = Number(value)
  }
  return out
}

/** Who a step reached, as the counters that moved: `box+1`, two of them joined, or `none`. */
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

test('the 48dp target is the drawn circle grown by hitSlop, on the real hit surface', async () => {
  const app = await open(FIXTURE, { clock: {}, width: 420, height: 400 })

  // The drawn box, read rather than assumed.
  const circle = app.layout('id:cb')!
  const neighbor = app.layout('id:neighbor')!
  const row = app.layout('id:cb-row')!
  expect(box(circle)).toBe('80,80 40x40')
  expect(box(neighbor)).toBe('128,80 40x40')
  // The labelled row is ONE 48dp control, the label inside it (its width hugs the label, which the
  // hosts measure themselves, so only the height is pinned).
  expect(row.x).toBe(80)
  expect(row.y).toBe(160)
  expect(row.height).toBe(48)
  expect(row.width).toBeGreaterThanOrEqual(48)
  // The mark sits in the middle of the drawn circle: the glyph's frame did not move with the host.
  const mark = app.layout('id:cb-mark-icon')!
  expect(mark.x - circle.x).toBe((circle.width - mark.width) / 2)
  expect(mark.y - circle.y).toBe((circle.height - mark.height) / 2)
  expect(box(mark)).toBe('91,91 18x18')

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

  const right = circle.x + circle.width
  const bottom = circle.y + circle.height
  const midX = circle.x + circle.width / 2
  const midY = circle.y + circle.height / 2

  // Calibration: the ring rows only mean something where a host hit-tests. Headless hands the
  // press to the area the step named.
  const hitTest = await press('in-box', midX, midY) === 'box+1'

  if (hitTest) {
    // The circle is 40x40: the ring is 4pt (48 - 40), so 2pt outside each edge lands, 5pt does not.
    expect(await press('ring-top', midX, circle.y - 2)).toBe('box+1')
    expect(await press('ring-left', circle.x - 2, midY)).toBe('box+1')
    expect(await press('ring-bottom', midX, bottom + 2)).toBe('box+1')
    expect(await press('ring-right', right + 2, midY)).toBe('box+1')
    expect(await press('past-top', midX, circle.y - 5)).toBe('area+1')
    expect(await press('past-left', circle.x - 5, midY)).toBe('area+1')
    expect(await press('past-bottom', midX, bottom + 5)).toBe('area+1')
    // 5pt right of the circle is still 3pt short of the neighbor, which sits 8pt away.
    expect(await press('past-right', right + 5, midY)).toBe('area+1')
    expect(await press('far-top', midX, circle.y - 30)).toBe('area+1')
    // The neighbor is its own target: neither the circle nor its ring takes it.
    expect(await press('neighbor-centre', neighbor.x + neighbor.width / 2, midY)).toBe('neighbor+1')

    // A press that wobbles 10pt still presses (it stays in the box); 20pt is cancelled.
    for (const [name, dy, expected] of [
      ['drag-10', -10, 'box+1'],
      ['drag-20', -20, 'none'],
      ['drag-24', -24, 'none'],
    ] as [string, number, string][]) {
      const before = counts(app)
      await app.drag('id:cb', { x: 0, y: dy })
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
    await app.press('id:cb')
    await app.press('id:neighbor')
    rows.push({
      name: 'wiring',
      actual: moved(beforeWiring, counts(app)),
    })
    expect(rows[rows.length - 1].actual).toBe('box+1 neighbor+1')
  }

  // The label is part of the row's target on every host: a press on the text toggles it.
  const beforeLabel = counts(app)
  await app.press('text:Accept terms')
  rows.push({
    name: 'label',
    actual: moved(beforeLabel, counts(app)),
  })
  expect(rows[rows.length - 1].actual).toBe('row+1')

  // Every row, in one place, so a failure names the probe it broke.
  const expected = hitTest
    ? [
        'in-box=box+1',
        'ring-top=box+1',
        'ring-left=box+1',
        'ring-bottom=box+1',
        'ring-right=box+1',
        'past-top=area+1',
        'past-left=area+1',
        'past-bottom=area+1',
        'past-right=area+1',
        'far-top=area+1',
        'neighbor-centre=neighbor+1',
        'drag-10=box+1',
        'drag-20=none',
        'drag-24=none',
        'label=row+1',
      ]
    // Headless: the press lands on the view the step named, so the box is not the question.
    : ['in-box=area+1', 'wiring=box+1 neighbor+1', 'label=row+1']
  expect(rows.map(row => `${row.name}=${row.actual}`).join(' ')).toBe(expected.join(' '))
})
