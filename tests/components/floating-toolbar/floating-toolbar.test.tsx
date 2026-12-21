/**
 * FloatingToolbar — the icon contract (named + element), the overflow-capacity
 * math, the measured overflow/scroll pill frames, the paired FAB's own press
 * channel, the caller slots and their overflow budget, and the scroll
 * behaviours. The prop combinations (the expansion cycle, press routing, the
 * disabled gate, the vertical direction, the overflow channels, the FAB's
 * positions, the scroll-exit rule and the colour configurations) are
 * `./floating-toolbar-playground.test.tsx`'s; the accessible names and the
 * keyboard walk are `./floating-toolbar-a11y.test.tsx`'s.
 *
 * The SHARED md.comp.toolbar.* rows (container geometry/shape/elevation and
 * the standard set's selected/disabled colors) are DECLARED in
 * `./floating-toolbar/tokens.ts`; their resolution, the per-state rows and
 * theme switching are the token core's contract
 * (`tests/foundation/component-tokens.test.tsx`,
 * `material-theme.test.tsx`), and the row addresses are guarded by
 * `tests/foundation/token-naming.test.tsx`. Container pixels, the item
 * geometry and the animated morph stay with `tools/screenshots/`.
 */

import { expect, open, test } from 'nsh/test'

import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  floatingToolbarEffectiveExpanded,
  floatingToolbarOverflowCapacity,
  floatingToolbarScrollEndInset,
} from '../../../src/components/floating-toolbar'
import {
  TOOLBAR_DISABLED_OPACITY,
  TOOLBAR_TOKEN_NAME,
  TOOLBAR_TOKENS,
} from '../../../src/components/floating-toolbar/tokens'
import { cornerRadius, typeStyle } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'
import { tokenPath } from '../../../src/foundation/token/material-theme'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('icon contract: named + element icons render (Canvas) and presses land', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // Icon slots draw on Canvas (unreadable by spanStyle) — the contract
  // check is that they render (named AND the caller-built element) and
  // presses still land.
  await app.press('id:ft-icon-night')
  await app.waitFor('text:View: night')
  await app.press('id:ft-icon-custom')
  await app.waitFor('text:View: custom')
  await app.press('id:ft-icon-day')
  await app.waitFor('text:View: day')
})

test('token definitions: the floating family consumes the shared comp.toolbar rows', () => {
  const t = componentTokenTree(TOOLBAR_TOKENS, BASE, TOOLBAR_TOKEN_NAME)
  // The hub namespace is shared with the docked family — one definition, no
  // competing comp.floating-toolbar tree.
  expect(tokenPath(t.standard.container.color)).toBe('comp.toolbar.standard.container.color')
  expect(tokenPath(t.floating.container.shape)).toBe('comp.toolbar.floating.container.shape')
  expect(tokenPath(t.floating.horizontal.container.height)).toBe(
    'comp.toolbar.floating.horizontal.container.height',
  )
  expect(tokenPath(t.floating.vertical.container.width)).toBe(
    'comp.toolbar.floating.vertical.container.width',
  )
  expect(tokenPath(t.item.labelText.type)).toBe('comp.toolbar.item.labelText.type')

  // The rows the floating renderer paints/reads.
  expect(t.floating.horizontal.container.height()).toBe(64)
  expect(t.floating.vertical.container.width()).toBe(64)
  expect(t.floating.container.leadingSpace()).toBe(8)
  expect(t.floating.container.trailingSpace()).toBe(8)
  expect(t.floating.container.betweenSpace()).toBe(4)
  expect(t.floating.container.shape()).toBe('full')
  // corner.full of the 64dp cross size = 32.
  expect(cornerRadius(t.floating.container.shape(), 64)).toBe(32)
  // md.sys.elevation.level3.
  expect(t.floating.container.elevation().dp).toBe(6)
  // The standard color set is the floating family's only configuration.
  expect(tokenPath(t.standard.button.container.color)).toBe(
    'comp.toolbar.standard.button.container.color',
  )
  // The house label row is label-medium (12/16, w500) and DERIVED.
  const typed = t.item.labelText.type()
  expect(typed.fontSize).toBe(12)
  expect(typed.lineHeight).toBe(16)
  expect(typed.fontWeight).toBe(500)
  expect(tokenPath(t.item.labelText.size)).toBe('comp.toolbar.item.labelText.size')
  // Disabled rows: color + opacity split, composed by the resolver.
  expect(t.standard.disabled.icon.opacity()).toBe(TOOLBAR_DISABLED_OPACITY)
  expect(t.standard.disabled.labelText.opacity()).toBe(0.38)

  expect(typeStyle('labelMedium').fontSize).toBe(typed.fontSize)
})
test('overflow capacity: the measured run decides how many trailing actions move into the menu', () => {
  // The pure resolver behind overflow:"menu" (48dp cells, 4dp
  // between-space, 8dp padding, 48dp trigger):
  // - 168dp fits three actions with no trigger (3*48+2*4+16 = 168);
  // - 180dp cannot fit four (220) -> two visible + trigger (2*48+2*4+48+16
  //   = 168), the trailing two move into the menu;
  // - 200dp also fits two visible + trigger (220 would need all four), so
  //   the trailing three of five hide;
  // - 150dp fits one visible + trigger (48+4+48+16 = 116).
  expect(
    floatingToolbarOverflowCapacity({
      count: 3,
      available: 168,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(3)
  expect(
    floatingToolbarOverflowCapacity({
      count: 4,
      available: 180,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(2)
  expect(
    floatingToolbarOverflowCapacity({
      count: 5,
      available: 200,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(2)
  expect(
    floatingToolbarOverflowCapacity({
      count: 5,
      available: 150,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(1)
  // No measurement yet: nothing is hidden (the mode waits for onLayout).
  expect(
    floatingToolbarOverflowCapacity({
      count: 5,
      available: 0,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(5)
})

test('scroll end inset: a 48dp icon clears the cap of a 64dp full-round bar', () => {
  // r − sqrt(r² − (cell/2)²) = 32 − sqrt(1024 − 576) ≈ 10.83, rounded up.
  expect(floatingToolbarScrollEndInset(64, 48)).toBe(11)
  expect(floatingToolbarScrollEndInset(64, 0)).toBe(0)
})

test('floating overflow horizontal: the measured pill clamps to what fits plus the trigger', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // Real onLayout frame caption (not a prop): the 200dp maxSize leaves
  // two of five actions visible + the 48dp trigger; the pill hugs that
  // content (168 = 16 padding + 2*48 + 2*4 gaps + 48 trigger) and stays
  // 64 high. Which actions hide and that the menu reports their press is
  // the playground's (`./floating-toolbar-playground.test.tsx`).
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Overflow H hidden: 3 frame ')),
  )
  const frame = app.texts().find(t => t.startsWith('Overflow H hidden: 3 frame ')) ?? ''
  expect(frame.endsWith('168x64')).toBe(true)
})

test('floating overflow vertical: the short container clamps to one action and the trigger', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // 150dp available: one 48dp action + 48dp trigger (48 + 4 + 48 + 16 =
  // 116 high), 64 wide.
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Overflow V hidden: 4 frame ')),
  )
  const frame = app.texts().find(t => t.startsWith('Overflow V hidden: 4 frame ')) ?? ''
  expect(frame.endsWith('64x116')).toBe(true)
})

test('floating scroll horizontal: the scrolling pill keeps its 64dp cross size', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // The measured frame of the pill that rides a horizontal Scroll at its
  // capped 180dp run; the scroller and its action presses are the
  // playground's (`./floating-toolbar-playground.test.tsx`).
  await app.waitUntil(() => app.texts().some(t => t.startsWith('Scroll H frame ')))
  const frame = app.texts().find(t => t.startsWith('Scroll H frame ')) ?? ''
  expect(frame.includes('x64')).toBe(true)
})

test('floating scroll vertical: the short run keeps its 64dp cross size', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  await app.waitUntil(() => app.texts().some(t => t.startsWith('Scroll V frame ')))
  const frame = app.texts().find(t => t.startsWith('Scroll V frame ')) ?? ''
  expect(frame.startsWith('Scroll V frame 64x')).toBe(true)
})

// ---------------------------------------------------------------------------
// R22: the paired FAB, caller slots, forced expansion, scroll behaviours and
// the vibrant configuration.
// ---------------------------------------------------------------------------

test('fab slot: the paired FAB sits beside the pill in BOTH states and presses on its own', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // Collapsed: the FAB is present and is its own control (androidx's
  // HorizontalFloatingToolbar(floatingActionButton) — "In its expanded state,
  // the FAB and the toolbar content are organized horizontally", the slot is
  // always there).
  expect(app.shows('id:ft-fab-fab')).toBe(true)
  expect(app.count('role:button[Create]')).toBeGreaterThanOrEqual(1)
  await app.press('id:ft-fab-slot')
  await app.waitFor('text:Fab: 1 · toolbar 0 · expanded no')
  // Expanded: the FAB stays, the toolbar keeps its own actions.
  await app.press('id:ft-fab-toggle')
  await app.waitFor('text:Fab: 1 · toolbar 0 · expanded yes')
  expect(app.shows('id:ft-fab-fab')).toBe(true)
  await app.press('id:ft-fab-p1')
  await app.waitFor('text:Fab: 1 · toolbar 1 · expanded yes')
  // The FAB is a sibling of the toolbar element, not an item inside it: the
  // toolbar's own press channel reports only its own actions.
  await app.press('id:ft-fab-slot')
  await app.waitFor('text:Fab: 2 · toolbar 1 · expanded yes')
})

test('caller slots: leading and trailing reveal with the expansion, content stays; each is its own control', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // Collapsed: androidx wraps leadingContent/trailingContent in
  // `AnimatedVisibility(visible = expandedState)`, so they are absent; the
  // `content` row is part of the toolbar content and stays.
  expect(app.shows('id:ft-slots-leading')).toBe(false)
  expect(app.shows('id:ft-slots-trailing')).toBe(false)
  expect(app.shows('id:ft-slots-content')).toBe(true)
  // The content slot is the caller's own control (its own name/press).
  await app.press('id:ft-slot-content-action')
  await app.waitFor('text:Slots: 100 · expanded no')
  // Expanded: both reveal and press.
  await app.press('id:ft-fab-toggle')
  await app.waitFor('text:Slots: 100 · expanded yes')
  expect(app.shows('id:ft-slots-leading')).toBe(true)
  expect(app.shows('id:ft-slots-trailing')).toBe(true)
  await app.press('id:ft-slot-leading-action')
  await app.waitFor('text:Slots: 101 · expanded yes')
  await app.press('id:ft-slot-trailing-action')
  await app.waitFor('text:Slots: 1101 · expanded yes')
})

test('overflow budget: a measured caller slot costs item capacity (actions overflow, the slot is never clipped)', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // Same run, same actions: the slot-less bar hides fewer actions than the
  // bar carrying a 120dp leading slot — the slot's measured room is reserved
  // before the item capacity is computed.
  const plain = Number(app.texts().find(t => t.startsWith('Plain hidden: '))!.split(': ')[1])
  const slotted = Number(app.texts().find(t => t.startsWith('Slot hidden: '))!.split(': ')[1])
  // The slot-less bar fits everything at this run; the slotted one must hide
  // actions to keep the 120dp slot on screen.
  expect(plain).toBe(0)
  expect(slotted).toBeGreaterThan(plain)
  // The slot itself is still on screen (nothing silently clipped).
  expect(app.shows('id:ft-budget-slot-leading')).toBe(true)
})

test('forced expansion rule: a running screen reader forces the effective expansion without rewriting the caller state', () => {
  // androidx FloatingToolbar.kt: "This component will stay expanded to
  // maintain the toolbar visibility for users with touch exploration services
  // enabled (e.g., TalkBack)." The headless engine exposes no screen-reader
  // channel, so the pure rule is pinned instead of faking a harness option.
  expect(floatingToolbarEffectiveExpanded({ expanded: false, screenReader: false })).toBe(false)
  expect(floatingToolbarEffectiveExpanded({ expanded: true, screenReader: false })).toBe(true)
  expect(floatingToolbarEffectiveExpanded({ expanded: false, screenReader: true })).toBe(true)
  expect(floatingToolbarEffectiveExpanded({ expanded: true, screenReader: true })).toBe(true)
})

test('scroll behaviour collapse: the caller slots leave with the actions and the FAB stays', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  // Expanded: the three actions, the caller slots and the paired FAB.
  expect(app.shows('id:ft-collapse-leading')).toBe(true)
  expect(app.shows('id:ft-collapse-content')).toBe(true)
  expect(app.shows('id:ft-collapse-trailing')).toBe(true)
  await app.press('id:ft-collapse-down')
  // Only the named survivor is in the tree; slots/content/trailing are gone,
  // while the toolbar host and the FAB stay. Which action survives, that it
  // presses and that a shrinking offset restores the run are the playground's
  // (`./floating-toolbar-playground.test.tsx`).
  expect(app.shows('id:ft-collapse-c2')).toBe(true)
  expect(app.shows('id:ft-collapse-c1')).toBe(false)
  expect(app.shows('id:ft-collapse-c3')).toBe(false)
  expect(app.shows('id:ft-collapse-leading')).toBe(false)
  expect(app.shows('id:ft-collapse-content')).toBe(false)
  expect(app.shows('id:ft-collapse-trailing')).toBe(false)
  expect(app.shows('id:ft-collapse-fab-action')).toBe(true)
  expect(app.shows('id:ft-collapse')).toBe(true)
  await app.press('id:ft-collapse-up')
  // Up restores the full toolbar and its slots.
  expect(app.shows('id:ft-collapse-c1')).toBe(true)
  expect(app.shows('id:ft-collapse-c3')).toBe(true)
  expect(app.shows('id:ft-collapse-leading')).toBe(true)
  expect(app.shows('id:ft-collapse-content')).toBe(true)
  expect(app.shows('id:ft-collapse-trailing')).toBe(true)
})

test('scroll behaviour collapse without a matching action is a documented fixed no-op', async () => {
  const app = await open('../../fixtures/floating-toolbar.tsx', { clock: {} })
  expect(app.shows('id:ft-collapse-noop-n1')).toBe(true)
  expect(app.shows('id:ft-collapse-noop-n2')).toBe(true)
  expect(app.shows('id:ft-collapse-noop-n3')).toBe(true)
  await app.press('id:ft-collapse-down')
  expect(app.shows('id:ft-collapse-noop-n1')).toBe(true)
  expect(app.shows('id:ft-collapse-noop-n2')).toBe(true)
  expect(app.shows('id:ft-collapse-noop-n3')).toBe(true)
})
