/**
 * Chip — the 48dp targets on the real hit surface, the nested pair especially.
 *
 * A two-action input chip puts TWO press hosts over each other: the body (32dp, `hitSlop` 8) and the
 * separate 18dp remove (`hitSlop` 15, the hub's 48dp target), which is its sibling and therefore
 * drawn after. Both rings overlap above and below the container, so what a press outside the chip
 * reaches is the thing this suite exists for.
 *
 * The hit surface is what a headless step cannot ask: `app.press` delivers to the view the selector
 * names (`nsh-testing`'s `press_with`), so this suite calibrates itself (a press on the AREA at the
 * body's centre reaches the body on a host with a hit test, and the area headless) and asserts the
 * ring rows only where they can be observed.
 *
 * Run: `nsh test tests/components/chip/chip-web-hit.test.tsx`
 *      `nsh test tests/components/chip/chip-web-hit.test.tsx --target web`
 *      `nsh test tests/components/chip/chip-web-hit.test.tsx --target macos`
 *
 * What it pins: the body is the DRAWN container (32dp) grown to 48 by `hitSlop`, the remove is the
 * DRAWN glyph (18dp) grown to 48 by 15pt, and where their rings overlap the remove wins (drawn
 * after) while the body keeps the rest of its ring. Before 0.8.0's web `hitSlop` the body was a
 * transparent 48dp border box (`chipHitBox`, negative margins) with the face painted from the
 * signals inside it, and the remove was a 48dp absolute box with the glyph inset (`chipDeleteOutset`)
 * and the press point translated into it.
 *
 * Release: a press in a ring is a down AND an up there, which is the release-inside-the-slop rule.
 * The runtime cancels a press once the pointer is more than 10pt from where it went down, so the
 * drag rows pin that threshold; the wider tolerance (`box + slop + 8`) is unreachable from
 * `app.drag`, which starts at a view's middle.
 */

import type { App } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/chip-web-hit.tsx'

/** The fixture's caption, as numbers: `body=0 remove=0 neighbor=0 area=0`. */
function counts(app: App): Record<string, number> {
  const line = app.texts().find(text => text.startsWith('body=')) ?? ''
  const out: Record<string, number> = {}
  for (const part of line.split(' ')) {
    const [key, value] = part.split('=')
    out[key] = Number(value)
  }
  return out
}

/** Who a step reached, as the counters that moved: `body+1`, two of them joined, or `none`. */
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

test('the body and the remove are drawn boxes grown by hitSlop, the remove winning where they overlap', async () => {
  const app = await open(FIXTURE, { clock: {}, width: 420, height: 400 })

  // The drawn boxes, read rather than assumed.
  const body = app.layout('id:chip')!
  const face = app.layout('id:chip-face')!
  const remove = app.layout('id:chip-delete')!
  const neighbor = app.layout('id:neighbor')!
  // The body is the 32dp container (not a 48dp hit box); its clipped layer is the same box minus the
  // input chip's 1dp outline, symmetric, so the ink and the content did not move.
  expect(body.height).toBe(32)
  expect(body.width).toBeGreaterThan(body.height)
  expect(face.width).toBe(body.width - 2 * (face.x - body.x))
  expect(face.height).toBe(body.height - 2 * (face.y - body.y))
  expect(face.x - body.x).toBeLessThanOrEqual(1)
  expect(face.y - body.y).toBeLessThanOrEqual(1)
  // The remove is the 18dp glyph (not a 48dp box), its glyph centred on the body's right inset.
  expect(box(remove)).toBe(`${body.x + body.width - 8 - 18},${body.y + 7} 18x18`)
  expect(neighbor.x).toBeGreaterThan(body.x + body.width + 30)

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

  const left = body.x
  const right = body.x + body.width
  const top = body.y
  const bottom = body.y + body.height
  const midY = body.y + body.height / 2
  const removeX = remove.x + remove.width / 2

  // Calibration: the ring rows only mean something where a host hit-tests. Headless hands the
  // press to the area the step named.
  const hitTest = await press('body-centre', left + 20, midY) === 'body+1'

  if (hitTest) {
    // Inside their own boxes: each host hears its own press, never the other's.
    expect(await press('remove-glyph', removeX, midY)).toBe('remove+1')
    // The body's ring, away from the remove: 5pt outside each edge (inside the 8pt lift).
    expect(await press('body-ring-top', left + 20, top - 5)).toBe('body+1')
    expect(await press('body-ring-bottom', left + 20, bottom + 5)).toBe('body+1')
    expect(await press('body-ring-left', left - 5, midY)).toBe('body+1')
    // Past the body's ring, away from the remove.
    expect(await press('body-past-top', left + 20, top - 20)).toBe('area+1')
    expect(await press('body-past-left', left - 20, midY)).toBe('area+1')
    // The NESTED case: above and below the right end, both rings cover the point (the body's 8pt
    // and the remove's 15pt) and the remove, drawn after, takes it.
    expect(await press('overlap-top', removeX, top - 5)).toBe('remove+1')
    expect(await press('overlap-bottom', removeX, bottom + 5)).toBe('remove+1')
    // Past the remove's ring too (15pt), on the right where only it reaches.
    expect(await press('remove-past-right', removeX, top - 30)).toBe('area+1')
    expect(await press('past-right', right + 30, midY)).toBe('area+1')
    // The neighbor is its own target: neither host nor its ring takes it.
    expect(await press('neighbor-centre', neighbor.x + neighbor.width / 2, midY)).toBe('neighbor+1')

    // A press that wobbles 10pt still presses (it stays in the box); 20pt is cancelled.
    for (const [name, dy, expected] of [
      ['drag-10', -10, 'body+1'],
      ['drag-20', -20, 'none'],
      ['drag-24', -24, 'none'],
    ] as [string, number, string][]) {
      const before = counts(app)
      await app.drag('id:chip', { x: 0, y: dy })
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
    await app.press('id:chip')
    await app.press('id:chip-delete')
    await app.press('id:neighbor')
    rows.push({
      name: 'wiring',
      actual: moved(beforeWiring, counts(app)),
    })
    expect(rows[rows.length - 1].actual).toBe('body+1 remove+1 neighbor+1')
  }

  // Every row, in one place, so a failure names the probe it broke.
  const expected = hitTest
    ? [
        'body-centre=body+1',
        'remove-glyph=remove+1',
        'body-ring-top=body+1',
        'body-ring-bottom=body+1',
        'body-ring-left=body+1',
        'body-past-top=area+1',
        'body-past-left=area+1',
        'overlap-top=remove+1',
        'overlap-bottom=remove+1',
        'remove-past-right=area+1',
        'past-right=area+1',
        'neighbor-centre=neighbor+1',
        'drag-10=body+1',
        'drag-20=none',
        'drag-24=none',
      ]
    // Headless: the press lands on the view the step named, so the box is not the question.
    : ['body-centre=area+1', 'wiring=body+1 remove+1 neighbor+1']
  expect(rows.map(row => `${row.name}=${row.actual}`).join(' ')).toBe(expected.join(' '))
})
