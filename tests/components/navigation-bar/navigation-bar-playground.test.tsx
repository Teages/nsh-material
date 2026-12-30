/**
 * NavigationBar — the prop combinations, driven through the navigation-bar
 * playground.
 *
 * The playground's `items` knob is a preset of destination sets and the other
 * knobs are the bar's props, so a combination is an address
 * (`items=labels&variant=baseline&value=home`) rather than a fixture row. What
 * is asserted is the component's: press routing per destination and item set,
 * the disabled gate, the drawn badge slot and the unread badge rule, and the
 * item-level label rules at both variants. The playground's own wiring is
 * `playgrounds/navigation-bar/navigation-bar.test.tsx`'s.
 */

import { expect, test } from 'nsh/test'
import { layoutNode } from '../../layout-query'
import { events, openPlayground } from '../../playground'

const VARIANTS = ['expressive', 'baseline'] as const

/** Each item set's destinations, in order, and the one it disables. */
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
  horizontal: [
    'home',
    'search',
    'favorites',
    'profile',
  ],
  labels: [
    'home',
    'search',
    'favorites',
    'profile',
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
      const app = await openPlayground('navigation-bar', { items, variant })
      const enabled = items === 'disabled'
        ? ids.filter(id => id !== 'favorites')
        : ids
      for (const id of enabled)
        await app.press(`id:subject-${id}`)
      expect(reported(app)).toEqual([...enabled])
    }
  }
})

test('every variant: a repeated press is reported again, one destination at a time', async () => {
  for (const variant of VARIANTS) {
    const app = await openPlayground('navigation-bar', { variant })
    await app.press('id:subject-favorites')
    await app.press('id:subject-favorites')
    await app.press('id:subject-search')
    expect(reported(app)).toEqual(['favorites', 'favorites', 'search'])
  }
})

test('every variant: a disabled destination stays inert while its enabled neighbours report', async () => {
  for (const variant of VARIANTS) {
    const app = await openPlayground('navigation-bar', { items: 'disabled', variant })
    await app.press('id:subject-home')
    expect(app.enabled('id:subject-favorites')).toBe(false)
    await expect(() => app.press('id:subject-favorites')).rejects.toThrow()
    await app.press('id:subject-profile')
    expect(reported(app)).toEqual(['home', 'profile'])
  }
})

test('badge value form: the drawn count rides its destination, unread hides while selected, a plain count persists', async () => {
  const app = await openPlayground('navigation-bar', { items: 'badges' })
  // The drawn badge is inside the destination's cell; the spoken count joins
  // the destination in the item's ONE name.
  expect(app.count('id:subject-favorites >> text:3')).toBe(1)
  expect(app.count('role:tab[Favorites, 3]')).toBe(1)
  expect(app.count('role:tab[Profile, 12]')).toBe(1)

  // `unread` hides the badge (and its name) while its destination is selected.
  const selected = await openPlayground('navigation-bar', { items: 'badges', value: 'favorites' })
  expect(selected.count('role:tab[Favorites]')).toBe(1)
  expect(selected.count('role:tab[Favorites, 3]')).toBe(0)
  expect(selected.texts()).not.toContain('3')
  // Selecting another destination brings the unread badge back…
  await selected.press('id:subject-home')
  expect(selected.count('role:tab[Favorites, 3]')).toBe(1)
  expect(selected.texts()).toContain('3')
  // …while a count WITHOUT `unread` persists through its own selection.
  await selected.press('id:subject-profile')
  expect(selected.count('role:tab[Profile, 12]')).toBe(1)
})

test('label rule: `alwaysShowLabel: false` hides the unselected label and the selection mounts it', async () => {
  const app = await openPlayground('navigation-bar', { items: 'labels', value: 'home' })
  expect(app.texts()).not.toContain('Favorites')
  await app.press('id:subject-favorites')
  expect(app.texts()).toContain('Favorites')
  await app.press('id:subject-home')
  expect(app.texts()).not.toContain('Favorites')
})

test('label rule: expressive start items always show their label; the baseline ignores the start position', async () => {
  const expressive = await openPlayground('navigation-bar', { items: 'labels', value: 'home' })
  // `iconPosition: 'start'` forces the label on in the expressive (horizontal)
  // item set even with `alwaysShowLabel: false`.
  expect(expressive.texts()).toContain('Profile')

  const baseline = await openPlayground('navigation-bar', { items: 'labels', value: 'home', variant: 'baseline' })
  // The baseline set has no horizontal item rows, so the start position is
  // ignored and the unselected label follows the vertical rule.
  expect(baseline.texts()).not.toContain('Profile')
  await baseline.press('id:subject-profile')
  expect(baseline.texts()).toContain('Profile')
})

test('floating bar: every item set reports its presses and the disabled destination stays inert', async () => {
  for (const [items, ids] of Object.entries(ITEM_SETS)) {
    const app = await openPlayground('navigation-bar', { component: 'floating', items })
    const enabled = items === 'disabled'
      ? ids.filter(id => id !== 'favorites')
      : ids
    for (const id of enabled)
      await app.press(`id:subject-${id}`)
    expect(reported(app)).toEqual([...enabled])
    // The floating destination is the one with the full-content pill indicator.
    // Home is unselected after the presses above, so its indicator is scaled to
    // zero and only the layout tree still lists it.
    expect(layoutNode(app, 'subject-home-indicator')).toBeDefined()
    if (items === 'disabled') {
      expect(app.enabled('id:subject-favorites')).toBe(false)
      await expect(() => app.press('id:subject-favorites')).rejects.toThrow()
    }
  }
})
