/**
 * NavigationBar — presses, gating and the label lifecycle.
 *
 * The flexible/horizontal item colors, the label-medium typescale, the
 * container and indicator geometry, the androidx disabled content row and the
 * horizontal item set are DECLARED in `./tokens.ts`, so nothing here replays
 * `comp.navBar.* → md.sys.* → #hex`: resolution is the token suite's contract
 * (`tests/foundation/component-tokens.spec.tsx`, `token-node.spec.tsx`,
 * `material-theme.spec.tsx`), a column override is the same core's
 * (`comp-tokens-direct.spec.tsx`), and the row ADDRESSES are guarded once,
 * globally, by `tests/foundation/token-naming.spec.tsx`.
 *
 * What is left is what a declaration cannot answer: selection reporting with
 * an ENABLED positive control before the disabled assertion (false-pass
 * guard), the badge slot, `alwaysShowLabel`'s label mount/unmount cycle, the
 * centered arrangement math and the horizontal item set's always-show-labels
 * rule. Painted pixels stay with `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import {
  navigationBarCenteredArrangement,
  navigationBarIconState,
  SELECTED_ICON_STROKE_WIDTH,
} from '../../../src/components/navigation-bar'

test('selection: an ENABLED item reports through onPress before any disabled test (false-pass guard)', async () => {
  const app = await open('./tests/fixtures/navigation-bar.tsx', { clock: {} })
  expect(app.texts()).toContain('main: home')
  await app.press('id:nb-search')
  expect(app.texts()).toContain('main: search')
  await app.press('id:nb-home')
  expect(app.texts()).toContain('main: home')
})

test('disabled: the positive control reports first, the disabled item rejects presses', async () => {
  const app = await open('./tests/fixtures/navigation-bar.tsx', { clock: {} })
  // positive control: an enabled item of the SAME bar reports
  await app.press('id:nb5-two')
  expect(app.texts()).toContain('five: two')
  // the disabled item is inert
  expect(app.enabled('id:nb5-five')).toBe(false)
  await expect(() => app.press('id:nb5-five')).rejects.toThrow()
  expect(app.texts()).toContain('five: two')
})

test('badge slot: a badge element renders inside the item (icon anatomy position)', async () => {
  const app = await open('./tests/fixtures/navigation-bar.tsx', { clock: {} })
  // the badge is a caller element (md.comp.badge.* via ./badge) — its
  // count text is a real span on the bar
  expect(app.texts()).toContain('3')
})

test('alwaysShowLabel=false: the unselected label unmounts and mounts on selection', async () => {
  const app = await open('./tests/fixtures/navigation-bar.tsx', { clock: {} })
  // "Four" starts unselected (the bar's value is "one") — no label
  expect(app.texts()).not.toContain('Four')
  await app.press('id:nb5-four')
  expect(app.texts()).toContain('Four')
  // selection moves away — the label hides again (a selected destination
  // ALWAYS shows its label; unselected ones only with alwaysShowLabel)
  await app.press('id:nb5-one')
  expect(app.texts()).not.toContain('Four')
})

test('badge a11y: the badge is read after the destination, dot and empty badges included', async () => {
  const app = await open('./tests/fixtures/navigation-bar.tsx', { clock: {} })
  // badges/accessibility.md §Labeling elements: "The accessibility label for
  // a badge item will be read after its navigation destination." — the item is
  // ONE element, so the count joins its name.
  expect(app.count('role:tab[Messages, 7]')).toBe(1)
  // "non-counting badges will simply announce New notification".
  expect(app.count('role:tab[Updates, New notification]')).toBe(1)
  // "When the visible UI text is ambiguous, accessibility labels need to be
  // more descriptive" (Library → Music library); a badge that draws nothing
  // (count 0) contributes nothing to the name.
  expect(app.count('role:tab[Music library]')).toBe(1)
  expect(app.texts()).toContain('Library')
  // The drawn badge is the caller's element and still renders (the hub's
  // unread "hidden once selected" rule is the caller's — the item type
  // records it as deferred); selection does not re-name a destination.
  expect(app.texts()).toContain('7')
  await app.press('id:nba-updates')
  await app.waitFor('text:badges: updates')
  expect(app.count('role:tab[Messages, 7]')).toBe(1)
  expect(app.count('role:tab[Updates, New notification]')).toBe(1)
})

test('badge value form: an unread badge is hidden and unspoken while selected, and returns when unselected', async () => {
  const app = await open('./tests/fixtures/navigation-bar.tsx', { clock: {} })
  // The value form draws the badge and derives its spoken text: the count
  // joins the destination in the item's ONE name.
  expect(app.count('role:tab[News, 42]')).toBe(1)
  expect(app.count('role:tab[Profile, Unread activity]')).toBe(1)
  expect(app.texts()).toContain('42')
  await app.press('id:nbu-news')
  await app.waitFor('text:unread: news')
  // badges/accessibility.md §Interaction & style: "When a badge is used to
  // indicate an unread notification, the badge gets hidden once it's
  // selected." — the badge leaves the tree AND the item's name.
  expect(app.count('role:tab[News]')).toBe(1)
  expect(app.count('role:tab[News, 42]')).toBe(0)
  expect(app.texts()).not.toContain('42')
  await app.press('id:nbu-inbox')
  await app.waitFor('text:unread: inbox')
  expect(app.count('role:tab[News, 42]')).toBe(1)
  expect(app.texts()).toContain('42')
  // A value badge WITHOUT `unread` persists through selection (the rule is
  // about unread notifications, not every badge).
  await app.press('id:nbu-profile')
  await app.waitFor('text:unread: profile')
  expect(app.count('role:tab[Profile, Unread activity]')).toBe(1)
})

test('baseline variant: vertical items only (a start-position item keeps the vertical label lifecycle)', async () => {
  const app = await open('./tests/fixtures/navigation-bar.tsx', { clock: {} })
  expect(app.texts()).toContain('baseline: home')
  await app.press('id:nbb-saved')
  await app.waitFor('text:baseline: saved')
  // The baseline set has no horizontal item rows (the hub's baseline
  // configurations are vertical; androidx's baseline Row has no item-position
  // parameter), so `iconPosition: "start"` is ignored: the unselected item
  // follows the vertical alwaysShowLabel rule and hides its label. The
  // expressive horizontal branch would force the label on.
  expect(app.texts()).not.toContain('Journeys')
  await app.press('id:nbb-journeys')
  await app.waitFor('text:baseline: journeys')
  expect(app.texts()).toContain('Journeys')
})

test('selected icon rule: a built-in fallback gains the house weight; an activeIcon or an asset keeps its own', () => {
  // The RULE that picks the paint (guidelines.md §Icons "Use a filled icon for
  // the active destination … If an icon doesn't have a filled version, apply
  // semibold weight"): the component calls this same helper for every variant.
  // Unselected destinations keep the build stroke.
  const unselected = navigationBarIconState({ icon: 'home' })
  expect(unselected.icon).toBe('home')
  expect(unselected.strokeWidth).toBeUndefined()
  expect(navigationBarIconState({ icon: 'home', selected: false }).strokeWidth).toBeUndefined()
  // Selected with NO activeIcon and a built-in name: the weight rises one
  // house step (the page publishes no number; house decision = 2.5, the same
  // step the button family's toggle uses).
  const fallback = navigationBarIconState({ icon: 'home', selected: true })
  expect(fallback.icon).toBe('home')
  expect(fallback.strokeWidth).toBe(SELECTED_ICON_STROKE_WIDTH)
  expect(SELECTED_ICON_STROKE_WIDTH).toBe(2.5)
  // The caller's filled asset is the channel that replaces the weight bump.
  const supplied = navigationBarIconState({
    icon: 'home',
    activeIcon: 'star',
    selected: true,
  })
  expect(supplied.icon).toBe('star')
  expect(supplied.strokeWidth).toBeUndefined()
  // SVG/Iconify content cannot be reweighted, so it keeps its own stroke.
  const asset = navigationBarIconState({
    icon: { body: '<path d="M0 0" />' },
    selected: true,
  })
  expect(asset.strokeWidth).toBeUndefined()
  // An asset supplied as the activeIcon is equally untouched.
  const assetActive = navigationBarIconState({
    icon: 'home',
    activeIcon: { body: '<path d="M0 0" />' },
    selected: true,
  })
  expect(assetActive.strokeWidth).toBeUndefined()
})

test('short bar: the centered arrangement matches the androidx group widths', () => {
  // calculateCenteredContentHorizontalPadding: the group occupies
  // 10·(count+3)% of the bar (60/70/80/90% at 3/4/5/6), the ends split
  // the rest; beyond 6 it fills the bar
  expect(navigationBarCenteredArrangement(3)).toEqual({ group: 60, side: 20 })
  expect(navigationBarCenteredArrangement(4)).toEqual({ group: 70, side: 15 })
  expect(navigationBarCenteredArrangement(5)).toEqual({ group: 80, side: 10 })
  expect(navigationBarCenteredArrangement(6)).toEqual({ group: 90, side: 5 })
  expect(navigationBarCenteredArrangement(7)).toEqual({ group: 100, side: 0 })
})

test('short bar: horizontal items always display their labels (the ShortNavigationBarItem contract)', async () => {
  const app = await open('./tests/fixtures/navigation-bar.tsx', { clock: {} })
  // start items always display labels (the ShortNavigationBarItem contract,
  // ShortNavigationBar.kt:222-223) — the fixture sets `alwaysShowLabel: false`
  // on the unselected "Trips" item, which must still show its label
  expect(app.texts()).toContain('Trips')
  await app.press('id:nbh-profile')
  expect(app.texts()).toContain('Trips')
  expect(app.texts()).toContain('horizontal: profile')
})
