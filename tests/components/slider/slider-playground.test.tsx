/**
 * Slider — the prop combinations, driven through the sliders playground.
 *
 * The playground's knobs are the Slider's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`min=0&max=10&step=3&value=3`) rather than a fixture row. What is asserted
 * is the component's: the seek and drag reports (their payloads and the
 * per-move cadence), the step grid's top, the range's nearest-end tie and slot
 * order, the enabled/disabled gate, the size, centered, orientation and
 * custom-layer domains and the platform branches. The playground's own wiring
 * is `playgrounds/sliders/sliders.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const SIZES = ['xs', 's', 'm', 'l', 'xl'] as const
const SLOTS = ['thumb', 'track', 'both'] as const

function openSliders(
  params: Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' | 'macos' } = {},
): Promise<App> {
  return openPlayground('sliders', params, options)
}

/** The values the subject reported through one callback, in order. */
function reported(app: App, name: string): unknown[] {
  return events(app, name).map(event => event.detail)
}

/** The last value the subject reported through one callback. */
function lastReport(app: App, name: string): unknown {
  return reported(app, name).at(-1)
}

test('every size: a drag on each instance reports that instance', async () => {
  const app = await openSliders({ view: 'size' })
  for (const size of SIZES)
    await app.drag(`id:subject-${size}`, { x: 400, y: 0 })
  const instances = events(app, 'onChange').map(event => event.instance)
  expect([
    ...new Set(instances),
  ]).toEqual([...SIZES])
  // Every instance walked to its own max: a shared handle or a drag landing on
  // the wrong row would leave one of these short.
  for (const size of SIZES) {
    expect(instances.filter(instance => instance === size).length).toBeGreaterThan(1)
    const own = events(app, 'onChange').filter(event => event.instance === size)
    expect(own.at(-1)?.detail).toBe(100)
  }
})

test('reporting: a clamp-drag follows continuously, a tap seeks once, a short drag lands in the directional window', async () => {
  const app = await openSliders()
  // A drag far past the right end clamps to the max — and reports per move
  // (the drag driver moves 10pt per frame, so 400pt ⇒ ~41 reports).
  await app.drag('id:subject', { x: 400, y: 0 })
  expect(lastReport(app, 'onChange')).toBe(100)
  expect(reported(app, 'onChange').length).toBeGreaterThan(20)
  // A center TAP seeks to mid-range — exactly ONE report (the seek, not a
  // drag stream).
  const before = reported(app, 'onChange').length
  await app.press('id:subject')
  expect(lastReport(app, 'onChange')).toBe(50)
  expect(reported(app, 'onChange').length).toBe(before + 1)
  // A SHORT drag (+15pt) follows the move without reaching the end: the claim
  // lands a few points into the gesture, so the value is a window, not an
  // exact point.
  await app.drag('id:subject', { x: 15, y: 0 })
  expect(lastReport(app, 'onChange')).toBeGreaterThan(50)
  expect(lastReport(app, 'onChange')).toBeLessThan(100)
})

test('step grid: min 0 / max 10 / step 3 clamps to 0 and tops out at 9, never the off-grid max', async () => {
  const app = await openSliders({ min: 0, max: 10, step: 3, value: 3 })
  await app.drag('id:subject', { x: -400, y: 0 })
  expect(lastReport(app, 'onChange')).toBe(0)
  await app.drag('id:subject', { x: 400, y: 0 })
  expect(lastReport(app, 'onChange')).toBe(9)
  expect(reported(app, 'onChange')).not.toContain(10)
  // Every report sits on the grid, in both directions.
  for (const value of new Set(reported(app, 'onChange')))
    expect([0, 3, 6, 9]).toContain(value)
})

test('range: an exact tie holds its slot, the report stays in slot order and the slots cross', async () => {
  const app = await openSliders({ range: true, value: 80, value2: 80 })
  // Both handles mount on 80, so a grab ANYWHERE ties the nearest end exactly
  // (slot 0 wins) and holds it for the gesture; dragging right drives slot 0
  // past slot 1 and the report stays in SLOT order (100–80), never sorted.
  await app.drag('id:subject', { x: 400, y: 0 })
  expect(lastReport(app, 'onChangeRange')).toBe('100–80')
  // A second gesture picks the strictly nearest end — the other crossing.
  await app.drag('id:subject', { x: -400, y: 0 })
  expect(lastReport(app, 'onChangeRange')).toBe('100–0')
  expect(reported(app, 'onChangeRange').length).toBeGreaterThanOrEqual(2)
})

test('roles: a single slider is one adjustable element, a range has one per thumb, and the live `range` flip adds the second', async () => {
  const app = await openSliders()
  expect(app.count('role:adjustable[Slider]')).toBe(1)
  expect(app.count('role:adjustable[Slider, start]')).toBe(0)
  // `range` is live (no remount): the same instance grows its second thumb,
  // and each carries its own endpoint name.
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-range')
  expect(app.count('id:subject >> role:adjustable')).toBe(2)
  expect(app.count('role:adjustable[Slider, start]')).toBe(1)
  expect(app.count('role:adjustable[Slider, end]')).toBe(1)
  expect(app.count('role:adjustable[Slider]')).toBe(0)
})

test('disabled gates every size, reports nothing, and releases on a live flip', async () => {
  const app = await openSliders({ view: 'size', disabled: true })
  for (const size of SIZES) {
    expect(app.enabled(`id:subject-${size}`)).toBe(false)
    await expect(() => app.press(`id:subject-${size}`)).rejects.toThrow()
  }
  expect(events(app, 'onChange')).toEqual([])
  // The same mounted instances become live controls once the gate lifts.
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-disabled')
  for (const size of SIZES)
    await app.drag(`id:subject-${size}`, { x: 400, y: 0 })
  expect([
    ...new Set(events(app, 'onChange').map(event => event.instance)),
  ]).toEqual([...SIZES])
})

test('centered: the fill grows from the middle — clamp-drags reach both ends of a ±range and the center tap lands on the axis', async () => {
  const app = await openSliders({
    centered: true,
    min: -50,
    max: 50,
    value: -25,
  })
  await app.drag('id:subject', { x: 400, y: 0 })
  expect(lastReport(app, 'onChange')).toBe(50)
  await app.drag('id:subject', { x: -400, y: 0 })
  expect(lastReport(app, 'onChange')).toBe(-50)
  await app.press('id:subject')
  expect(lastReport(app, 'onChange')).toBe(0)
  expect(reported(app, 'onChange').length).toBeGreaterThanOrEqual(3)
})

test('vertical: the axis is transposed — up increases with zero at the bottom, and topToBottom flips it', async () => {
  const up = await openSliders({ orientation: 'vertical', value: 30 })
  await up.drag('id:subject', { x: 0, y: -400 })
  expect(lastReport(up, 'onChange')).toBe(100)
  await up.drag('id:subject', { x: 0, y: 400 })
  expect(lastReport(up, 'onChange')).toBe(0)
  await up.press('id:subject')
  expect(lastReport(up, 'onChange')).toBe(50)

  const down = await openSliders({ orientation: 'vertical', topToBottom: true, value: 30 })
  await down.drag('id:subject', { x: 0, y: -400 })
  expect(lastReport(down, 'onChange')).toBe(0)
  await down.drag('id:subject', { x: 0, y: 400 })
  expect(lastReport(down, 'onChange')).toBe(100)
})

test('vertical centered: the fill grows from the middle of the vertical axis', async () => {
  const app = await openSliders({
    orientation: 'vertical',
    centered: true,
    min: -50,
    max: 50,
    value: 0,
  })
  await app.drag('id:subject', { x: 0, y: -400 })
  expect(lastReport(app, 'onChange')).toBe(50)
  await app.drag('id:subject', { x: 0, y: 400 })
  expect(lastReport(app, 'onChange')).toBe(-50)
  await app.press('id:subject')
  expect(lastReport(app, 'onChange')).toBe(0)
})

test('custom layers: the root keeps the gestures under the thumb and track slots', async () => {
  for (const slots of SLOTS) {
    const app = await openSliders({ slots })
    await app.drag('id:subject', { x: 400, y: 0 })
    expect(lastReport(app, 'onChange')).toBe(100)
    await app.press('id:subject')
    expect(lastReport(app, 'onChange')).toBe(50)
  }
})

test('platform branches: android and web drag, seek and report', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openSliders({}, { platform })
    await app.drag('id:subject', { x: 400, y: 0 })
    expect(lastReport(app, 'onChange')).toBe(100)
    await app.press('id:subject')
    expect(lastReport(app, 'onChange')).toBe(50)
  }
  // The value indicator mounts for the drag's duration in both of its settings
  // (a labeled row's drag must not throw; its fade is an Animated visual).
  const labeled = await openSliders({ view: 'labeled' }, { platform: 'web' })
  for (const [slug, caption] of [
    ['off', 'Off'],
    ['on', 'On'],
  ] as const) {
    await labeled.drag(`id:subject-${slug}`, { x: 400, y: 0 })
    expect(events(labeled, 'onChange').filter(event => event.instance === caption).length).toBeGreaterThan(0)
  }
})
