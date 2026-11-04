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
// Tabs binds left/right/home/end only while the tablist holds the keyboard
// focus, and the headless test API has no way to SET focus (no
// app.focus(selector) in nsh/test's App interface; typing/pasting focuses
// inputs only). What IS drivable: on a desktop platform, Tab/Shift+Tab cycle
// focus between pressables (testing doc §app.keyboard.press). These tests
// open with platform "macos" and use the fixture's tab order: fx-slider is
// the FIRST Tab stop (tree order), and the two tablists are the LAST stops
// (the tabs themselves are focusable={false}, so each Tabs row contributes
// exactly one stop).
test('tabs keyboard: arrows move the selection while the tablist has focus', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('Tab: albums')
  // Tab first (no-focus Shift+Tab is a no-op), landing on the fixture's
  // first stop (fx-slider — probe-verified). Shift+Tab then walks the
  // cycle BACKWARD; measured stops before the tablists (one inert stop,
  // then the two tablists in reverse tree order): two presses reach the
  // SECONDARY tablist, three the PRIMARY one. The tabs themselves are
  // focusable={false}, so each Tabs row contributes exactly one stop;
  // the counts are tied to this fixture's stop order.
  await app.keyboard.press('tab')
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('shift+tab')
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
  const app = await open('./packages/native-shell-material/tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('Section: overview')
  await app.keyboard.press('tab')
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('end')
  expect(app.texts()).toContain('Section: photos')
  await app.keyboard.press('home')
  expect(app.texts()).toContain('Section: overview')
})
