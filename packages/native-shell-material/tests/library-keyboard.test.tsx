/**
 * Cross-family integration: keyboard navigation walk (tabs tablist) through
 * the shared library fixture (moved from the former monolithic library.test.tsx). The slider
 * keyboard walk lives with the slider suite.
 */

import { expect, open, test } from 'nsh/test'

// --- Keyboard ---------------------------------------------------------------
//
// Two mechanisms, both documented in the component headers:
//
// 1. ESCAPE CLOSES OVERLAYS — each overlay (dialog, bottom sheet, menu,
//    modal drawer) binds `"escape"` via keymap while open — with
//    `when: "always"`, so the binding fires even while a text input holds
//    the keyboard focus. The single-overlay close paths are pinned by the
//    family suites (dialog/menu/bottom-sheet/navigation-drawer each test
//    Escape on their own demo); what only THIS suite pins is the stacking
//    rule: when TWO overlays are open at once, both bindings exist and nsh
//    runs the newest — the later-mounted overlay's — so one Escape closes
//    only the topmost (the nested-dialogs test below). The binding takes
//    the same path as its scrim tap (Keyboard.dismiss() + onDismiss).
//    They cannot collide with the framework's own Escape behavior (Escape
//    closes the newest nsh/base Dialog, else goes back — web.md §Keyboard):
//    our overlays are in-tree Views, not nsh/base Dialogs, the fixture
//    root is not a stack, and while a binding is active the platform
//    consumes the key (nsh Keymap docs), so the fallback never runs.
//
// 2. FOCUS-SCOPED ARROWS — tabs and slider bind left/right/home/end only
//    while they hold the keyboard focus, and the headless test API has no
//    way to SET focus (no app.focus(selector) in nsh/test's App interface;
//    typing/pasting focuses inputs only). What IS drivable: on a desktop
//    platform, Tab/Shift+Tab cycle focus between pressables (testing doc
//    §app.keyboard.press). These tests open with platform "macos" and use
//    the fixture's tab order: fx-slider is the FIRST Tab stop (tree
//    order), and the two tablists are the LAST stops (the tabs themselves
//    are focusable={false}, so each Tabs row contributes exactly one
//    stop). A held key's auto-repeat (slider repeat: true) is not
//    synthesizable headlessly — a press fires once — so repeat behavior
//    is documented, not tested.
test('tabs keyboard: arrows move the selection while the tablist has focus', async () => {
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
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
  const app = await open('../../../playground/tests/fixtures/library.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('Section: overview')
  await app.keyboard.press('tab')
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('end')
  expect(app.texts()).toContain('Section: photos')
  await app.keyboard.press('home')
  expect(app.texts()).toContain('Section: overview')
})
