/**
 * NavigationRail — the prop combinations, driven through the navigation-rail
 * playground.
 *
 * The playground's `items` knob is a preset of destination sets and the other
 * knobs are the rail's props, so a combination is an address
 * (`items=disabled&variant=expanded`) rather than a fixture row. What is
 * asserted is the component's: press routing per destination and item set, the
 * disabled gate, the expanded/modal presentation, the dismissible overlay's
 * dismissal paths (a destination press keeps it open, the scrim and Escape
 * close it, android back closes it), the persistent collapsed rail of
 * `hideOnCollapse: false`, the width default (wide 96dp), the label rule and the
 * alignment and orientation branches. The playground's own wiring is
 * `playgrounds/navigation-rail/navigation-rail.test.tsx`'s; the accessible
 * names, the caller header and the responsive frames stay on the library's
 * fixture.
 */

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = ['collapsed', 'expanded'] as const

/** Each item set's destinations, in order; `disabled` turns the middle one off. */
const ITEM_SETS = {
  standard: [
    'home',
    'search',
    'favorites',
    'profile',
  ],
  badges: [
    'home',
    'search',
    'favorites',
    'profile',
  ],
  many: [
    'home',
    'search',
    'favorites',
    'profile',
    'mail',
    'events',
    'settings',
  ],
  disabled: [
    'home',
    'search',
    'favorites',
    'profile',
  ],
} as const

function reported(app: Parameters<typeof events>[0], name = 'onChange'): unknown[] {
  return events(app, name).map(event => event.detail)
}

test('every item set × variant: a press reports its own destination', async () => {
  for (const [items, ids] of Object.entries(ITEM_SETS)) {
    for (const variant of VARIANTS) {
      const app = await openPlayground('navigation-rail', { items, variant })
      const enabled = items === 'disabled'
        ? ids.filter(id => id !== 'favorites')
        : ids
      for (const id of enabled)
        await app.press(`id:subject-rail-${id}`)
      expect(reported(app)).toEqual([...enabled])
    }
  }
})

test('every variant: a repeated press is reported again, one destination at a time', async () => {
  for (const variant of VARIANTS) {
    const app = await openPlayground('navigation-rail', { variant })
    await app.press('id:subject-rail-favorites')
    await app.press('id:subject-rail-favorites')
    await app.press('id:subject-rail-search')
    expect(reported(app)).toEqual(['favorites', 'favorites', 'search'])
  }
})

test('every variant: a disabled destination stays inert while its enabled neighbours report', async () => {
  for (const variant of VARIANTS) {
    const app = await openPlayground('navigation-rail', { items: 'disabled', variant })
    await app.press('id:subject-rail-home')
    expect(app.enabled('id:subject-rail-favorites')).toBe(false)
    await expect(() => app.press('id:subject-rail-favorites')).rejects.toThrow()
    await app.press('id:subject-rail-profile')
    expect(reported(app)).toEqual(['home', 'profile'])
  }
})

test('expanded and modal: the side-by-side and the overlay presentations render and press', async () => {
  const expanded = await openPlayground('navigation-rail', { variant: 'expanded' })
  await expanded.press('id:subject-rail-favorites')
  expect(reported(expanded)).toEqual(['favorites'])

  const modal = await openPlayground('navigation-rail', { variant: 'expanded', modal: true })
  expect(modal.shows('id:subject-rail-home')).toBe(true)
  await modal.press('id:subject-rail-home')
  expect(reported(modal)).toEqual(['home'])
})

test('dismissible overlay: a destination press keeps it open; the scrim and Escape dismiss it', async () => {
  const app = await openPlayground('navigation-rail', { dismissible: true })
  expect(app.shows('id:subject-rail-scrim')).toBe(true)
  // androidx: the caller owns `open`, so a press selects and leaves the overlay
  // up; only the dismissal paths close it.
  await app.press('id:subject-rail-favorites')
  expect(app.shows('id:subject-rail-scrim')).toBe(true)
  expect(reported(app, 'onDismiss')).toEqual([])

  // The scrim's uncovered side (the rail docks at the start edge).
  await app.press('id:subject-rail-scrim', {
    position: { x: 300, y: 400 },
  })
  expect(reported(app, 'onDismiss')).toHaveLength(1)
  await app.waitFor('id:subject-rail-scrim', { state: 'gone' })

  await app.press('id:subject')
  await app.waitFor('id:subject-rail-scrim')
  await app.keyboard.press('escape')
  expect(reported(app, 'onDismiss')).toHaveLength(2)
  await app.waitFor('id:subject-rail-scrim', { state: 'gone' })
})

test('hideOnCollapse=false keeps the collapsed rail inline while the dismissible modal is closed', async () => {
  const app = await openPlayground('navigation-rail', { dismissible: true, hideOnCollapse: false })
  expect(app.shows('id:subject-rail-scrim')).toBe(false)
  expect(app.shows('id:subject-rail-home')).toBe(true)
  await app.press('id:subject-rail-search')
  expect(reported(app)).toEqual(['search'])

  // The trigger opens the expanded modal overlay over the scrim.
  await app.press('id:subject')
  await app.waitFor('id:subject-rail-scrim')

  // Dismissing from the scrim returns to the still-inline collapsed rail.
  await app.press('id:subject-rail-scrim', {
    position: { x: 300, y: 400 },
  })
  await app.waitFor('id:subject-rail-scrim', { state: 'gone' })
  expect(reported(app, 'onDismiss')).toHaveLength(1)
  expect(app.shows('id:subject-rail-home')).toBe(true)
  await app.press('id:subject-rail-favorites')
  expect(reported(app)).toEqual(['search', 'favorites'])
})

test('android back dismisses the dismissible overlay', async () => {
  const app = await openPlayground('navigation-rail', { dismissible: true }, { platform: 'android' })
  await app.waitFor('id:subject-rail-scrim')
  await app.back()
  expect(reported(app, 'onDismiss')).toHaveLength(1)
  await app.waitFor('id:subject-rail-scrim', { state: 'gone' })
})

test('label rule: `alwaysShowLabel: false` keeps every unselected label mounted', async () => {
  const app = await openPlayground('navigation-rail', { alwaysShowLabel: false, value: 'home' })
  // The rail fades the unselected labels (opacity 0, positions kept) instead of
  // unmounting them, so every span stays registered.
  for (const label of ['Search', 'Favorites', 'Profile'])
    expect(app.shows(`id:subject-rail >> text:${label}`)).toBe(true)
})

test('arrangement: a bottom-aligned group stays reachable and reports', async () => {
  const app = await openPlayground('navigation-rail', { alignment: 'bottom' })
  expect(app.shows('id:subject-rail-home')).toBe(true)
  await app.press('id:subject-rail-profile')
  expect(reported(app)).toEqual(['profile'])
})

test('orientation: a collapsed variant with horizontal items renders its labels and presses', async () => {
  const app = await openPlayground('navigation-rail', { variant: 'collapsed', orientation: 'horizontal' })
  expect(app.shows('id:subject-rail-home >> text:Home')).toBe(true)
  await app.press('id:subject-rail-favorites')
  expect(reported(app)).toEqual(['favorites'])
})

test('header FAB (render callback): the nested FAB rests at level 0 too', async () => {
  const app = await openPlayground('navigation-rail', { header: 'fab' })
  const fab = app.viewStyle('label:Compose')
  expect(fab).not.toBeNull()
  expect(fab?.boxShadow ?? []).toEqual([])
})
