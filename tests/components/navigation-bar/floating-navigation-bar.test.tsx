/**
 * FloatingNavigationBar — selection (controlled and uncontrolled), the disabled gate,
 * roving keyboard navigation, roles/states/badges and the full-content pill anatomy.
 *
 * The tokens (colours, elevation, sizes, typescale) are DECLARED in
 * `./floating-tokens.ts` and resolved by the token suite; this suite asserts behaviour,
 * accessibility and structure only (no colours, geometry or pixels).
 */
import { expect, open, test } from 'nsh/test'
import { hasViewInside } from '../../layout-query'

const FIXTURE = '../../fixtures/floating-navigation-bar.tsx'

test('controlled selection: a press reports its id, moves the selected state, and repeats report again', async () => {
  const app = await open(FIXTURE, { clock: {} })
  expect(app.texts()).toContain('controlled: home')
  expect(app.accessibility('id:fnb-home')?.selected).toBe(true)
  expect(app.accessibility('id:fnb-search')?.selected).toBe(false)

  await app.press('id:fnb-search')
  await app.waitFor('text:controlled: search')
  expect(app.accessibility('id:fnb-search')?.selected).toBe(true)
  expect(app.accessibility('id:fnb-home')?.selected).toBe(false)

  await app.press('id:fnb-search')
  await app.waitFor('text:changes: search,search')
  await app.press('id:fnb-profile')
  await app.waitFor('text:controlled: profile')
  expect(app.texts()).toContain('changes: search,search,profile')
})

test('uncontrolled selection: starts at defaultValue and updates its own selection on press', async () => {
  const app = await open(FIXTURE, { clock: {} })
  expect(app.accessibility('id:fnb-u-search')?.selected).toBe(true)
  expect(app.accessibility('id:fnb-u-home')?.selected).toBe(false)

  await app.press('id:fnb-u-profile')
  await app.waitFor('text:uncontrolled presses: profile')
  expect(app.accessibility('id:fnb-u-profile')?.selected).toBe(true)
  expect(app.accessibility('id:fnb-u-search')?.selected).toBe(false)
  // The controlled bar is independent.
  expect(app.texts()).toContain('controlled: home')
})

test('disabled destination: rejects presses, exposes the disabled state, and its neighbours still report', async () => {
  const app = await open(FIXTURE, { clock: {} })
  expect(app.enabled('id:fnb-favorites')).toBe(false)
  expect(app.accessibility('id:fnb-favorites')?.disabled).toBe(true)
  await expect(() => app.press('id:fnb-favorites')).rejects.toThrow()
  // The rejected press wrote nothing.
  expect(app.texts()).toContain('changes: —')

  await app.press('id:fnb-home')
  await app.press('id:fnb-profile')
  await app.waitFor('text:changes: home,profile')
})

test('keyboard: ONE Tab stop, arrows move focus skipping disabled, Home/End reach the ends, Enter/Space select', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })

  // First Tab lands on the first destination (Home); arrows only move focus.
  await app.keyboard.press('tab')
  await app.keyboard.press('right')
  // Favorites is disabled and skipped, so one more Right lands on Profile.
  await app.keyboard.press('right')
  expect(app.texts()).toContain('controlled: home')
  await app.keyboard.press('enter')
  await app.waitFor('text:controlled: profile')

  // Left returns to Search; Space selects the focused destination.
  await app.keyboard.press('left')
  await app.keyboard.press('space')
  await app.waitFor('text:controlled: search')

  // Home/End jump to the enabled ends without selecting until activated.
  await app.keyboard.press('home')
  expect(app.texts()).toContain('controlled: search')
  await app.keyboard.press('space')
  await app.waitFor('text:controlled: home')
  await app.keyboard.press('end')
  await app.keyboard.press('enter')
  await app.waitFor('text:controlled: profile')

  // The bar is ONE Tab stop: Tab leaves the whole first bar for the second bar's
  // first enabled destination (Home), never for another destination of the first bar.
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:uncontrolled presses: home')
  expect(app.texts()).toContain('controlled: profile')
})

test('a11y: tablist/tab roles, selected/disabled states and the badge value name', async () => {
  const app = await open(FIXTURE, { clock: {} })
  expect(app.shows('role:tablist')).toBe(true)
  expect(app.count('role:tab')).toBe(12)
  expect(app.accessibility('id:fnb-home')?.role).toBe('tab')
  expect(app.accessibility('id:fnb-profile')?.selected).toBe(false)

  // The badge value joins the destination's ONE name and hides while selected (unread).
  expect(app.count('role:tab[Updates, 7]')).toBe(1)
  await app.press('id:fnb-b-updates')
  await app.waitFor('text:badges: updates')
  expect(app.accessibility('id:fnb-b-updates')?.selected).toBe(true)
  expect(app.count('role:tab[Updates, 7]')).toBe(0)
  expect(app.count('role:tab[Updates]')).toBe(1)
  expect(app.texts()).not.toContain('7')
})

test('anatomy: the pill indicator lives inside the tab host that also wraps the icon and label', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // The role=tab host contains the visible label and the indicator layer: the
  // full-content pill encloses BOTH the icon and the label. An unselected
  // indicator is scaled to zero, so 0.12's drawn selector cannot see it; the
  // layout tree still proves the structural containment.
  expect(app.count('id:fnb-home >> text:Home')).toBe(1)
  expect(hasViewInside(app, 'fnb-home', 'fnb-home-indicator')).toBe(true)
  expect(app.count('id:fnb-search >> text:Search')).toBe(1)
  expect(hasViewInside(app, 'fnb-search', 'fnb-search-indicator')).toBe(true)

  // The standalone FloatingNavigationBarItem renders the same full indicator and host.
  expect(app.accessibility('id:fnb-st-home')?.role).toBe('tab')
  expect(app.accessibility('id:fnb-st-home')?.selected).toBe(false)
  expect(app.count('id:fnb-st-home >> text:Home')).toBe(1)
  expect(hasViewInside(app, 'fnb-st-home', 'fnb-st-home-indicator')).toBe(true)
  await app.press('id:fnb-st-home')
  await app.waitFor('text:standalone: true presses: 1')
  expect(app.accessibility('id:fnb-st-home')?.selected).toBe(true)
})
