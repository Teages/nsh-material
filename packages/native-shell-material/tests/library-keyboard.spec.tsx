/**
 * Cross-family integration: the tabs keyboard walk — both tablists, arrows /
 * home / end, focus-scoped, through the shared library fixture (moved from the
 * former monolithic library.spec.tsx).
 *
 * The Escape-closes-only-the-topmost rule lives in library-escape.spec.tsx;
 * the slider's keyboard walk lives with the slider suite.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

// --- Keyboard: focus-scoped arrows -----------------------------------------
//
// Tabs binds left/right/home/end only while a TAB holds the keyboard focus,
// and the headless test API has no way to SET focus (no
// app.focus(selector) in nsh/test's App interface; typing/pasting focuses
// inputs only). What IS drivable: on a desktop platform, Tab/Shift+Tab cycle
// focus between pressables (testing doc §app.keyboard.press). These tests
// open with platform "macos" and use the fixture's tab order: fx-slider is
// the FIRST Tab stop (tree order), and the tabs are the LAST stops (the
// tablist is a pure container; every enabled tab is a stop, so each Tabs row
// contributes its three tabs).
test('tabs keyboard: arrows move the selection while a tab has focus', async () => {
  const app = await open('./tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('Tab: albums')
  // Tab first (no-focus Shift+Tab is a no-op), landing on the fixture's
  // first stop (fx-slider — probe-verified). Shift+Tab then walks the
  // cycle BACKWARD through the tabs (the last pressable subtree): one press
  // reaches the last pressable after the tabs (one inert stop), the second
  // the secondary row's last tab (Photos), four its first (Overview), and
  // seven the primary row's first (Albums). The tablist itself is not a
  // stop; the counts are tied to this fixture's tab order.
  await app.keyboard.press('tab')
  for (let i = 0; i < 7; i++) await app.keyboard.press('shift+tab')
  await app.keyboard.press('right')
  expect(app.texts()).toContain('Tab: tracks')
  await app.keyboard.press('right')
  await app.keyboard.press('right')
  // `right` at the last tab clamps — no wraparound.
  expect(app.texts()).toContain('Tab: artists')
  await app.keyboard.press('home')
  expect(app.texts()).toContain('Tab: albums')
  await app.keyboard.press('left')
  // `left` at the first tab clamps.
  expect(app.texts()).toContain('Tab: albums')
  await app.keyboard.press('end')
  expect(app.texts()).toContain('Tab: artists')
})

test('secondary tabs keyboard: arrows move the selection too', async () => {
  const app = await open('./tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('Section: overview')
  await app.keyboard.press('tab')
  for (let i = 0; i < 4; i++) await app.keyboard.press('shift+tab')
  await app.keyboard.press('end')
  expect(app.texts()).toContain('Section: photos')
  await app.keyboard.press('home')
  expect(app.texts()).toContain('Section: overview')
})
