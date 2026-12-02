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
