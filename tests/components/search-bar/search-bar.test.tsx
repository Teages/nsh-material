/**
 * SearchBar — what a playground cannot hold: the caller's `trailingIconLabel`,
 * the avatar slot, the `inputRef` node a controller outside the bar focuses, and
 * the clear's `focusOnClear` (a focus test: the field the next key lands in).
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
 * stay with `tools/screenshots/`.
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

test('focusOnClear: by default the clear hands the focus back to the field; `false` clears without raising it', async () => {
  const app = await open('../../fixtures/search-bar.tsx', { clock: {} })
  // `focusOnClear={false}`: typed in, then blurred by the return key (the control: the report
  // says the field lost the focus)…
  await app.type('id:bar-clear-quiet-input', 'cd')
  await app.submit('id:bar-clear-quiet-input')
  await app.waitFor('text:quiet-focused:no')
  // …the clear empties the query, and no focus is reported: the next character lands nowhere.
  await app.press('id:bar-clear-quiet-clear')
  await app.waitFor('id:bar-clear-quiet-clear', { state: 'gone' })
  expect(app.value('id:bar-clear-quiet-input')).toBe('')
  expect(app.texts()).toContain('quiet-focused:no')
  await app.keyboard.press('f')
  await app.clock!.runFor(100)
  expect(app.value('id:bar-clear-quiet-input')).toBe('')
  expect(app.texts()).toContain('quiet-focused:no')
  // The default: the same blur first…
  await app.type('id:bar-clear-again-input', 'ab')
  await app.submit('id:bar-clear-again-input')
  await app.waitFor('text:again-focused:no')
  // …and the clear empties the query AND hands the focus back: it is reported, and the next
  // character lands in the field.
  await app.press('id:bar-clear-again-clear')
  await app.waitFor('id:bar-clear-again-clear', { state: 'gone' })
  expect(app.value('id:bar-clear-again-input')).toBe('')
  await app.waitFor('text:again-focused:yes')
  await app.keyboard.press('e')
  await app.waitUntil(() => app.value('id:bar-clear-again-input') === 'e')
})

test('click to focus: a press on the pill\'s padding focuses the input; a disabled bar takes no press', async () => {
  const app = await open('../../fixtures/search-bar.tsx', { clock: {} })
  expect(app.texts()).toContain('ref-focused:no')
  // 4pt inside the pill's top-left corner: the padding around the input, not the input itself.
  await app.press('id:bar-ref', {
    position: { x: 4, y: 4 },
  })
  await app.waitFor('text:ref-focused:yes')
  // The focus is real: the next key lands in the query field.
  await app.keyboard.press('a')
  await app.waitUntil(() => app.value('id:bar-ref-input') === 'a')
  // A disabled bar's pill is no press target: it stays unfocused and reports nothing.
  expect(app.texts()).toContain('disabled-focused:no')
  await expect(() => app.press('id:bar-disabled', {
    position: { x: 4, y: 4 },
  })).rejects.toMatchObject({ code: 'ERR_NSH_TEST_DISABLED' })
  expect(app.texts()).toContain('disabled-focused:no')
})
