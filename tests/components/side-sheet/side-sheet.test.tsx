/**
 * SideSheet — the two docks and their behavior:
 * - the standard dock is open-gated and close-dismissible;
 * - the modal overlay opens above the scrim and dismisses through the scrim,
 *   Escape and the always-present close affordance;
 * - the modal open pass focuses the close button without popping its tooltip
 *   (the Tab cycle back onto it reveals it), and the dock's `overflow: hidden`
 *   does not cut the pill;
 * - the header anatomy (headline, leading icon, close) and bottom actions
 *   render, with disabled actions inert and enabled actions echoing state;
 * - the reactive leadingIcon slot re-resolves the header start padding;
 * - the docked width cap (the non-token 400dp max);
 * - the md.comp.sheet.side tree (namespace `comp.sheet.side`, registration
 *   name "sheet.side") exposes every hub row.
 *
 * The rows' VALUES — container/headline/divider/action colors, the headline
 * type aggregate, the elevations — are DECLARED in
 * `src/components/side-sheet/tokens.ts`: resolution and overrides are the token
 * core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `comp-tokens-direct.test.tsx`) and their addresses are guarded by
 * `tests/foundation/token-naming.test.tsx`.
 */

import { expect, open, test } from 'nsh/test'

import { sideSheetWidth } from '../../../src/components/side-sheet'

test('standard: the inline dock is gated by open and the close affordance dismisses it', async () => {
  const app = await open('../../fixtures/side-sheet.tsx', { clock: {}, width: 900, height: 1400 })
  // Positive control FIRST: a real press on the enabled Apply action updates
  // the content echo, proving the dock is mounted and interactive.
  expect(app.shows('id:ss-std-body')).toBe(true)
  // The opt-in divider slot above the actions consumes docked.divider.color.
  expect(app.shows('id:ss-std-divider')).toBe(true)
  expect(app.texts()).toContain('standard-open')
  await app.press('id:ss-std-action-0')
  await app.waitFor('text:Apply pressed 1')
  expect(app.shows('id:ss-std-body')).toBe(true)

  // The always-present close affordance walks onDismiss, which the caller
  // uses to gate the standard dock.
  await app.press('id:ss-std-close')
  await app.waitFor('text:standard-closed')
  expect(app.shows('id:ss-std-body')).toBe(false)

  // Re-open through the caller's toggle.
  await app.press('id:ss-std-toggle')
  await app.waitFor('text:standard-open')
  expect(app.shows('id:ss-std-body')).toBe(true)
})

test('modal: opens above the scrim and dismisses via scrim, Escape and close', async () => {
  const app = await open('../../fixtures/side-sheet.tsx', {
    clock: {},
    platform: 'web',
    width: 900,
    height: 1400,
  })
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  expect(app.shows('id:ss-modal-body')).toBe(true)
  expect(app.texts()).toContain('open')

  // Scrim tap.
  await app.press('id:ss-modal-scrim')
  await app.waitFor('id:ss-modal-scrim', { state: 'gone' })
  expect(app.texts()).toContain('open|dismiss')

  // Escape. The open pass has already put the focus on the close button: no tooltip
  // came with it (the next test), so no pill holds the Escape binding and the
  // first Escape is the sheet's.
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  await app.keyboard.press('escape')
  await app.waitFor('id:ss-modal-scrim', { state: 'gone' })
  expect(app.texts()).toContain('open|dismiss|open|dismiss')
  // The sheet took Escape over the app's earlier global binding; once gone, the app's fires.
  expect(app.texts()).toContain('global-escapes:0')
  await app.keyboard.press('escape')
  await app.waitFor('text:global-escapes:1')

  // Close icon button.
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  await app.press('id:ss-modal-close')
  await app.waitFor('id:ss-modal-scrim', { state: 'gone' })
  expect(app.texts()).toContain('open|dismiss|open|dismiss|open|dismiss')
})

test('modal open focus: the close button holds it with no tooltip up; the Tab cycle back onto it reveals the tooltip, which auto-hides after the transient', async () => {
  // The pill that came with the initial focus held the newest Escape binding, and the first
  // Escape only dismissed it. The open pass is the library's act, not a Tab — it reveals nothing;
  // a keyboard focus edge still does.
  const app = await open('../../fixtures/side-sheet.tsx', {
    platform: 'web',
    clock: {},
    width: 900,
    height: 1400,
  })
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  await app.clock!.runFor(300)
  expect(app.shows('id:ss-modal-close-tooltip-tooltip')).toBe(false)
  // The focus IS on the close button: one Tab round of the sheet's four stops (leading, close,
  // Cancel, Save) lands on it again, a keyboard focus edge — and the tooltip reveals.
  for (let i = 0; i < 4; i++) await app.keyboard.press('tab')
  await app.waitFor('id:ss-modal-close-tooltip-tooltip')
  expect(app.texts()).toContain('Close side sheet')
  // The keyboard reveal is transient: up well short of the 1500ms, gone past it (not asserted
  // near the boundary — the pill's spring keeps frames pumping through the polling steps).
  await app.clock!.runFor(600)
  expect(app.shows('id:ss-modal-close-tooltip-tooltip')).toBe(true)
  await app.clock!.runFor(1500)
  await app.waitFor('id:ss-modal-close-tooltip-tooltip', { state: 'gone', timeout: 3000 })
  // The close button still holds the focus: Enter dismisses through it.
  await app.keyboard.press('enter')
  await app.waitFor('id:ss-modal-scrim', { state: 'gone' })
  expect(app.texts()).toContain('open|dismiss')
})

test('modal: the close button\'s tooltip is not cut by the dock and stays inside a narrow window (web)', async () => {
  // issues/side-sheets.md #2: the dock clips its body (`overflow: hidden`) and the close button
  // sits at its trailing edge, where a pill centered above it ran past the window and under the
  // dock's top. The caret-less pill is an Overlay (`components/tooltip/index.tsx`): nothing cuts
  // it, and it slides or flips to stay inside the window.
  const WIDTH = 420
  const app = await open('../../fixtures/side-sheet.tsx', {
    platform: 'web',
    clock: {},
    width: WIDTH,
    height: 900,
  })
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  // The hover reveals after its delay.
  await app.hover('id:ss-modal-close')
  await app.waitFor('id:ss-modal-close-tooltip-tooltip')
  const pill = app.layout('id:ss-modal-close-tooltip-tooltip')!
  const dock = app.layout('id:ss-modal')!
  const close = app.layout('id:ss-modal-close')!
  // The fixture's premise: the close button is at the dock's trailing edge, near its top.
  expect(dock.x + dock.width).toBe(WIDTH)
  expect(close.x + close.width).toBeGreaterThan(WIDTH - 60)
  expect(pill.clipped).toBe(false)
  expect(pill.x).toBeGreaterThanOrEqual(0)
  expect(pill.x + pill.width).toBeLessThanOrEqual(WIDTH)
  expect(pill.y).toBeGreaterThanOrEqual(0)
})

test('a11y: the shown close tooltip does not duplicate the close control\'s accessible name (web)', async () => {
  // issues/side-sheets.md #1: the tooltip text entered the anchor's accessible name and the tree
  // carried a second Close side sheet node while the pill was up. The pill is hidden from the
  // accessibility tree and the neutral anchor is out of it, leaving one named close button.
  const app = await open('../../fixtures/side-sheet.tsx', {
    platform: 'web',
    clock: {},
    width: 900,
    height: 1400,
  })
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  await app.hover('id:ss-modal-close')
  await app.waitFor('id:ss-modal-close-tooltip-tooltip')
  const close = app.accessibility('id:ss-modal-close')
  expect(close?.role).toBe('button')
  expect(close?.name).toBe('Close side sheet')
  expect(app.count('id:ss-modal >> role:button[Close side sheet]')).toBe(1)
  // Walk the modal tree: no extra role-less node carries the tooltip label.
  const tree = app.accessibility('id:ss-modal')!
  const duplicateLabels = (node: typeof tree): number =>
    (node.role === undefined && (node.label === 'Close side sheet' || node.name === 'Close side sheet')
      ? 1
      : 0)
    + node.children.reduce((total, child) => total + duplicateLabels(child), 0)
  expect(duplicateLabels(tree)).toBe(0)
})

test('anatomy: headline, leading icon, close and bottom actions render; disabled actions are inert', async () => {
  const app = await open('../../fixtures/side-sheet.tsx', { clock: {}, width: 900, height: 1400 })
  expect(app.shows('id:ss-std-headline')).toBe(true)
  expect(app.shows('id:ss-std-icon')).toBe(true)
  expect(app.shows('id:ss-std-close')).toBe(true)
  expect(app.shows('id:ss-std-action-0')).toBe(true)
  expect(app.shows('id:ss-std-action-1')).toBe(true)
  expect(app.shows('id:ss-std-action-2')).toBe(true)
  expect(app.texts()).toContain('Filters')
  expect(app.texts()).toContain('Apply')
  expect(app.texts()).toContain('Reset')
  expect(app.texts()).toContain('Unavailable')

  // Enabled press counts; the disabled action changes nothing (the echo
  // only counts std-apply).
  await app.press('id:ss-std-action-0')
  await app.waitFor('text:Apply pressed 1')
  await expect(() => app.press('id:ss-std-action-2')).rejects.toThrow('is disabled')
  expect(app.texts()).toContain('Apply pressed 1')
  expect(app.texts()).not.toContain('Apply pressed 2')

  // Modal anatomy: leading icon + actions + close are present too.
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  expect(app.shows('id:ss-modal-headline')).toBe(true)
  expect(app.shows('id:ss-modal-icon')).toBe(true)
  expect(app.shows('id:ss-modal-close')).toBe(true)
  await app.press('id:ss-modal-action-1')
  await app.waitFor('text:Save pressed 1')
  expect(app.shows('id:ss-modal-body')).toBe(true)
})

test('a11y: the sheet is a named dialog with an always-present enabled close; the scrim is a hidden backdrop', async () => {
  const app = await open('../../fixtures/side-sheet.tsx', { clock: {}, width: 900, height: 1400 })
  // Standard dock: the headline names the dialog; the close icon button is
  // always present and non-disabled (accessibility.md: the role is Dialog,
  // and a close affordance is always present; Tab lands on a non-disabled
  // icon button).
  expect(app.shows('role:dialog[Filters]')).toBe(true)
  expect(app.shows('role:button[Close side sheet]')).toBe(true)
  expect(app.enabled('id:ss-std-close')).toBe(true)

  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  // Modal sheet: named dialog, always-present close, actions in the documented
  // dismissive → confirming order (Cancel before Save).
  expect(app.shows('role:dialog[Photo details]')).toBe(true)
  expect(app.shows('role:button[Close side sheet]')).toBe(true)
  expect(app.enabled('id:ss-modal-close')).toBe(true)
  const texts = app.texts()
  expect(texts.indexOf('Cancel')).toBeLessThan(texts.indexOf('Save'))
  // The scrim is a pointer backdrop, not a second named dismiss control
  // (the close icon is the named dismissal; a full-screen duplicate would
  // precede the sheet in the focus order).
  expect(app.shows('label:Dismiss side sheet')).toBe(false)
  expect(app.shows('role:button[Dismiss side sheet]')).toBe(false)
  await app.press('id:ss-modal-scrim')
  await app.waitFor('id:ss-modal-scrim', { state: 'gone' })
})

test('android back dismisses the modal side sheet', async () => {
  const app = await open('../../fixtures/side-sheet.tsx', {
    platform: 'android',
    clock: {},
    width: 900,
    height: 1400,
  })
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  await app.back()
  await app.waitFor('id:ss-modal-scrim', { state: 'gone' })
})

test('reactive leadingIcon: one mounted sheet gains/loses the icon and re-resolves the 16/24 header start', async () => {
  const app = await open('../../fixtures/side-sheet.tsx', { clock: {}, width: 900, height: 1400 })
  // Same mounted instance throughout: the runtime sheet is always open and
  // never remounted; only its leadingIcon prop signal changes.
  expect(app.shows('id:ss-rt-body')).toBe(true)
  expect(app.shows('id:ss-rt-icon')).toBe(false)
  await app.waitUntil(() =>
    app.texts().some(text => text.startsWith('header:24x')),
  )

  // Insert an icon at runtime: the slot appears and the header content row
  // starts at the 16dp with-icon padding.
  await app.press('id:ss-rt-add')
  await app.waitUntil(() => app.shows('id:ss-rt-icon'))
  await app.waitUntil(() =>
    app.texts().some(text => text.startsWith('header:16x')),
  )
  expect(app.shows('id:ss-rt-body')).toBe(true)

  // Remove it: the slot disappears and the start padding returns to 24dp.
  await app.press('id:ss-rt-remove')
  await app.waitUntil(() => !app.shows('id:ss-rt-icon'))
  await app.waitUntil(() =>
    app.texts().some(text => text.startsWith('header:24x')),
  )
  expect(app.shows('id:ss-rt-body')).toBe(true)
})

test('width: the docked width takes the caller value and caps at the non-token 400dp max', () => {
  // The default comes from the docked.container.width token row; the 400dp
  // ceiling is a renderer constant (the hub publishes no max), so the clamp
  // math is what this pins.
  expect(sideSheetWidth(320)).toBe(320)
  expect(sideSheetWidth(1000)).toBe(400)
  // An overridden token default reaches the helper through the dock's read.
  expect(sideSheetWidth(undefined, 300)).toBe(300)
})

test('modal: a sheet without onDismiss refuses native Escape, the scrim and close', async () => {
  const app = await open('../../fixtures/side-sheet.tsx', { clock: {}, width: 900, height: 1400 })
  await app.press('id:ss-blocked-open')
  await app.waitFor('id:ss-blocked-scrim')
  expect(app.shows('id:ss-blocked-body')).toBe(true)

  await app.keyboard.press('escape')
  await app.clock!.runFor(1000)
  expect(app.shows('id:ss-blocked-scrim')).toBe(true)

  await app.press('id:ss-blocked-scrim')
  await app.clock!.runFor(1000)
  expect(app.shows('id:ss-blocked-scrim')).toBe(true)

  await app.press('id:ss-blocked-close')
  await app.clock!.runFor(1000)
  expect(app.shows('id:ss-blocked-scrim')).toBe(true)
})

test('modal focus scope: the background stays unreachable by Tab while open (macOS)', async () => {
  // Positive control: with no modal, the first Tab reaches the probe.
  const probe = await open('../../fixtures/side-sheet.tsx', {
    platform: 'macos',
    clock: {},
    width: 900,
    height: 1400,
  })
  await probe.keyboard.press('tab')
  await probe.waitFor('text:bg-focus:yes')

  const app = await open('../../fixtures/side-sheet.tsx', {
    platform: 'macos',
    clock: {},
    width: 900,
    height: 1400,
  })
  expect(app.texts()).toContain('bg-focus:no')
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  // Walk well past the modal's close/Cancel/Save stops; the native modal
  // focus scope must keep the background probe unfocused.
  for (let i = 0; i < 8; i++) await app.keyboard.press('tab')
  expect(app.texts().find(t => t.startsWith('bg-focus:'))).toBe('bg-focus:no')
  // Eight tabs from the close button land on it again (leading, close,
  // cancel, save, then the cycle). Enter dismisses through that close stop,
  // which a focus that had left the sheet would not.
  await app.keyboard.press('enter')
  await app.waitFor('id:ss-modal-scrim', { state: 'gone' })
})

test('leading action: a labelled button fires its handler without dismissing the sheet', async () => {
  const app = await open('../../fixtures/side-sheet.tsx', { clock: {}, width: 900, height: 1400 })
  await app.press('id:ss-modal-open')
  await app.waitFor('id:ss-modal-scrim')
  expect(app.shows('role:button[Back]')).toBe(true)
  await app.press('id:ss-modal-icon')
  await app.waitUntil(() => app.texts().some(t => t.endsWith('open|leading')))
  expect(app.shows('id:ss-modal-scrim')).toBe(true)
  // The always-present close button remains the dismissal.
  await app.press('id:ss-modal-close')
  await app.waitFor('id:ss-modal-scrim', { state: 'gone' })
})
