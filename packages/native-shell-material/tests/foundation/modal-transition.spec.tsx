/**
 * The centred modal transition's machine: the card and the scrim both finish exiting before the
 * unmount, a reopen mid-exit reverses in place, and only the latest exit reports — once.
 *
 * The card's enter/exit specs are declarations (scale 80%→100% in, 100%→90% out) and painted
 * frames are not readable headlessly, so this suite pins the STATE MACHINE, not the specs: the
 * probe fixture samples the mount latch at +100 ms and +400 ms of the exit and records the elapsed
 * time from the close to the report, and it reopens from a timer — so no assertion depends on how
 * far a press advances the manual clock (a press's quiet window outlasts the whole exit).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

const FIXTURE = './tests/fixtures/modal-transition.tsx'

async function opened() {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:mt-open')
  await app.waitFor('id:mt-card')
  return app
}

/** The fixture's `exit <ms>` caption, as a number. */
function exitMs(app: { texts: () => string[] }): number {
  const line = app.texts().find(text => text.startsWith('exit '))
  return Number((line ?? 'exit -1').slice('exit '.length))
}

test('the exit keeps the card and the scrim mounted, then reports the unmount once', async () => {
  const app = await opened()
  // Both layers are on screen at rest, once the scrim's fade-in has settled.
  await app.clock!.runFor(400)
  expect(app.shows('id:mt-card')).toBe(true)
  expect(app.shows('id:mt-scrim')).toBe(true)
  expect(app.texts()).toContain('mounts 1')

  await app.press('id:mt-close')
  await app.clock!.runFor(600)
  // The probe's own samples bracket the exit: still mounted at +100 ms, gone at +400 ms.
  expect(app.texts()).toContain('inside mounted')
  expect(app.texts()).toContain('after gone')
  // The report waited past the card's 200 ms exit for the scrim's slower spring, fired once,
  // and cleared the latch — so both layers unmounted.
  expect(exitMs(app)).toBeGreaterThan(200)
  expect(app.texts()).toContain('exited 1')
  expect(app.texts()).toContain('mounts 1')
  expect(app.shows('id:mt-card')).toBe(false)
  expect(app.shows('id:mt-scrim')).toBe(false)
})

test('a reopen mid-exit reverses in place: no unmount, no report', async () => {
  const app = await opened()
  await app.press('id:mt-reopen-mid-exit')
  await app.clock!.runFor(600)
  // The interruption landed inside the exit (the +100 ms sample is mounted), so the surface
  // never remounted and the interrupted exit never reported.
  expect(app.texts()).toContain('inside mounted')
  expect(app.texts()).toContain('mounts 1')
  expect(app.texts()).toContain('exited 0')
  expect(app.texts()).toContain('open true')
  expect(app.shows('id:mt-card')).toBe(true)
  expect(app.shows('id:mt-scrim')).toBe(true)
})

test('the close after a reversal reports exactly once', async () => {
  const app = await opened()
  await app.press('id:mt-reopen-mid-exit')
  await app.clock!.runFor(600)
  await app.press('id:mt-close')
  await app.clock!.runFor(600)
  expect(app.texts()).toContain('exited 1')
  expect(app.texts()).toContain('mounts 1')
  expect(app.shows('id:mt-card')).toBe(false)
  expect(app.shows('id:mt-scrim')).toBe(false)
})
