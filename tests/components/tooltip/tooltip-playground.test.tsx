/**
 * Tooltip — the prop combinations, driven through the tooltips playground.
 *
 * The playground's knobs are the plain Tooltip's props and its examples sweep
 * one of them with the others held, so a combination is an address
 * (`view=caret&caret=start`) rather than a fixture row. What is asserted is the
 * component's: the `trigger` gate (`open` alone, no gestures, no timer), the
 * `caret` field mounting the triangle per placement, and the `persistent` mode
 * (no timer, no hide on the pointer's leave; Escape, an outside press, the
 * anchor's own press and the controlled `open` still dismiss). The reveal
 * timing, the single open slot, the neutral wrapper around a real control, the
 * keyboard reveals (a persistent pill's survival of the blur included) and the
 * caret's laid-out frame are `./tooltip.test.tsx`'s. The
 * playground's own wiring is `playgrounds/tooltips/tooltips.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { TOOLTIP_WINDOW_MARGIN } from '../../../src/components/tooltip'
import { events, openPlayground } from '../../playground'

const CARETS = [
  'none',
  'above',
  'below',
  'start',
  'end',
] as const

function openTooltips(params: Record<string, unknown> = {}, options: { height?: number, platform?: 'android' | 'web' | 'macos', width?: number } = {}): Promise<App> {
  return openPlayground('tooltips', params, options)
}

test('controlled trigger: `open` alone shows and hides it — no timer, no hover wiring', async () => {
  // web: a desktop, the only platform with a pointer to hover with.
  const app = await openTooltips({ kind: 'plain', trigger: 'controlled' }, { platform: 'web' })
  const pill = 'id:subject-anchor-tooltip'
  expect(app.shows(pill)).toBe(false)
  // Controlled mode wires no hover channel: the pointer entering changes nothing.
  await app.hover('id:subject')
  await app.clock!.runFor(300)
  expect(app.shows(pill)).toBe(false)
  await app.press('id:subject')
  await app.waitFor(pill)
  // The neutral wrapper's Button control is described by the mounted pill.
  await app.waitUntil(() => app.accessibility('id:subject')?.description === 'Loved it')
  // …and no transient timer: pushed well past the 1500ms default it stays up.
  await app.clock!.runFor(3000)
  expect(app.shows(pill)).toBe(true)
  await app.press('id:subject')
  await app.waitFor(pill, { state: 'gone' })
})

test('caret: every placement mounts its triangle, `none` stays bare, and it clears with the pill', async () => {
  for (const caret of CARETS) {
    const app = await openTooltips({
      caret,
      kind: 'plain',
      open: true,
      trigger: 'controlled',
    })
    await app.waitFor('id:subject-anchor-tooltip')
    if (caret === 'none')
      expect(app.shows('id:subject-anchor-caret')).toBe(false)
    else
      await app.waitFor('id:subject-anchor-caret')
    await app.press('id:subject')
    await app.waitFor('id:subject-anchor-tooltip', { state: 'gone' })
    expect(app.shows('id:subject-anchor-caret')).toBe(false)
  }
})

test('Escape requests dismissal of a controlled plain tooltip', async () => {
  const app = await openTooltips({ kind: 'plain', trigger: 'controlled' }, { platform: 'web' })
  await app.press('id:subject')
  await app.waitFor('id:subject-anchor-tooltip')
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-anchor-tooltip', { state: 'gone' })
  expect(app.texts()).toContain('onDismiss')
})

test('a long plain label wraps inside the viewport margin instead of overflowing the window (web)', async () => {
  const WIDTH = 420
  const label = 'This is a very long tooltip label that keeps going and going across a narrow viewport'
  const app = await openTooltips({
    kind: 'plain',
    label,
    open: true,
    trigger: 'controlled',
  }, { platform: 'web', width: WIDTH })
  await app.waitFor('id:subject-anchor-tooltip')
  const pill = app.layout('id:subject-anchor-tooltip')!
  expect(pill.clipped).toBe(false)
  expect(pill.x).toBeGreaterThanOrEqual(TOOLTIP_WINDOW_MARGIN)
  expect(pill.x + pill.width).toBeLessThanOrEqual(WIDTH - TOOLTIP_WINDOW_MARGIN)
  // It wrapped onto a second line rather than squeezing into a single clipped row.
  expect(pill.height).toBeGreaterThan(24)
})

test('keyboard: the default controlled/neutral anchor is a Tab stop that opens and closes the tooltip', async () => {
  // bare=1: the subject alone, so the first Tab lands on its inner anchor button.
  const app = await openTooltips({ bare: '1' }, { platform: 'macos' })
  const pill = 'id:subject-anchor-tooltip'
  expect(app.shows(pill)).toBe(false)
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor(pill)
  await app.keyboard.press('space')
  await app.waitFor(pill, { state: 'gone' })
})

/* ─── persistent (androidx `isPersistent`: up until something dismisses it) ─── */

/* The strips are the page minus the anchor's measured frame; the bottom one carries the `-catch`
 * id — the one view a step can name over the held page. */
const CATCH = 'id:subject-anchor-catch'

test('persistent: a hover reveal stays when the pointer leaves the anchor, and Escape still dismisses it (web)', async () => {
  const app = await openTooltips(
    { kind: 'plain', persistent: true, trigger: 'longpress' },
    { platform: 'web' },
  )
  const pill = 'id:subject-anchor-tooltip'
  await app.hover('id:subject')
  await app.waitFor(pill)
  // The pointer leaves the anchor for the strip below it. A transient hover pill goes at once
  // (androidx `PointerEventType.Exit` → `state.dismiss()`); the persistent one stays — 600ms
  // carries the exit fade a leave would have run.
  await app.waitFor(CATCH)
  await app.hover(CATCH)
  await app.clock!.runFor(600)
  expect(app.shows(pill)).toBe(true)
  // Escape is an explicit dismissal, persistent or not.
  await app.keyboard.press('escape')
  await app.waitFor(pill, { state: 'gone', timeout: 3000 })
  // The page is released with the pill: the strips leave with it.
  expect(app.shows(CATCH)).toBe(false)
})

test('persistent: the anchor\'s own press is the trigger\'s toggle and hides the pill (web)', async () => {
  const app = await openTooltips(
    { kind: 'plain', persistent: true, trigger: 'longpress' },
    { platform: 'web' },
  )
  const pill = 'id:subject-anchor-tooltip'
  await app.hover('id:subject')
  await app.waitFor(pill)
  // The pointer RESTS on the anchor — no leave fired — so the pointer going down is not what
  // hides the pill (a persistent one survives it, as the rich tooltip's does: the anchor is not
  // "another UI element"). The wrapper's own press-to-dismiss is: the trigger toggles it off.
  await app.press('id:subject')
  await app.waitFor(pill, { state: 'gone', timeout: 3000 })
})

test('persistent: no transient timer runs, and a press outside the anchor dismisses through the strips (touch)', async () => {
  const app = await openTooltips({ kind: 'plain', persistent: true, trigger: 'longpress' })
  const pill = 'id:subject-anchor-tooltip'
  await app.longPress('id:subject')
  await app.waitFor(pill)
  // The long press is the transient channel (1500ms, no pointer resting on the anchor): well
  // past it the persistent pill is still up.
  await app.clock!.runFor(3000)
  expect(app.shows(pill)).toBe(true)
  // The strips hold everything but the anchor; the bottom one is the one a step can name.
  await app.waitFor(CATCH)
  await app.press(CATCH)
  await app.waitFor(pill, { state: 'gone', timeout: 3000 })
  expect(app.shows(CATCH)).toBe(false)
})

test('persistent + controlled: an outside press asks through onDismiss; the open flag alone still closes it (web)', async () => {
  const app = await openTooltips(
    { kind: 'plain', persistent: true, trigger: 'controlled' },
    { platform: 'web' },
  )
  const pill = 'id:subject-anchor-tooltip'
  await app.press('id:subject')
  await app.waitFor(pill)
  await app.waitFor(CATCH)
  // A controlled instance asks, as it does for Escape and the open slot: the caller closes it.
  await app.press(CATCH)
  await app.waitFor(pill, { state: 'gone' })
  expect(events(app, 'onDismiss')).toHaveLength(1)
  // The controlled path stays the caller's: its toggle on the anchor opens and closes it with no
  // dismiss request.
  await app.press('id:subject')
  await app.waitFor(pill)
  await app.press('id:subject')
  await app.waitFor(pill, { state: 'gone' })
  expect(events(app, 'onDismiss')).toHaveLength(1)
})

test('a transient tooltip holds no press: no strips mount, and a press elsewhere reaches what it lands on (touch)', async () => {
  const app = await openTooltips({ kind: 'plain', trigger: 'longpress' })
  const pill = 'id:subject-anchor-tooltip'
  await app.longPress('id:subject')
  await app.waitFor(pill)
  expect(app.shows(pill)).toBe(true)
  // The strips are the persistent mode's alone: nothing is laid over the page for a transient
  // pill — so the bar's own button takes its press (its panel unfolds) instead of a dismissal.
  expect(app.shows(CATCH)).toBe(false)
  await app.press('id:expand')
  await app.waitFor('id:panel')
})
