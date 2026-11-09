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
import { navigationBarCenteredArrangement } from '../../../src/components/navigation-bar'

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
