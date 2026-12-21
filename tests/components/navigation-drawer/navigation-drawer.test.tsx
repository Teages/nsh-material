/**
 * NavigationDrawer — the accessible names, the dock gate, the caller's anatomy
 * slots and the roving keyboard.
 *
 * The baseline `md.comp.navigation-drawer.*` rows (colors, the per-state
 * content/state-layer rows, the label + headline typescales and their derived
 * aggregates, plus every geometry row) are DECLARED in `./tokens.ts`, so
 * nothing here replays `comp.navigationDrawer.* → md.sys.* → #hex`: resolution
 * and overrides are the token core's
 * (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`,
 * `material-theme.test.tsx`) and the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.test.tsx`.
 *
 * What is left is what a declaration cannot answer: the named navigation
 * region and the clarified destination labels (a11y), the dismissible dock's
 * open-gating versus the standard dock ignoring it, the caller's anatomy slots
 * (headline, section label, divider, element icon, badge, the activeIcon pair)
 * and the roving group's keyboard channel (ONE Tab stop, arrows, disabled
 * skipped, and the web host's refocus after a stop change) with `badgeLabel`
 * naming the row. The modal's prop combinations —
 * press routing with the sheet staying open and the scrim/Escape/drag
 * dismissal paths — are `./navigation-drawer-playground.test.tsx`'s. Painted
 * pixels are `tools/screenshots/`'s to show, not asserted.
 */

import { expect, open, test } from 'nsh/test'

test('a11y tree: the drawer is a named navigation region, items are tabs, the scrim is the named dismiss control', async () => {
  const app = await open('../../fixtures/navigation-drawer.tsx', { clock: {}, width: 900, height: 900 })
  // androidx `paneTitle = navigationMenu`: the container carries the drawer's
  // name (nsh has no paneTitle; a labeled CONTAINER role is the channel that
  // names it without hiding the destinations).
  expect(app.count('role:navigation[Navigation menu]')).toBeGreaterThan(0)
  // Hub labeling: a destination is a tab named by its text, or by its
  // clarified `accessibilityLabel` when the visible text is ambiguous.
  expect(app.count('role:tab[Inbox]')).toBeGreaterThan(0)
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  // The clarified label names the MODAL destination (the docks keep the
  // visible text, so this count isolates the override).
  expect(app.count('role:tab[Starred items]')).toBe(1)
  // Hub §Closing: the scrim dismisses. For assistive tech it is the one
  // named dismissal control (androidx uses a `dismiss` semantics action
  // instead — see the component's comment).
  expect(app.count('role:button[Dismiss navigation drawer]')).toBe(1)
  await app.press('role:button[Dismiss navigation drawer]')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
  expect(app.texts()).toContain('open|dismiss')
})

test('variants: the dismissible dock gates on open; the standard dock ignores it', async () => {
  const app = await open('../../fixtures/navigation-drawer.tsx', { clock: {} })
  // Dismissible: open-gated (the hub's dismissible STANDARD drawer —
  // opened/closed by a menu icon; the prior-build delta records the
  // rename). Open by default, toggle hides it, toggle brings it back.
  expect(app.shows('id:dx-dock-item-inbox')).toBe(true)
  await app.press('id:dx-dock-toggle')
  expect(app.shows('id:dx-dock-item-inbox')).toBe(false)
  await app.press('id:dx-dock-toggle')
  expect(app.shows('id:dx-dock-item-inbox')).toBe(true)
  // Standard: permanently visible even with open={false} (the legacy
  // always-open dock, renamed per the spec).
  expect(app.shows('id:dx-std-item-inbox')).toBe(true)
  // Docks report presses too.
  await app.press('id:dx-std-item-starred')
})

test('anatomy: headline row, section label, divider, element icon, badge and icon-less items all render', async () => {
  const app = await open('../../fixtures/navigation-drawer.tsx', { clock: {} })
  // Headline: the hub headline rows (the typescale is the declared row).
  expect(app.shows('id:dx-rich >> text:Mail')).toBe(true)
  // Section label + every entry type.
  expect(app.texts()).toContain('Labels')
  expect(app.shows('id:dx-rich-item-work')).toBe(true)
  expect(app.shows('id:rich-el-icon')).toBe(true)
  expect(app.shows('id:dx-rich-item-account')).toBe(true)
  // Badge slot (the Badge component's own count).
  expect(app.texts()).toContain('3')
  // The activeIcon pair applies on the selected item (work): both labels
  // and the icons resolve from that item's own state.
  expect(app.shows('id:dx-rich-item-work >> text:Work')).toBe(true)
})

test('roving + channels: ONE Tab stop, Up/Down between destinations (disabled skipped, no wrap), badgeLabel names the row', async () => {
  const app = await open('../../fixtures/navigation-drawer.tsx', { clock: {}, platform: 'macos' })
  // The disabled destination exposes the state and rejects presses.
  expect(app.enabled('id:dx-roving-item-gamma')).toBe(false)
  await expect(() => app.press('id:dx-roving-item-gamma')).rejects.toThrow()
  // The badge element is visual; the row's ONE name carries the caller's
  // badgeLabel after the destination (labels are not duplicated).
  expect(app.count('role:tab[Delta, 2 unread]')).toBe(1)
  expect(app.count('role:tab[Delta]')).toBe(0)
  expect(app.texts()).toContain('2')

  // ONE Tab stop: the Tab from the before sink lands on the first ENABLED
  // destination; Down/Enter selects the next; the disabled gamma is skipped.
  await app.press('id:dx-roving-focus-before')
  await app.waitFor('text:roving: alpha · focus before')
  await app.keyboard.press('tab')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:roving: beta · focus before')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:roving: delta · focus before')
  // No wrap: the drawer table publishes no wrap clause and the pinned list
  // is a plain selectable list — Down at the last enabled stays put.
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:roving: delta · focus before')
  // The group is exactly ONE Tab stop: the next Tab leaves for the after
  // sink (none of beta/gamma/delta are separate stops).
  await app.keyboard.press('tab')
  await app.waitFor('text:roving: delta · focus after')
})

test('web handoff: an arrow moves the DOM focus with the ring, so Enter activates the destination it reached', async () => {
  // The web host drops the keyboard focus onto the body when the row the stop
  // moved to has not taken `focusable` yet (`foundation/roving-focus.ts`,
  // `TODO(nsh-web)`), and Enter then reaches nothing. Only the web host shows
  // it: `nsh test tests/components/navigation-drawer/navigation-drawer.test.tsx
  // --target web` leaves the sink at `alpha · focus before` without the
  // group's `rovingWebHandoff`, and reaches `beta` with it; headless, where
  // this suite runs, there is no host focus to drop either way.
  const app = await open('../../fixtures/navigation-drawer.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:dx-roving-focus-before')
  await app.keyboard.press('tab')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:roving: beta · focus before')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:roving: delta · focus before')
})
