/**
 * SegmentedButton — the prop combinations, driven through the segmented-buttons
 * playground.
 *
 * The playground's knobs are the SegmentedButton's props and its examples sweep
 * one of them with the others held, so a combination is an address
 * (`view=options&options=icon-only&multiple=true`) rather than a fixture row.
 * What is asserted is the component's: the selection a press reports, the
 * momentary re-fire, multi-select toggling, the disabled gate, the icon/custom
 * slots and the action name of an icon-only segment, and the platform press
 * branches. The playground's own wiring is
 * `playgrounds/segmented-buttons/segmented-buttons.test.tsx`'s; the named
 * radiogroup/group roles (the `label` prop is accessibility-only, which the
 * playground leaves out) and the keyboard contract stay in this family's suite.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const OPTION_SETS = ['labels', 'icons', 'icon-only'] as const
const SEGMENTS = ['Mon', 'Tue', 'Wed'] as const

function openSegmentedButtons(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' } = {}): Promise<App> {
  return openPlayground('segmented-buttons', params, options)
}

/** Every reported selection, in order. */
function changes(app: App): unknown[] {
  return events(app, 'onChange').map(event => event.detail)
}

test('every options preset × every segment: a press reports its own id', async () => {
  for (const preset of OPTION_SETS) {
    const app = await openSegmentedButtons({ options: preset, value: 'none' })
    for (const segment of SEGMENTS)
      await app.press(`id:subject-${segment}`)
    expect(changes(app)).toEqual(SEGMENTS.map(segment => [segment]))
  }
})

test('single-select is momentary: pressing the current segment re-fires its id', async () => {
  const app = await openSegmentedButtons({ value: 'Mon' })
  await app.press('id:subject-Mon')
  await app.press('id:subject-Tue')
  await app.press('id:subject-Mon')
  expect(changes(app)).toEqual([
    ['Mon'],
    ['Tue'],
    ['Mon'],
  ])
})

test('multiple: presses toggle ids in and out of the value array', async () => {
  const app = await openSegmentedButtons({ multiple: true, value: 'none' })
  await app.press('id:subject-Mon')
  await app.press('id:subject-Tue')
  await app.press('id:subject-Mon')
  expect(changes(app)).toEqual([
    ['Mon'],
    ['Mon', 'Tue'],
    ['Tue'],
  ])
})

test('disabled: the disabled segment is gated while its siblings report', async () => {
  const app = await openSegmentedButtons({ options: 'disabled', value: 'none' })
  expect(app.enabled('id:subject-Wed')).toBe(false)
  await expect(() => app.press('id:subject-Wed')).rejects.toThrow()
  await app.press('id:subject-Mon')
  await app.press('id:subject-Tue')
  expect(changes(app)).toEqual([
    ['Mon'],
    ['Tue'],
  ])
})

test('icon-only segments carry the action label as their name', async () => {
  const app = await openSegmentedButtons({ options: 'icon-only', value: 'none' })
  expect(app.count('role:radio[Mon]')).toBe(1)
  expect(app.count('role:radio[Tue]')).toBe(1)
  expect(app.count('role:radio[Wed]')).toBe(1)
  await app.press('role:radio[Tue]')
  expect(changes(app)).toEqual([
    ['Tue'],
  ])
})

test('platform branches: android (native ripple) and web (ink) press every segment', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openSegmentedButtons({ value: 'none' }, { platform })
    for (const segment of SEGMENTS)
      await app.press(`id:subject-${segment}`)
    expect(changes(app)).toEqual(SEGMENTS.map(segment => [segment]))
    if (platform === 'web')
      await app.hover('id:subject-Mon')
  }
})
