/**
 * Snackbar playground tests: the wiring of its `render` — the trigger opens the
 * pill, the action and the dismissal are reported and close it, the duration
 * times the pill out, the custom content owns its own action, and the host
 * shows the slice of its queue the knob names. The snackbar's own layout,
 * motion and tokens are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the trigger opens the pill and its action is reported and answered', async () => {
  const app = await openPlayground('./App.tsx', { actionLabel: 'Undo', duration: 'indefinite' })
  await app.press('id:subject')
  await app.waitFor('id:subject-pill')
  await app.press('id:subject-pill-action')
  await app.waitFor('text:onAction')
  await app.waitFor('id:subject-pill', { state: 'gone' })
})

test('a short duration times the pill out and reports the dismissal', async () => {
  const app = await openPlayground('./App.tsx', { duration: 'short' })
  await app.press('id:subject')
  await app.waitFor('id:subject-pill')
  await app.clock!.runFor(4200)
  await app.waitFor('text:onDismiss')
})

test('custom content replaces the message row and reports its own action', async () => {
  const app = await openPlayground('./App.tsx', { content: 'custom', duration: 'indefinite' })
  await app.press('id:subject')
  await app.waitFor('text:Upload complete')
  expect(app.shows('text:Draft saved')).toBe(false)
  await app.press('id:subject-custom-action')
  await app.waitFor('text:onCustomAction')
})

test('the host shows the visible slice of its queue, and a press files another entry', async () => {
  const app = await openPlayground('./App.tsx', { kind: 'host', duration: 'indefinite', maxVisible: 2 })
  for (let press = 0; press < 3; press++)
    await app.press('id:subject')
  await app.waitFor('id:subject-host')
  expect(app.count('text:Draft saved')).toBe(2)
})

test('the stage can demonstrate a constrained lane and a wide lane', async () => {
  const widths: number[] = []
  for (const width of [320, 1280]) {
    const app = await openPlayground('./App.tsx', { duration: 'indefinite', actionLabel: 'Undo' }, { width })
    await app.press('id:subject')
    await app.waitFor('id:subject-pill')
    widths.push(app.layout('id:subject-pill')!.width)
  }
  expect(widths[0]).toBe(240)
  expect(widths[1]).toBeLessThan(widths[0]!)
})
