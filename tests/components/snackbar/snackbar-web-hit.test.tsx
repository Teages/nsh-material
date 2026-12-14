/**
 * Snackbar — the 48dp border boxes of its action and close on the real hit surface.
 *
 * The snackbar keeps the border box AS the target on every platform (no `hitSlop`): the pointer's
 * state layer fills that box, and the box clips its own ink, which on the web would cut a `hitSlop`
 * with it. This suite is what proves the box really is the boundary — a press just inside it takes
 * the control, a press just outside it reaches what is behind (the pill, then the page), and the two
 * targets do not steal from each other across the 8pt gap between them.
 *
 * The hit surface is what a headless step cannot ask: `app.press` delivers to the view the selector
 * names (`nsh-testing`'s `press_with`), so this suite calibrates itself (a press on the AREA inside
 * the action's box reaches the action on a host with a hit test, and the area headless) and asserts
 * the box rows only where they can be observed.
 *
 * Run: `nsh test tests/components/snackbar/snackbar-web-hit.test.tsx`
 *      `nsh test tests/components/snackbar/snackbar-web-hit.test.tsx --target web`
 *      `nsh test tests/components/snackbar/snackbar-web-hit.test.tsx --target macos`
 *
 * The points are chosen inside each box but off its glyph (the action's 12pt side padding strip,
 * the close's strip above its 24dp icon), so a hit can only be the box, never the drawn content.
 */

import type { App } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/snackbar-web-hit.tsx'

/** The fixture's caption, as numbers: `action=0 dismiss=0 area=0`. */
function counts(app: App): Record<string, number> {
  const line = app.texts().find(text => text.startsWith('action=')) ?? ''
  const out: Record<string, number> = {}
  for (const part of line.split(' ')) {
    const [key, value] = part.split('=')
    out[key] = Number(value)
  }
  return out
}

/** Who a step reached, as the counters that moved: `action+1`, two of them joined, or `none`. */
function moved(before: Record<string, number>, after: Record<string, number>): string {
  return Object.keys(after)
    .filter(key => after[key] !== before[key])
    .map(key => `${key}+${after[key] - before[key]}`)
    .join(' ') || 'none'
}

test('the 48dp border boxes are the action and close targets, on the real hit surface', async () => {
  const app = await open(FIXTURE, { clock: {}, width: 420, height: 400 })

  // The boxes, read rather than assumed: both are 48dp tall, and the pill wraps them.
  const action = app.layout('id:sb-action')!
  const close = app.layout('id:sb-dismiss')!
  const pill = app.layout('id:sb')!
  expect(action.height).toBe(48)
  expect(action.width).toBeGreaterThanOrEqual(48)
  expect(close.width).toBe(48)
  expect(close.height).toBe(48)
  expect(action.x).toBeGreaterThan(pill.x)
  expect(close.x).toBeGreaterThan(action.x + action.width)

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

  const actionMidY = action.y + action.height / 2
  const closeMidX = close.x + close.width / 2
  const closeMidY = close.y + close.height / 2

  // Calibration: the box rows only mean something where a host hit-tests. Headless either hands
  // the press to the area the step named or rejects with ERR_NSH_TEST_COVERED when a sibling
  // control draws over that point.
  let hitTest = false
  try {
    hitTest = await press('action-box-left', action.x + 2, actionMidY) === 'action+1'
  }
  catch (err) {
    if ((err as { code?: string })?.code !== 'ERR_NSH_TEST_COVERED')
      throw err
    rows.push({
      name: 'action-box-left',
      actual: 'covered',
    })
  }

  if (hitTest) {
    // Inside each 48dp box, off the glyph: the padding strips are still the control.
    expect(await press('action-box-right', action.x + action.width - 2, actionMidY)).toBe('action+1')
    expect(await press('close-box-top', closeMidX, close.y + 2)).toBe('dismiss+1')
    expect(await press('close-box-bottom', closeMidX, close.y + close.height - 2)).toBe('dismiss+1')
    // Between the two targets (the 8pt gap) neither takes it: the pill behind them has no press.
    expect(await press('gap', (action.x + action.width + close.x) / 2, actionMidY)).toBe('none')
    // Past the pill: the page's area is back under the pointer.
    expect(await press('below-pill', pill.x + pill.width / 2, pill.y + pill.height + 8)).toBe('area+1')
    expect(await press('above-pill', pill.x + pill.width / 2, pill.y - 40)).toBe('area+1')
    // The box is the boundary, not the glyph: nothing outside it is padded out by a slop.
    expect(await press('outside-close', close.x + close.width + 2, closeMidY)).toBe('none')
    const dismiss = counts(app).dismiss
    expect(await press('action-not-close', action.x + action.width - 2, actionMidY)).toBe('action+1')
    expect(counts(app).dismiss).toBe(dismiss)
  }
  else {
    // Headless: the selectors are the wiring, and every step lands in the drawn box.
    const beforeWiring = counts(app)
    await app.press('id:sb-action')
    await app.press('id:sb-dismiss')
    await app.press('id:area')
    rows.push({
      name: 'wiring',
      actual: moved(beforeWiring, counts(app)),
    })
    expect(rows[rows.length - 1].actual).toBe('action+1 dismiss+1 area+1')
  }

  // Every row, in one place, so a failure names the probe it broke.
  const expected = hitTest
    ? [
        'action-box-left=action+1',
        'action-box-right=action+1',
        'close-box-top=dismiss+1',
        'close-box-bottom=dismiss+1',
        'gap=none',
        'below-pill=area+1',
        'above-pill=area+1',
        'outside-close=none',
        'action-not-close=action+1',
      ]
    // Headless: the sibling control covers `area` there, so the hit surface is not the question.
    : ['action-box-left=covered', 'wiring=action+1 dismiss+1 area+1']
  expect(rows.map(row => `${row.name}=${row.actual}`).join(' ')).toBe(expected.join(' '))
})
