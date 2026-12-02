/**
 * ButtonGroup — the prop combinations, driven through the button-groups
 * playground.
 *
 * The playground's knobs are the ButtonGroup's props and its examples sweep one
 * of them with the others held, so a combination is an address
 * (`view=selection&variant=standard&multiple=true&options=disabled`) rather
 * than a fixture row. What is asserted is the component's: the selection a
 * press reports per segment, the momentary re-fire, multi-select toggling
 * through the expand machinery, the disabled gate, the icon/custom slots and
 * their accessible names, the size sets, the orientation, the overflow split
 * and the platform press branches. The playground's own wiring is
 * `playgrounds/button-groups/button-groups.test.tsx`'s; the roving keyboard
 * walk, the frame-based width rule and the pure weight/shape math stay on
 * `tests/fixtures/button-group.tsx` and in the suite.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = ['connected', 'standard'] as const
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const STARTS = ['none', 'all', 'starred', 'shared'] as const
const SEGMENTS = ['All', 'Starred', 'Shared'] as const
const OPTION_SETS = [
  'labels',
  'icons',
  'icon-only',
  'custom',
  'disabled',
] as const

/** A frame edge's slack: the segments' shares land on fractions. */
const EDGE = 1

/** A measured frame, as the press model reads it: the size along each axis. */
type Extent = 'width' | 'height'

/** The group's and its three segments' frames, by name. */
function frames(app: App): Record<'group' | typeof SEGMENTS[number], Record<Extent, number>> {
  const out: Record<string, Record<Extent, number>> = {
    group: app.layout('id:subject')!,
  }
  for (const segment of SEGMENTS)
    out[segment] = app.layout(`id:subject-${segment}`)!
  return out as Record<'group' | typeof SEGMENTS[number], Record<Extent, number>>
}

function openButtonGroups(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' } = {}): Promise<App> {
  return openPlayground('button-groups', params, options)
}

/** Every reported selection, in order. */
function changes(app: App): unknown[] {
  return events(app, 'onChange').map(event => event.detail)
}

test('every variant × every starting selection × every segment: a press reports its own id', async () => {
  for (const variant of VARIANTS) {
    const app = await openButtonGroups({ view: 'selection', variant })
    for (const start of STARTS) {
      for (const segment of SEGMENTS)
        await app.press(`id:subject-${start}-${segment}`)
    }
    expect(changes(app)).toEqual(STARTS.flatMap(() => SEGMENTS.map(segment => [segment])))
  }
})

test('single-select is momentary: pressing the current segment re-fires its id', async () => {
  const app = await openButtonGroups({ value: 'none' })
  await app.press('id:subject-All')
  await app.press('id:subject-All')
  expect(changes(app)).toEqual([
    ['All'],
    ['All'],
  ])
})

test('multiple + expandOnPress: presses toggle ids in and out of the value array', async () => {
  const app = await openButtonGroups({ multiple: true, value: 'none', expandOnPress: true })
  await app.press('id:subject-All')
  await app.press('id:subject-Starred')
  await app.press('id:subject-All')
  expect(changes(app)).toEqual([
    ['All'],
    ['All', 'Starred'],
    ['Starred'],
  ])
})

test('disabled: the disabled option is gated while its siblings report', async () => {
  const app = await openButtonGroups({ options: 'disabled', value: 'none' })
  expect(app.enabled('id:subject-Starred')).toBe(false)
  await expect(() => app.press('id:subject-Starred')).rejects.toThrow()
  await app.press('id:subject-All')
  await app.press('id:subject-Shared')
  expect(changes(app)).toEqual([
    ['All'],
    ['Shared'],
  ])
})

test('icon slots: every named icon and the caller-built item render and press', async () => {
  const icons = await openButtonGroups({ options: 'icons', value: 'none' })
  for (const segment of SEGMENTS)
    await icons.press(`id:subject-${segment}`)
  expect(changes(icons)).toEqual(SEGMENTS.map(segment => [segment]))

  const custom = await openButtonGroups({ options: 'custom', value: 'none' })
  expect(custom.texts()).toContain('3')
  await custom.press('id:subject-All')
  await custom.press('label:Starred')
  await custom.press('id:subject-Shared')
  expect(changes(custom)).toEqual([
    ['All'],
    ['Starred'],
    ['Shared'],
  ])
})

test('segment a11y: an icon-only option is named by its accessibilityLabel and pressable by it', async () => {
  const app = await openButtonGroups({ options: 'icon-only', value: 'none' })
  expect(app.shows('label:Starred')).toBe(true)
  await app.press('label:Starred')
  expect(changes(app)).toEqual([
    ['Starred'],
  ])
})

test('every size: a press on every segment reports', async () => {
  const app = await openButtonGroups({ view: 'size' })
  for (const size of SIZES) {
    for (const segment of SEGMENTS)
      await app.press(`id:subject-${size}-${segment}`)
  }
  expect(changes(app)).toEqual(SIZES.flatMap(() => SEGMENTS.map(segment => [segment])))
})

test('a narrow stage: every example\'s segments tile in order, inside the group and equally wide', async () => {
  // 320 leaves each example a 272dp row, so a segment's share (~89) falls
  // under the lg/xl padding sum — the shape a narrow embed gives the row.
  for (const view of ['size', 'options'] as const) {
    const app = await openButtonGroups({ view, stageWidth: '320' })
    for (const slug of view === 'size'
      ? SIZES
      : OPTION_SETS) {
      const group = app.layout(`id:subject-${slug}`)!
      const frames = SEGMENTS.map(segment => app.layout(`id:subject-${slug}-${segment}`)!)
      for (const frame of frames) {
        expect(frame.x).toBeGreaterThanOrEqual(group.x - EDGE)
        expect(frame.x + frame.width).toBeLessThanOrEqual(group.x + group.width + EDGE)
        expect(Math.abs(frame.width - frames[0]!.width)).toBeLessThanOrEqual(EDGE)
      }
      for (let index = 1; index < frames.length; index++)
        expect(frames[index]!.x).toBeGreaterThanOrEqual(frames[index - 1]!.x + frames[index - 1]!.width)
    }
  }
})

test('press squeeze runs along the main axis: the held segment grows, its donors give, the group keeps its length', async () => {
  // The stretched connected row keeps its weight shells (asserted through the
  // sizes above); every hug group squeezes its measured sizes instead.
  const cases = [
    { variant: 'standard', orientation: 'horizontal' },
    { variant: 'standard', orientation: 'vertical' },
    { variant: 'connected', orientation: 'vertical', expandOnPress: true },
  ] as const
  for (const params of cases) {
    // `value: 'Starred'`: the held segment is the selected one at rest too, so
    // the release returns to the state that was measured, not to a new selection.
    const app = await openButtonGroups({ value: 'Starred', ...params })
    const vertical = params.orientation === 'vertical'
    const [along, across]: Extent[] = vertical
      ? ['height', 'width']
      : ['width', 'height']
    const rest = frames(app)
    await app.dragAndHold('id:subject-Starred', { x: 0, y: 0 }, { hold: 140 })
    const held = frames(app)
    await app.drop()
    const released = frames(app)

    // The held segment grows by the hub's multiplier ALONG the main axis.
    expect(held.Starred[along]).toBeGreaterThan(rest.Starred[along] * 1.1)
    // Its donors give that gain up; the cross axis never moves.
    for (const segment of ['All', 'Shared'] as const)
      expect(held[segment][along]).toBeLessThan(rest[segment][along])
    for (const frame of ['group', ...SEGMENTS] as const)
      expect(held[frame][across]).toBe(rest[frame][across])
    // The gain is funded, never added: the group keeps its length.
    expect(Math.abs(held.group[along] - rest.group[along])).toBeLessThanOrEqual(EDGE)
    // Releasing returns every frame to where it rested.
    for (const frame of ['group', ...SEGMENTS] as const) {
      for (const extent of ['width', 'height'] as Extent[])
        expect(Math.abs(released[frame][extent] - rest[frame][extent])).toBeLessThanOrEqual(EDGE)
    }
  }
})

test('the squeeze keeps the group\'s length: no donor, or donors at the minimum, means no growth', async () => {
  // One visible option plus the trailing trigger: the trigger never donates.
  const solo = await openButtonGroups({ variant: 'standard', overflow: 'from-1', value: 'All' })
  const soloRest = {
    group: solo.layout('id:subject')!,
    all: solo.layout('id:subject-All')!,
    trigger: solo.layout('id:subject-overflow')!,
  }
  await solo.dragAndHold('id:subject-All', { x: 0, y: 0 }, { hold: 140 })
  expect(solo.layout('id:subject')!.width).toBe(soloRest.group.width)
  expect(solo.layout('id:subject-All')!.width).toBe(soloRest.all.width)
  expect(solo.layout('id:subject-overflow')!.width).toBe(soloRest.trigger.width)
  await solo.drop()

  // xs icon-only: every donor already sits at the 48dp minimum, so nothing gives.
  const floored = await openButtonGroups({
    variant: 'standard',
    size: 'xs',
    options: 'icon-only',
    value: 'Starred',
  })
  const flooredRest = frames(floored)
  await floored.dragAndHold('id:subject-Starred', { x: 0, y: 0 }, { hold: 140 })
  const flooredHeld = frames(floored)
  expect(Math.abs(flooredHeld.group.width - flooredRest.group.width)).toBeLessThanOrEqual(EDGE)
  for (const segment of SEGMENTS)
    expect(flooredHeld[segment].width).toBeGreaterThanOrEqual(flooredRest[segment].width - EDGE)
  await floored.drop()
})

test('a hold after turning expandOnPress on finds the resting sizes measured before', async () => {
  // Turning the knob on changes no frame, so no new onLayout arrives: the
  // resting sizes must already be cached by the off state.
  const app = await openButtonGroups({
    variant: 'connected',
    orientation: 'vertical',
    expandOnPress: false,
  })
  const rest = frames(app)
  await app.press('id:expand')
  await app.press('id:knob-expandOnPress')
  await app.dragAndHold('id:subject-Starred', { x: 0, y: 0 }, { hold: 140 })
  const held = frames(app)
  expect(held.Starred.height).toBeGreaterThan(rest.Starred.height)
  expect(Math.abs(held.group.height - rest.group.height)).toBeLessThanOrEqual(EDGE)
  await app.drop()
})

test('a vertical group rests at its size height with expandOnPress on and off', async () => {
  const off = await openButtonGroups({ variant: 'connected', orientation: 'vertical' })
  const on = await openButtonGroups({
    variant: 'connected',
    orientation: 'vertical',
    expandOnPress: true,
  })
  for (const segment of SEGMENTS) {
    const rest = off.layout(`id:subject-${segment}`)!
    // md's container height: a column hugs at its size's height, expansion on
    // or off (no shells, no caller-owned definite height).
    expect(rest.height).toBe(56)
    expect(on.layout(`id:subject-${segment}`)!.height).toBe(rest.height)
  }
})

test('orientation: the row and the column report through their own group', async () => {
  for (const expandOnPress of [false, true]) {
    const app = await openButtonGroups({ view: 'orientation', expandOnPress })
    for (const orientation of ['horizontal', 'vertical']) {
      for (const segment of SEGMENTS)
        await app.press(`id:subject-${orientation}-${segment}`)
    }
    expect(changes(app)).toEqual(['horizontal', 'vertical'].flatMap(() =>
      SEGMENTS.map(segment => [segment]),
    ))
  }
})

test('overflow: the trailing options collapse into the trigger menu and keep their behavior', async () => {
  const app = await openButtonGroups({ options: 'disabled', overflow: 'from-1', value: 'none' })
  expect(app.shows('id:subject-All')).toBe(true)
  expect(app.shows('id:subject-Starred')).toBe(false)
  expect(app.shows('id:subject-Shared')).toBe(false)
  expect(app.shows('id:subject-overflow')).toBe(true)
  await app.press('id:subject-overflow')
  await app.waitFor('id:subject-overflow-Starred')
  // The hidden disabled option stays disabled in the menu.
  expect(app.enabled('id:subject-overflow-Starred')).toBe(false)
  await expect(() => app.press('id:subject-overflow-Starred')).rejects.toThrow()
  // A menu row keeps the group's selection behavior and closes the menu.
  await app.press('id:subject-overflow-Shared')
  expect(changes(app)).toEqual([
    ['Shared'],
  ])
  await app.waitFor('id:subject-overflow-Shared', { state: 'gone' })
})

test('platform branches: android (native ripple) and web (ink) press the custom and vertical sets', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openButtonGroups({
      options: 'custom',
      orientation: 'vertical',
      value: 'none',
    }, { platform })
    for (const segment of SEGMENTS)
      await app.press(`id:subject-${segment}`)
    expect(changes(app)).toEqual(SEGMENTS.map(segment => [segment]))
    if (platform === 'web')
      await app.hover('id:subject-All')
  }
})

test('Escape returns focus to the overflow trigger so Enter can reopen it', async () => {
  const app = await openButtonGroups({ overflow: 'from-1' }, { platform: 'web' })
  await app.press('id:subject-overflow')
  await app.waitFor('id:subject-overflow-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-overflow-menu', { state: 'gone' })
  await app.keyboard.press('enter')
  await app.waitFor('id:subject-overflow-menu')
})
