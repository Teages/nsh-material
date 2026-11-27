/**
 * The transition controllers' state machines and the container-frame mapping.
 *
 * `createPresence`: the fixture samples `presence.style.opacity` through its
 * UI-thread `getValue()`, so the frame an interruption starts from is readable
 * headlessly: a re-enter during the exit must continue from the held opacity
 * instead of jumping to its spec's first keyframe (0), and a close during the
 * entrance must not jump to its spec's first keyframe (1). The from-rest
 * enter → exit machine is pinned beside them.
 *
 * `createPageTransition`: the fixture drives the exit → swap → enter sequence
 * and its cancellation (`stop()` inside the exit, inside the entrance, and a
 * retry after a cancelled exit), reporting the controller's own phase history,
 * swap count and boolean result.
 *
 * `ContainerTransform`: the fixture feeds real `onLayout` frames through the
 * component and prints them, so the mapping's input and the phase history are
 * readable. `containerTransformValues` is pinned as pure math.
 *
 * The painted frames are a live browser probe's job.
 */

import { expect, open, test } from 'nsh/test'
import { containerTransformValues } from '../../src/index'

const FIXTURE = '../fixtures/presence.tsx'
const PAGE_FIXTURE = '../fixtures/page-transition.tsx'
const CONTAINER_FIXTURE = '../fixtures/container-transform.tsx'

/** The one caption beginning with `prefix`. */
function caption(app: { texts: () => string[] }, prefix: string): string {
  const line = app.texts().find(text => text.startsWith(prefix))
  expect(line).toBeTruthy()
  return line ?? ''
}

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

test('presence: a from-rest enter and exit run the whole phase machine', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // The controller starts hidden and reports it before any caller action.
  expect(machine(app)).toEqual({
    phases: ['hidden'],
    presents: ['false'],
  })

  await app.press('id:presence-enter')
  await app.clock!.runFor(600)
  expect(app.shows('id:presence-box')).toBe(true)
  expect(machine(app)).toEqual({
    phases: ['hidden', 'entering', 'shown'],
    presents: ['false', 'true'],
  })

  await app.press('id:presence-exit')
  await app.clock!.runFor(400)
  expect(machine(app)).toEqual({
    phases: [
      'hidden',
      'entering',
      'shown',
      'exiting',
      'hidden',
    ],
    presents: ['false', 'true', 'false'],
  })
})

// ─── createPageTransition ─────────────────────────────────────────

test('page transition: forward runs exit → swap → enter, and backward mirrors it', async () => {
  const app = await open(PAGE_FIXTURE, { clock: {} })

  await app.press('id:pt-open')
  await app.waitFor('text:Page: message · direction: forward · phase: idle')
  expect(app.texts()).toContain(
    'Forward outcome: completed · swaps: 1 · attempts: 1 · page: message · phase: idle',
  )
  const forward = caption(app, 'Forward sequence: ')
  expect(forward).toContain('forward/exiting')
  expect(forward).toContain('forward/entering')
  expect(forward.endsWith('forward/idle')).toBe(true)

  await app.press('id:pt-back')
  await app.waitFor('text:Page: inbox · direction: backward · phase: idle')
  const backward = caption(app, 'Forward sequence: ')
  expect(backward).toContain('backward/exiting')
  expect(backward).toContain('backward/entering')
  expect(backward.endsWith('backward/idle')).toBe(true)
})

test('page transition: a stop during the exit never swaps and reports cancelled', async () => {
  const app = await open(PAGE_FIXTURE, { clock: {} })
  await app.press('id:pt-cancel-exit')
  await app.waitFor(
    'text:Forward outcome: cancelled · swaps: 0 · attempts: 1 · page: inbox · phase: idle',
  )
  const sequence = caption(app, 'Forward sequence: ')
  expect(sequence).toContain('forward/exiting')
  expect(sequence).not.toContain('forward/entering')
  expect(sequence.endsWith('forward/idle')).toBe(true)
})

test('page transition: a stop during the entrance is not success, after the swap ran once', async () => {
  const app = await open(PAGE_FIXTURE, { clock: {} })
  await app.press('id:pt-cancel-enter')
  await app.waitFor(
    'text:Forward outcome: cancelled · swaps: 1 · attempts: 1 · page: message · phase: idle',
  )
  const sequence = caption(app, 'Forward sequence: ')
  expect(sequence).toContain('forward/exiting')
  expect(sequence).toContain('forward/entering')
  expect(sequence.endsWith('forward/idle')).toBe(true)
})

test('page transition: a retry after a cancelled exit completes once and reports success', async () => {
  const app = await open(PAGE_FIXTURE, { clock: {} })
  await app.press('id:pt-cancel-retry')
  await app.waitFor(
    'text:Forward outcome: completed · swaps: 1 · attempts: 2 · page: message · phase: idle',
  )
  expect(caption(app, 'Forward sequence: ')).toContain('forward/entering')
})

// ─── ContainerTransform ───────────────────────────────────────────

test('container transform: measured source/target frames drive the morph, both ways', async () => {
  const app = await open(CONTAINER_FIXTURE, { clock: {} })
  await app.waitFor('text:/Frames: source \\d+x\\d+ → target \\d+x\\d+/')

  const before = caption(app, 'Frames: source ')
  expect(before).toContain('phase: collapsed')
  const match = /source (\d+)x(\d+) → target (\d+)x(\d+)/.exec(before)
  expect(match).not.toBeNull()
  const sourceWidth = Number(match?.[1])
  const sourceHeight = Number(match?.[2])
  const targetWidth = Number(match?.[3])
  const targetHeight = Number(match?.[4])
  // REAL layout: both frames are positive, and the destination is the taller
  // measured surface (the stage is 240; the card is 96).
  expect(sourceWidth).toBeGreaterThan(0)
  expect(targetWidth).toBeGreaterThan(0)
  expect(targetHeight).toBeGreaterThan(sourceHeight)

  await app.press('id:ct-trigger')
  await app.waitFor('text:Phase: expanded')
  expect(caption(app, 'Frames: source ')).toContain('phase: expanded')
  const opened = caption(app, 'Container sequence: ')
  expect(opened).toContain('expanding')
  expect(opened).toContain('expanded')

  await app.press('id:ct-trigger')
  await app.waitFor('text:Phase: collapsed')
  const closed = caption(app, 'Container sequence: ')
  expect(closed).toContain('collapsing')
  expect(closed.endsWith('collapsed')).toBe(true)
})

test('container mapping: the target rect is drawn onto the measured source rect', () => {
  // Target 300×200 at (0,0), source 100×50 at (0,0). The target center
  // (150,100) maps onto the source center (50,25); the scales are
  // source/target per axis — exactly the transform ContainerTransform applies
  // to the target surface.
  const values = containerTransformValues(
    {
      origin: { x: 0, y: 0 },
      size: { width: 100, height: 50 },
    },
    {
      origin: { x: 0, y: 0 },
      size: { width: 300, height: 200 },
    },
  )
  expect(values.translateX).toBe(-100)
  expect(values.translateY).toBe(-75)
  expect(Math.abs(values.scaleX - 1 / 3) < 1e-9).toBe(true)
  expect(Math.abs(values.scaleY - 0.25) < 1e-9).toBe(true)

  const offset = containerTransformValues(
    {
      origin: { x: 10, y: 20 },
      size: { width: 100, height: 50 },
    },
    {
      origin: { x: 100, y: 200 },
      size: { width: 200, height: 100 },
    },
  )
  // center source (60,45) → center target (200,250): translate (-140,-205)
  expect(offset.translateX).toBe(-140)
  expect(offset.translateY).toBe(-205)
})
