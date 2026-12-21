/**
 * Tooltip — the prop combinations, driven through the tooltips playground.
 *
 * The playground's knobs are the plain Tooltip's props and its examples sweep
 * one of them with the others held, so a combination is an address
 * (`view=caret&caret=start`) rather than a fixture row. What is asserted is the
 * component's: the `trigger` gate (`open` alone, no gestures, no timer) and the
 * `caret` field mounting the triangle per placement. The reveal timing, the
 * single open slot, the neutral wrapper around a real control, the keyboard
 * reveals and the caret's laid-out frame are `./tooltip.test.tsx`'s. The
 * playground's own wiring is `playgrounds/tooltips/tooltips.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { TOOLTIP_WINDOW_MARGIN } from '../../../src/components/tooltip'
import { openPlayground } from '../../playground'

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
