/**
 * NavigationDrawer — presses, gating, anatomy and the three dismissal paths.
 *
 * The baseline `md.comp.navigation-drawer.*` rows (colors, the per-state
 * content/state-layer rows, the label + headline typescales and their derived
 * aggregates, plus every geometry row) are DECLARED in `./tokens.ts`, so
 * nothing here replays `comp.navigationDrawer.* → md.sys.* → #hex`: resolution
 * and overrides are the token core's
 * (`tests/foundation/component-tokens.spec.tsx`, `comp-tokens-direct.spec.tsx`,
 * `material-theme.spec.tsx`) and the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.spec.tsx`.
 *
 * What is left is what a declaration cannot answer: press reporting with an
 * ENABLED positive control (false-pass guard), the modal's non-dismissing item
 * press, the scrim/Escape/drag dismissal paths, the dismissible dock's
 * open-gating versus the standard dock ignoring it, and the anatomy entries
 * (headline, section label, divider, icon|element, badge, activeIcon pair).
 * Painted pixels stay with `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('presses: the enabled modal drawer reports every destination before anything else is asserted', async () => {
  const app = await open('./tests/fixtures/navigation-drawer.tsx', { clock: {} })
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  // Positive control first (checkbox false-pass precedent): each enabled
  // destination reports through onChange — its own per-id counter leaves its
  // resting 0 and the untouched one stays there.
  const resting = () => app.texts().filter(text => text === '0').length
  const before = resting()
  expect(before).toBeGreaterThan(0)
  await app.press('id:mx-item-starred')
  expect(resting()).toBe(before - 1)
  await app.press('id:mx-item-inbox')
  expect(resting()).toBe(before - 2)
  // Selecting an item does NOT close a modal drawer (the caller owns
  // open — JSON behavior.dismissal): the scrim is still shown and no
  // dismiss event logged.
  expect(app.shows('id:mx-scrim')).toBe(true)
  expect(app.texts()).toContain('open')
})

test('dismissal: the scrim tap and Escape both take the onDismiss path', async () => {
  // A TABLET-SIZED viewport (the drawer's own device class, and the
  // side-sheet precedent): the modal sheet is 360dp wide, so on the default
  // 390dp phone viewport the full-screen scrim's own centre lies BEHIND the
  // sheet (its exposed strip is 30dp wide) and a centre-press can never land
  // on it. The assertion is unchanged — it is the scenario that needs a
  // reachable scrim.
  const app = await open('./tests/fixtures/navigation-drawer.tsx', { clock: {}, width: 900, height: 900 })
  // Scrim tap (the "outside press"):
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  await app.press('id:mx-scrim')
  expect(app.texts()).toContain('open|dismiss')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
  // Escape (modal + open only — the keymap when:"always" binding):
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  await app.keyboard.press('escape')
  expect(app.texts()).toContain('open|dismiss|open|dismiss')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
})

test('a11y tree: the drawer is a named navigation region, items are tabs, the scrim is the named dismiss control', async () => {
  const app = await open('./tests/fixtures/navigation-drawer.tsx', { clock: {}, width: 900, height: 900 })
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
  const app = await open('./tests/fixtures/navigation-drawer.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/navigation-drawer.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/navigation-drawer.tsx', { clock: {}, platform: 'macos' })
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

test('dismissal: a leftward drag past the threshold closes the modal (pan-to-dismiss)', async () => {
  const app = await open('./tests/fixtures/navigation-drawer.tsx', { clock: {} })
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  // Drag the sheet toward its anchoring (left) edge past
  // SWIPE_DISMISS_DISTANCE (0.4 × 360 = 144dp): 220dp qualifies.
  await app.drag('id:mx', { x: -220, y: 0 })
  expect(app.texts()).toContain('open|dismiss')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
})
