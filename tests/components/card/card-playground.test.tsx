/**
 * Card — the prop combinations, driven through the cards playground.
 *
 * The playground's knobs are the Card's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`view=variants&onPress=true&disabled=true`) rather than a fixture row. What
 * is asserted is the component's: press routing per variant, the disabled and
 * static-surface gates, the long-press channel that must not fire the primary
 * press, the `role` choice and the platform press branches. The playground's
 * own wiring is `playgrounds/cards/cards.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = ['filled', 'elevated', 'outlined'] as const

function openCards(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' | 'macos' } = {}): Promise<App> {
  return openPlayground('cards', params, options)
}

/** The instances the playground reported a callback from, in order. */
function reported(app: App, name: string): (string | undefined)[] {
  return events(app, name).map(event => event.instance)
}

test('every variant reports its own presses, and repeats keep counting', async () => {
  const app = await openCards({ view: 'variants', onPress: true })
  for (const variant of VARIANTS)
    await app.press(`id:subject-${variant}`)
  expect(reported(app, 'onPress')).toEqual([...VARIANTS])
  await app.press('id:subject-elevated')
  await app.press('id:subject-elevated')
  expect(reported(app, 'onPress')).toEqual([...VARIANTS, 'elevated', 'elevated'])
})

test('disabled gates every variant, and a static card is no press host at all', async () => {
  const app = await openCards({ view: 'variants', onPress: true, disabled: true })
  for (const variant of VARIANTS) {
    expect(app.enabled(`id:subject-${variant}`)).toBe(false)
    await expect(() => app.press(`id:subject-${variant}`)).rejects.toThrow()
  }
  expect(reported(app, 'onPress')).toEqual([])

  // Supplying `onPress` is what makes a card a press host: without it the card
  // is a role-less surface that takes no press (accessibility.md:
  // "Non-actionable cards don't ripple"), whichever variant it is.
  const statics = await openCards({ view: 'variants' })
  for (const variant of VARIANTS) {
    expect(statics.accessibility(`id:subject-${variant}`)?.role).toBeUndefined()
    await expect(() => statics.press(`id:subject-${variant}`)).rejects.toThrow()
  }
  expect(statics.count('role:link')).toBe(0)

  const surfaces = await openCards({ view: 'pressable' })
  expect(surfaces.accessibility('id:subject-off')?.role).toBeUndefined()
  expect(surfaces.accessibility('id:subject-on')?.role).toBe('button')
  await surfaces.press('id:subject-on')
  expect(reported(surfaces, 'onPress')).toEqual(['On'])
})

test('disabled dims the card content to the 0.38 disabled cue', async () => {
  const app = await openCards({ view: 'disabled' })
  expect(app.viewStyle('id:subject-off-content')?.opacity).toBe(1)
  expect(Math.abs((app.viewStyle('id:subject-on-content')?.opacity ?? 0) - 0.38)).toBeLessThan(1e-6)
})

test('long press reports its own channel across every variant; a disabled card refuses both', async () => {
  const app = await openCards({ view: 'variants', onPress: true })
  for (const variant of VARIANTS)
    await app.longPress(`id:subject-${variant}`)
  await app.clock!.runFor(600)
  expect(reported(app, 'onLongPress')).toEqual([...VARIANTS])
  // The single-pointer alternative never also fires the primary press.
  expect(reported(app, 'onPress')).toEqual([])
  await app.press('id:subject-filled')
  expect(reported(app, 'onPress')).toEqual(['filled'])
  expect(reported(app, 'onLongPress')).toEqual([...VARIANTS])

  const disabled = await openCards({ view: 'variants', onPress: true, disabled: true })
  for (const variant of VARIANTS) {
    await disabled.longPress(`id:subject-${variant}`).catch(() => {})
    await disabled.press(`id:subject-${variant}`).catch(() => {})
  }
  expect(events(disabled)).toEqual([])
})

test('role: a disabled card keeps the button role, and `link` picks the other press host', async () => {
  const disabled = await openCards({ view: 'variants', onPress: true, disabled: true })
  for (const variant of VARIANTS) {
    expect(disabled.accessibility(`id:subject-${variant}`)?.role).toBe('button')
    expect(disabled.enabled(`id:subject-${variant}`)).toBe(false)
  }

  const roles = await openCards({ view: 'role', onPress: true })
  expect(roles.accessibility('id:subject-button')?.role).toBe('button')
  expect(roles.accessibility('id:subject-link')?.role).toBe('link')
  // The link is the ONLY link element: the other press host stays a button.
  expect(roles.count('role:link')).toBe(1)
  await roles.press('id:subject-link')
  expect(reported(roles, 'onPress')).toEqual(['link'])
})

test('platform branches: android and web take a press on every variant, and the hover paths do not throw', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openCards({ view: 'variants', onPress: true }, { platform })
    for (const variant of VARIANTS)
      await app.press(`id:subject-${variant}`)
    expect(reported(app, 'onPress')).toEqual([...VARIANTS])
    if (platform === 'web')
      await app.hover('id:subject-elevated')
  }
  // A static card's hover (no state layer, no lift) must not throw either.
  const surfaces = await openCards({ view: 'pressable' }, { platform: 'web' })
  await surfaces.hover('id:subject-off')
})
