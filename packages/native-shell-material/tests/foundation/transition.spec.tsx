/**
 * `createPresence`'s interruption contract, read off the value the controller binds.
 *
 * The fixture samples `presence.style.opacity` through its UI-thread `getValue()`, so the
 * frame an interruption starts from is readable headlessly: a re-enter during the exit must
 * continue from the held opacity instead of jumping to its spec's first keyframe (0), and a
 * close during the entrance must not jump to its spec's first keyframe (1). Both tests also
 * pin the phase/`present` sequence across the interruption. The painted frames are a live
 * browser probe's job; the from-rest enter → exit machine is the catalog page's.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

const FIXTURE = './tests/fixtures/presence.tsx'

/** The `<label>@<opacity>` samples the fixture printed, as numbers keyed by label. */
function samples(app: { texts: () => string[] }): Record<string, number> {
  const out: Record<string, number> = {}
  for (const text of app.texts()) {
    const match = text.match(/^(\w+)@([\d.]+)$/)
    if (match)
      out[match[1]] = Number(match[2])
  }
  return out
}

/** The phase / present sequences the fixture recorded. */
function machine(app: { texts: () => string[] }) {
  const line = (prefix: string) =>
    app.texts().find(text => text.startsWith(prefix))?.slice(prefix.length) ?? ''
  return {
    phases: line('phase=').split(','),
    presents: line('present=').split(','),
  }
}

test('presence: a re-enter during the exit continues from the held opacity', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:presence-enter')
  await app.clock!.runFor(600)
  await app.press('id:presence-reopen')
  await app.clock!.runFor(800)

  const values = samples(app)
  const held = values.held
  const after = [
    values.reopen16,
    values.reopen32,
    values.reopen64,
    values.reopen120,
  ]
  // The interruption landed inside the exit (the short4 exit has not finished).
  expect(held).toBeGreaterThan(0.5)
  // Continuity: no sample falls back to the entrance's first keyframe. `specFromCurrent` starts
  // the re-enter at the held frame, so the values follow it; a static TRANSITION_ENTER snaps one
  // sample to 0 and climbs again from there.
  expect(Math.min(...after)).toBeGreaterThan(held - 0.3)
  expect(Math.min(...after)).toBeGreaterThan(0.5)
  // The state machine: no hidden phase and no unmount across the interruption.
  expect(machine(app)).toEqual({
    phases: [
      'hidden',
      'entering',
      'shown',
      'exiting',
      'entering',
      'shown',
    ],
    presents: ['false', 'true'],
  })
})

test('presence: a close during the entrance continues from the held opacity', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:presence-close-mid-enter')
  await app.clock!.runFor(900)

  const values = samples(app)
  const held = values.held
  const after = [
    values.close16,
    values.close32,
    values.close64,
    values.close120,
  ]
  expect(held).toBeGreaterThan(0.2)
  // The exit must not jump to its spec's first keyframe (opacity 1) before fading.
  expect(Math.max(...after)).toBeLessThan(held + 0.15)
  expect(Math.max(...after)).toBeLessThan(0.95)
  expect(machine(app).phases).toEqual([
    'hidden',
    'entering',
    'exiting',
    'hidden',
  ])
  expect(machine(app).presents).toEqual(['false', 'true', 'false'])
})
