/**
 * Button — the prop combinations, driven through the buttons playground.
 *
 * The playground's knobs are the Button's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`view=size&variant=tonal&disabled=true`) rather than a fixture row. What is
 * asserted is the component's: press routing per instance, the disabled and
 * loading gates, the icon slots, the optional-`selected` role boundary and the
 * platform press branches. The playground's own wiring is
 * `playgrounds/buttons/buttons.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = [
  'filled',
  'elevated',
  'tonal',
  'outlined',
  'text',
] as const
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const

function openButtons(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' | 'macos' } = {}): Promise<App> {
  return openPlayground('buttons', params, options)
}

/** The instances the playground reported a press from, in order. */
function pressed(app: App): (string | undefined)[] {
  return events(app, 'onPress').map(event => event.instance)
}

test('every variant × size: a press lands on its own instance', async () => {
  for (const variant of VARIANTS) {
    const app = await openButtons({ view: 'size', variant })
    for (const size of SIZES)
      await app.press(`id:subject-${size}`)
    expect(pressed(app)).toEqual([...SIZES])
  }
})

test('every variant × shape: both silhouettes press', async () => {
  for (const variant of VARIANTS) {
    const app = await openButtons({ view: 'shape', variant })
    await app.press('id:subject-round')
    await app.press('id:subject-square')
    expect(pressed(app)).toHaveLength(2)
  }
})

test('disabled gates every variant and every size: no press is reported', async () => {
  for (const view of ['variant', 'size'] as const) {
    const app = await openButtons({ view, disabled: true })
    const slugs = view === 'variant'
      ? VARIANTS
      : SIZES
    for (const slug of slugs) {
      expect(app.enabled(`id:subject-${slug}`)).toBe(false)
      await expect(() => app.press(`id:subject-${slug}`)).rejects.toThrow()
    }
    expect(pressed(app)).toEqual([])
  }
})

test('loading gates every variant, and the same instances press once it ends', async () => {
  const app = await openButtons({ view: 'variant', loading: true })
  for (const variant of VARIANTS)
    await expect(() => app.press(`id:subject-${variant}`)).rejects.toThrow()
  expect(pressed(app)).toEqual([])
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-loading')
  for (const variant of VARIANTS)
    await app.press(`id:subject-${variant}`)
  expect(pressed(app)).toHaveLength(VARIANTS.length)
})

test('icon slots: every leading icon, with a trailing one, renders and presses', async () => {
  const app = await openButtons({ view: 'leading-icon', trailingIcon: 'close' })
  const icons = [
    'none',
    'check',
    'favorite',
    'star',
    'settings',
  ]
  for (const icon of icons)
    await app.press(`id:subject-${icon}`)
  expect(pressed(app)).toHaveLength(icons.length)
})

test('toggle role: button semantics across the optional `selected` boundary', async () => {
  // The regression this pins is the 0.3-era `checkbox` role: the toggle is a
  // plain `role="button"` (pressed state in `accessibilityState.pressed`) at
  // every step, including back to undefined on the same instance.
  const app = await openButtons()
  const holdsButtonRole = () => {
    expect(app.shows('role:button[Button]')).toBe(true)
    expect(app.shows('role:checkbox[Button]')).toBe(false)
  }
  holdsButtonRole()
  await app.press('id:expand')
  await app.waitFor('id:panel')
  for (const step of ['false', 'true', 'default'] as const) {
    await app.press(`id:knob-selected-${step}`)
    holdsButtonRole()
  }
})

test('platforms: android and web both press every variant, the hover row only on web', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openButtons({ view: 'variant' }, { platform })
    for (const variant of VARIANTS)
      await app.press(`id:subject-${variant}`)
    expect(pressed(app)).toHaveLength(VARIANTS.length)
    if (platform === 'web')
      await app.hover('id:subject-filled')
  }
})
