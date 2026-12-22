/**
 * IconButton — the prop combinations, driven through the icon-buttons
 * playground.
 *
 * The playground's knobs are the IconButton's props and its examples sweep one
 * of them with the others held, so a combination is an address
 * (`view=size&width=wide&disabled=true`) rather than a fixture row. What is
 * asserted is the component's: press routing per instance, the disabled gate
 * across variants and toggle states, the icon slots, the accessible name the
 * label leaves, and the platform press branches. The playground's own wiring is
 * `playgrounds/icon-buttons/icon-buttons.test.tsx`'s; the toggle's caller loop
 * and the measured frame stay on `tests/fixtures/icon-button.tsx`.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = [
  'standard',
  'filled',
  'tonal',
  'outlined',
  'tinted',
] as const
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const SHAPES = ['round', 'square'] as const
const WIDTHS = ['narrow', 'default', 'wide'] as const
const TOGGLE_STATES = ['default', 'off', 'on'] as const
const TOGGLE_CAPTIONS = ['Default', 'Off', 'On'] as const
const ICONS = [
  'favorite',
  'star',
  'add',
  'close',
  'settings',
  'check',
  'more-vert',
] as const

function openIconButtons(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' } = {}): Promise<App> {
  return openPlayground('icon-buttons', params, options)
}

/** The instances the playground reported a press from, in order. */
function pressed(app: App): (string | undefined)[] {
  return events(app, 'onPress').map(event => event.instance)
}

test('every variant × every toggle state: a press lands on its own instance', async () => {
  for (const variant of VARIANTS) {
    const app = await openIconButtons({ view: 'selected', variant })
    for (const state of TOGGLE_STATES)
      await app.press(`id:subject-${state}`)
    expect(pressed(app)).toEqual([...TOGGLE_CAPTIONS])
  }
})

test('every width × every size × every shape: a press lands on its own instance', async () => {
  for (const shape of SHAPES) {
    for (const width of WIDTHS) {
      const app = await openIconButtons({ view: 'size', shape, width })
      for (const size of SIZES)
        await app.press(`id:subject-${size}`)
      expect(pressed(app)).toEqual([...SIZES])
    }
  }
})

test('every shape × every toggle state: both silhouettes press their own instances', async () => {
  for (const shape of SHAPES) {
    const app = await openIconButtons({ view: 'selected', shape })
    for (const state of TOGGLE_STATES)
      await app.press(`id:subject-${state}`)
    expect(pressed(app)).toEqual([...TOGGLE_CAPTIONS])
  }
})

test('disabled gates every variant and every toggle state: no press is reported', async () => {
  for (const view of ['variant', 'selected'] as const) {
    const app = await openIconButtons({ view, disabled: true })
    const slugs = view === 'variant'
      ? VARIANTS
      : TOGGLE_STATES
    for (const slug of slugs) {
      expect(app.enabled(`id:subject-${slug}`)).toBe(false)
      await expect(() => app.press(`id:subject-${slug}`)).rejects.toThrow()
    }
    expect(pressed(app)).toEqual([])
  }
})

test('icon slots: every icon renders and stays pressable', async () => {
  const app = await openIconButtons({ view: 'icon' })
  for (const icon of ICONS)
    await app.press(`id:subject-${icon}`)
  expect(pressed(app)).toEqual([...ICONS])
})

test('accessible name: the label is surfaced and the button presses by it', async () => {
  const app = await openIconButtons({ icon: 'favorite' })
  expect(app.shows('label:favorite')).toBe(true)
  await app.press('label:favorite')
  expect(pressed(app)).toHaveLength(1)
})

test('platforms: android and web both press every variant, the hover row only on web', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openIconButtons({ view: 'variant' }, { platform })
    for (const variant of VARIANTS)
      await app.press(`id:subject-${variant}`)
    expect(pressed(app)).toEqual([...VARIANTS])
    if (platform === 'web')
      await app.hover('id:subject-filled')
  }
})
