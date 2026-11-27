/**
 * SearchBar — what a playground cannot hold: the caller's `trailingIconLabel`,
 * the avatar slot and the `inputRef` node a controller outside the bar focuses.
 * The bar's prop combinations — the controlled query, the clear, submit and the
 * focus each leaves, the trailing slot and its actions, the disabled gate, the
 * variants and the platform branches — are driven through `playgrounds/search/`
 * (`./search-bar-playground.test.tsx`).
 *
 * EVIDENCE BOUNDARY: the bar hosts a REAL text input, so text-bearing behavior
 * is driven directly (type/press) and pinned via `app.value`. The
 * md.comp.search-bar color rows are DECLARED in
 * `src/components/search-bar/tokens.ts`, so their resolution — light, dark or
 * themed — is the token core's contract
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`) and
 * the row addresses are guarded by `tests/foundation/token-naming.test.tsx`;
 * the container geometry, the margin morph 24↔12 and the rendered state layers
 * stay with `screenshots/`.
 */

import { expect, open, test } from 'nsh/test'

test('the caller\'s trailingIconLabel names the action', async () => {
  const app = await open('../../fixtures/search-bar.tsx', { clock: {} })
  // search/accessibility.md wants the caller's own icon-button label; without
  // one the slot would fall back to the generic "Search action".
  expect(app.shows('role:button[Notifications]')).toBe(true)
  expect(app.shows('role:button[Search action]')).toBe(false)
})

test('the avatar slot mounts its target and the row stays live', async () => {
  const app = await open('../../fixtures/search-bar.tsx', { clock: {} })
  // The avatar wrapper (the 48dp target the component stages the 30dp round
  // element in) is present.
  expect(app.count('id:bar-avatar-avatar')).toBeGreaterThan(0)
  await app.type('id:bar-avatar-input', 'ab')
  expect(app.value('id:bar-avatar-input')).toBe('ab')
})

test('inputRef: the host focuses the bar\'s own input through the ref', async () => {
  const app = await open('../../fixtures/search-bar.tsx', { clock: {} })
  expect(app.texts()).toContain('ref-focused:no')
  // The controller button lives outside the bar and focuses the field through
  // the `inputRef` node; the bar's onFocusChange reports it.
  await app.press('id:tab-focus-input')
  await app.waitFor('text:ref-focused:yes')
  // A focused field types (proves the ref reached the real input).
  await app.type('id:bar-ref-input', 'abc')
  expect(app.value('id:bar-ref-input')).toBe('abc')
})
