/**
 * NavigationBar — the caller badge channel's naming, and the pure rules.
 *
 * The flexible/horizontal item colors, the label-medium typescale, the
 * container and indicator geometry, the androidx disabled content row and the
 * horizontal item set are DECLARED in `./tokens.ts`, so nothing here replays
 * `comp.navBar.* → md.sys.* → #hex`: resolution is the token suite's contract
 * (`tests/foundation/component-tokens.test.tsx`, `token-node.test.tsx`,
 * `material-theme.test.tsx`), a column override is the same core's
 * (`comp-tokens-direct.test.tsx`), and the row ADDRESSES are guarded once,
 * globally, by `tests/foundation/token-naming.test.tsx`.
 *
 * What is left is what a declaration cannot answer: the caller `badge` element
 * and the name `badgeLabel`/`badgeAnnouncement` composes for it (dot, empty and
 * clarified-label forms), the selected-icon rule and the centered arrangement
 * math. The prop combinations — press routing per item set and variant, the
 * disabled gate, the drawn `badgeValue` and its unread rule, and the item
 * label rules at both variants — are `./navigation-bar-playground.test.tsx`'s.
 */

import { expect, open, test } from 'nsh/test'
import {
  navigationBarCenteredArrangement,
  navigationBarIconState,
  SELECTED_ICON_STROKE_WIDTH,
} from '../../../src/components/navigation-bar'

test('badge a11y: the badge is read after the destination, dot and empty badges included', async () => {
  const app = await open('../../fixtures/navigation-bar.tsx', { clock: {} })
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
