/**
 * SearchBar — the live input rows report FIRST (controlled typing, the default
 * clear affordance appearing/declining/clearing, submit + the focus report, the
 * explicit-trailing replacement of the auto-clear, the avatar, divided and
 * legacy-hint rows), the platform branches, the container-height override's
 * measured frame, the assertion of WHICH placeholder row the pointer picks, and
 * the token definitions' shape (container / state layers / focus morph / slots /
 * motion / typescale).
 *
 * EVIDENCE BOUNDARY: the bar hosts a REAL text input, so text-bearing behavior
 * is driven directly (type/submit/press) and pinned via captions and app.value.
 * The md.comp.search-bar color rows are DECLARED in
 * `src/components/search-bar/tokens.ts`, so their resolution — light, dark or
 * themed — is the token core's contract
 * (`tests/foundation/component-tokens.spec.tsx`, `material-theme.spec.tsx`) and
 * the row addresses are guarded by `tests/foundation/token-naming.spec.tsx`;
 * the container geometry, the margin morph 24↔12 and the rendered state layers
 * stay with `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

/** The baseline layers the pure token reads resolve in (light appearance). */

/** The baseline supporting-text role the un-overridden placeholder resolves to. */

test('controlled value FIRST: typing reports, the clear affordance appears, clears to "" and disappears', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  expect(app.texts()).toContain('query:')
  // Empty query: no clear affordance (the trailing icon default is the
  // legacy auto-clear, visible only while the query is non-empty).
  expect(app.shows('id:bar-clear')).toBe(false)
  // Typing flows through the controlled value (onChange per edit).
  await app.type('id:bar-input', 'ping')
  await app.waitFor('text:query:ping')
  expect(app.value('id:bar-input')).toBe('ping')
  expect(app.shows('id:bar-clear')).toBe(true)
  // The clear affordance reports onChange("") and unmounts.
  await app.press('id:bar-clear')
  await app.waitFor('text:query:')
  expect(app.value('id:bar-input')).toBe('')
  expect(app.shows('id:bar-clear')).toBe(false)
  expect(app.texts()).toContain('clears:1')
})

test('a11y: the hinted text names the search field; clear is a named enabled button', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  // The search role and the hinted-text name ride the Input itself (not the
  // bar container): search/accessibility.md "The hinted search text should be
  // used as the accessibility label … iOS: Search field".
  expect(app.shows('role:search[Search messages]')).toBe(true)
  expect(app.shows('role:search[Voice search]')).toBe(true)
  expect(app.shows('role:search[Divided baseline]')).toBe(true)
  await app.type('id:bar-input', 'p')
  await app.waitFor('text:query:p')
  expect(app.shows('role:button[Clear search]')).toBe(true)
  expect(app.enabled('id:bar-clear')).toBe(true)
  await app.press('id:bar-clear')
  await app.waitFor('text:query:')
  expect(app.value('id:bar-input')).toBe('')
})

test('the return key submits and releases focus; CLEAR keeps input focus (the ruling: blurred → clear → refocused)', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  // Typing takes the input focus (the fixture captions the report).
  await app.type('id:bar-input', 'hello')
  await app.waitFor('text:focused:yes')
  // The default submitBehavior (blur-and-submit) matches the guideline:
  // "When search results are queried, the input text should remain
  // visible, but not in focus."
  await app.submit('id:bar-input')
  await app.waitFor('text:submitted:hello')
  await app.waitFor('text:focused:no')
  expect(app.value('id:bar-input')).toBe('hello')
  // Clear keeps input focus: from the BLURRED state the affordance empties
  // the query AND re-takes the focus, so the user continues typing. The
  // blurred start makes the assertion discriminate (a focused clear could not
  // distinguish keep from no-op).
  await app.press('id:bar-clear')
  await app.waitFor('text:query:')
  await app.waitFor('text:focused:yes')
  expect(app.value('id:bar-input')).toBe('')
})

test('an explicit trailing icon replaces the auto-clear and reports presses', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  expect(app.shows('id:bar-trailing-clear')).toBe(false)
  await app.type('id:bar-trailing-input', 'q')
  await app.waitFor('text:trailing-query:q')
  // The named icon fully replaces the clear affordance (no clear button
  // even with a non-empty query — the caller composes their own set).
  expect(app.shows('id:bar-trailing-clear')).toBe(false)
  await app.press('id:bar-trailing-action')
  await app.waitFor('text:actions:1')
  await app.press('id:bar-trailing-action')
  await app.waitFor('text:actions:2')
})

test('disabled: the field takes no text, the actions refuse, and the state reads disabled', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  // Positive control FIRST (the false-pass guard): the enabled bars type.
  await app.type('id:bar-input', 'ok')
  await app.waitFor('text:query:ok')
  // androidx "enabled: When false, this component will not respond to user
  // input … and disabled to accessibility services": the harness reads the
  // disabled channel through `enabled` (nsh marks the control and refuses
  // presses), so this is a real observation, not a caption.
  expect(app.enabled('id:bar-disabled-input')).toBe(false)
  expect(app.enabled('id:bar-input')).toBe(true)
  // Typing is refused outright — the harness reports the field as not
  // editable ("will not respond to user input"), and the controlled value
  // stays where it was.
  await expect(() => app.type('id:bar-disabled-input', 'nope')).rejects.toThrow('not editable')
  expect(app.value('id:bar-disabled-input')).toBe('locked')
  expect(app.texts()).toContain('disabled-query:locked')
  // A disabled trailing action refuses its press (the named icon keeps the
  // caller's label while doing so).
  expect(app.shows('role:button[Notifications]')).toBe(true)
  await expect(() => app.press('id:bar-disabled-action')).rejects.toThrow()
  expect(app.texts()).toContain('disabled-actions:0')
  // The auto-clear is disabled too: a non-empty query keeps it mounted, but
  // the press cannot fire onChange.
  expect(app.shows('id:bar-disabled-clear-clear')).toBe(true)
  expect(app.enabled('id:bar-disabled-clear-clear')).toBe(false)
  await expect(() => app.press('id:bar-disabled-clear-clear')).rejects.toThrow()
  expect(app.texts()).toContain('disabled-clears:0')
})

test('two trailing icon buttons: each keeps its own name and press, and the clear joins them', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  // search/accessibility.md: trailing icon buttons are labeled individually —
  // each descriptor is its own named button (no generic "Search action").
  expect(app.count('role:button[Voice search]')).toBe(1)
  expect(app.count('role:button[More search options]')).toBe(1)
  // Each fires its own handler; the first press did not touch the second.
  await app.press('id:bar-two-action-0')
  await app.waitFor('text:two-voice:1')
  expect(app.texts()).toContain('two-overflow:0')
  await app.press('id:bar-two-action-1')
  await app.waitFor('text:two-overflow:1')
  expect(app.texts()).toContain('two-voice:1')
  // The two-button configuration also carries a clear affordance: while no
  // `trailingIcon` is set, the auto-clear shows on a non-empty query BESIDE
  // the caller's actions (it counts toward the hub's two-icon maximum).
  expect(app.shows('id:bar-two-clear')).toBe(false)
  await app.type('id:bar-two-input', 'q')
  await app.waitFor('text:two-query:q')
  expect(app.shows('id:bar-two-clear')).toBe(true)
  expect(app.enabled('id:bar-two-clear')).toBe(true)
  await app.press('id:bar-two-clear')
  await app.waitFor('text:two-query:')
  // Clearing left both caller actions in place.
  expect(app.count('role:button[Voice search]')).toBe(1)
  expect(app.count('role:button[More search options]')).toBe(1)
})

test('the trailing icon label: the caller\'s name wins, the legacy generic name stays the default', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  // TrailingRow passes no label → the legacy generic name (one such button).
  expect(app.count('role:button[Search action]')).toBe(1)
  // DisabledRow's named slot passes `trailingIconLabel="Notifications"` —
  // search/accessibility.md wants the caller's own icon-button label.
  expect(app.count('role:button[Notifications]')).toBe(1)
})

test('inputRef: the host focuses the bar\'s own input through the ref', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  expect(app.texts()).toContain('ref-focused:no')
  // The controller button lives outside the bar and focuses the field through
  // the `inputRef` node; the bar's onFocusChange reports it.
  await app.press('id:tab-focus-input')
  await app.waitFor('text:ref-focused:yes')
  // A focused field types (proves the ref reached the real input).
  await app.type('id:bar-ref-input', 'abc')
  expect(app.value('id:bar-ref-input')).toBe('abc')
})

test('avatar and divided rows stay live; the avatar slot mounts its 48dp target', async () => {
  const app = await open('./tests/fixtures/search-bar.tsx', { clock: {} })
  // The avatar wrapper (the 48dp target the component stages the 30dp
  // round element in) is present.
  expect(app.count('id:bar-avatar-avatar')).toBeGreaterThan(0)
  await app.type('id:bar-avatar-input', 'ab')
  await app.waitFor('text:avatar-query:ab')
  // The divided baseline style keeps the live input (variant changes no
  // behavior contract).
  await app.type('id:bar-divided-input', 'xy')
  await app.waitFor('text:divided-query:xy')
})

test('platform branches: android and web type, clear and press without error (the bar renders no ripple of its own — the actions do)', async () => {
  const android = await open('./tests/fixtures/search-bar.tsx', { clock: {}, platform: 'android' })
  await android.type('id:bar-input', 'go')
  await android.waitFor('text:query:go')
  await android.press('id:bar-clear')
  await android.waitFor('text:query:')

  const web = await open('./tests/fixtures/search-bar.tsx', { clock: {}, platform: 'web' })
  await web.type('id:bar-input', 'go')
  await web.waitFor('text:query:go')
  // The hover state-layer path (bar + action) must not throw.
  await web.hover('id:bar')
  await web.press('id:bar-clear')
  await web.waitFor('text:query:')
})

/**
 * The sys spring row the bar's `contained.motion.spring` token references
 * (`md.sys.motion.spring.fast.spatial`).
 */

/* ─── the hint's hover row (searchBarPlaceholderColor) ─── */

/* The hint IS the platform input's placeholder (a native slot no headless read
 * can see), so the renderer's part — WHICH row the current pointer state picks
 * — is pinned as a pure read: the same function the renderer calls, over a
 * scope that overrides both rows to different colors. */
