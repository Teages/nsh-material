/**
 * SearchView — what a playground cannot hold: the hub's focused-search flow (an
 * entry `SearchBar` whose focus opens the view and whose field hands the focus
 * over), the caller's `trailing` element (a JSX slot that owns its look and
 * presses), and the native modal layer's focus scope (a background Tab stop the
 * open surface keeps out of reach). The view's prop combinations — the
 * closed→open mount, the controlled query, the open focus pass, the close paths
 * and their reopen, the result rows against the caller's slot, the layouts, the
 * accessible names and the platform branches — are driven through
 * `playgrounds/search/` (`./search-view-playground.test.tsx`).
 *
 * The md.comp.search-view color rows are DECLARED in
 * `src/components/search-view/tokens.ts`, so their resolution — light, dark or
 * themed — is the token core's contract
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`) and
 * the row addresses are guarded by `tests/foundation/token-naming.test.tsx`;
 * the container geometry, the stage margins and the shapes stay with
 * `tools/screenshots/`.
 */

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/search-view.tsx'

test('the hub\'s focused-search flow: the entry bar opens the view and its field takes the focus; back closes it', async () => {
  const app = await open(FIXTURE, { clock: {} })
  expect(app.shows('id:pair')).toBe(false)
  // Selecting the entry point (typing focuses its input) opens focused
  // search: "When a search entry point is selected, it opens focused
  // search." The view's embedded field now takes that focus through
  // SearchBarProps.inputRef — the entry bar RELEASES it.
  await app.type('id:pair-bar-input', 'x')
  await app.waitFor('id:pair')
  await app.waitFor('text:pair open:yes')
  await app.waitFor('text:pair field:yes')
  await app.waitFor('text:pair bar focused:no')
  // The back affordance "releases focus, dismisses any suggestions or
  // results, and returns the search bar to its original state" — the view
  // closes.
  await app.press('id:pair-back')
  await app.waitFor('id:pair', { state: 'gone' })
  await app.waitFor('text:pair open:no')
})

test('an explicit trailing element replaces the default clear affordance and owns its press', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:tx-open')
  await app.waitFor('id:tx')
  // The element fully replaces the auto-clear (no clear affordance).
  expect(app.shows('id:tx-clear')).toBe(false)
  await app.press('id:tx-mic')
  await app.waitFor('text:tx actions:1')
  await app.press('id:tx-mic')
  await app.waitFor('text:tx actions:2')
})

test('modal: the background is not a Tab stop while the surface is open (macOS)', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:tx-open')
  await app.waitFor('id:tx')
  expect(app.texts()).toContain('bg-focus:no')
  // The native dialog's focus scope: Tab cycles the modal's own stops and
  // never reaches the background probe (the fixture's focus caption).
  for (let i = 0; i < 8; i++)
    await app.keyboard.press('tab')
  expect(app.texts()).toContain('bg-focus:no')
})

test('focus return: Escape and the docked scrim return focus to the trigger, so Enter reopens', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  // Full-screen surface: Escape.
  await app.press('id:tx-open')
  await app.waitFor('id:tx')
  await app.keyboard.press('escape')
  await app.clock!.runFor(1000)
  await app.waitFor('id:tx', { state: 'gone' })
  await app.clock!.runFor(40)
  await app.keyboard.press('enter')
  await app.waitFor('id:tx')
  await app.keyboard.press('escape')
  await app.clock!.runFor(1000)
  await app.waitFor('id:tx', { state: 'gone' })
  // Docked surface: scrim press.
  await app.press('id:dk-open')
  await app.waitFor('id:dk')
  await app.press('id:dk-scrim')
  await app.clock!.runFor(1000)
  await app.waitFor('id:dk', { state: 'gone' })
  await app.clock!.runFor(40)
  await app.keyboard.press('enter')
  await app.waitFor('id:dk')
})

test('click to focus: the divided header row focuses its input, while the back affordance keeps its own press', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:dv-open')
  await app.waitFor('id:dv-surface')
  // The open view focuses its field itself; Tab moves the focus onto the back affordance, so the
  // row press below has a focus to give back.
  await app.waitFor('text:dv field:yes')
  await app.keyboard.press('tab')
  await app.waitFor('text:dv field:no')
  // 4pt inside the row's top-left corner: its padding, before the back affordance and the input.
  await app.press('id:dv-bar', {
    position: { x: 4, y: 4 },
  })
  await app.waitFor('text:dv field:yes')
  // The focus is real: the next key lands in the query field.
  await app.keyboard.press('x')
  await app.waitUntil(() => app.value('id:dv-input') === 'x')
  // The back affordance is a pressable inside the row: it takes its own press and closes the view.
  await app.press('id:dv-back')
  await app.waitFor('id:dv-surface', { state: 'gone' })
})
