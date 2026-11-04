/**
 * FloatingToolbar — the controlled expand/collapse cycle (labels enter/leave
 * the tree), item presses reported through onChange AND onItemPress, disabled
 * gating, the vertical direction branch, the icon contract (named + element),
 * the overflow-capacity math, the overflow/scroll frames and the platform
 * press-feedback branches.
 *
 * The SHARED md.comp.toolbar.* rows (container geometry/shape/elevation and
 * the standard set's selected/disabled colors) are DECLARED in
 * `./floating-toolbar/tokens.ts`; their resolution, the per-state rows and
 * theme switching are the token core's contract
 * (`tests/foundation/component-tokens.spec.tsx`,
 * `material-theme.spec.tsx`), and the row addresses are guarded by
 * `tests/foundation/token-naming.spec.tsx`. Container pixels, the item
 * geometry and the animated morph stay with `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { createThemeSource, lightSys, materialRef } from '../../../src'
import { floatingToolbarOverflowCapacity } from '../../../src/components/floating-toolbar'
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

test('expand/collapse cycle: controlled prop reveals and removes the labels', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  // Collapsed: the icons-only pill — no label spans in the tree.
  expect(app.texts()).toContain('Expanded: false')
  expect(app.texts()).not.toContain('Share')
  await app.press('id:ft-expand')
  await app.waitFor('text:Expanded: true')
  await app.waitFor('text:Share')
  expect(app.texts()).toContain('Edit')
  expect(app.texts()).toContain('Save')
  expect(app.texts()).toContain('Delete')
  // Collapse again: the labels leave the tree.
  await app.press('id:ft-expand')
  await app.waitFor('text:Expanded: false')
  await app.waitUntil(() => !app.texts().includes('Share'))
  expect(app.texts()).not.toContain('Delete')
})

test('item presses report through onChange (selection) and onItemPress (count)', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  expect(app.texts()).toContain('Selected: share')
  expect(app.texts()).toContain('Presses: 0')
  await app.press('id:ft-main-edit')
  await app.waitFor('text:Selected: edit')
  await app.waitFor('text:Presses: 1')
  // Pressing the CURRENT one re-fires the action (momentary semantics):
  // the selection is idempotent but the press still counts.
  await app.press('id:ft-main-edit')
  await app.waitFor('text:Presses: 2')
  expect(app.texts()).toContain('Selected: edit')
})

test('selected pill: an expanded label press moves the selection', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  await app.press('id:ft-expand')
  await app.waitFor('text:Share')
  await app.press('id:ft-main-del')
  await app.waitFor('text:Selected: del')
})

test('disabled gating: presses are swallowed', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  await app.press('id:ft-expand')
  await app.waitFor('text:Copy')
  // The disabled item is not pressable...
  expect(app.enabled('id:ft-disabled-copy')).toBe(false)
  await expect(() => app.press('id:ft-disabled-copy')).rejects.toThrow()
  expect(app.texts()).toContain('Disabled presses: 0')
  // Enabled items of the disabled group still report.
  await app.press('id:ft-disabled-select')
  await app.waitFor('text:Disabled presses: 1')
})

test('vertical direction: presses land and selection reports', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  expect(app.texts()).toContain('V: like')
  await app.press('id:ft-v-star')
  await app.waitFor('text:V: star')
  // The vertical toolbar's labels follow the same controlled expanded
  // flag (shared by every toolbar in the fixture).
  await app.press('id:ft-expand')
  await app.waitFor('text:Star')
})

test('icon contract: named + element icons render (Canvas) and presses land', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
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

test('floating overflow horizontal: measured frame clamps, hidden actions stay reachable through the menu', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  // Real onLayout frame caption (not a prop): the 200dp maxSize leaves
  // two of five actions visible + the 48dp trigger; the pill hugs that
  // content (168 = 16 padding + 2*48 + 2*4 gaps + 48 trigger) and stays
  // 64 high.
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Overflow H hidden: 3 frame ')),
  )
  const frame = app.texts().find(t => t.startsWith('Overflow H hidden: 3 frame ')) ?? ''
  expect(frame.endsWith('168x64')).toBe(true)
  expect(app.shows('id:ft-overflow-h-h1')).toBe(true)
  expect(app.shows('id:ft-overflow-h-h2')).toBe(true)
  expect(app.shows('id:ft-overflow-h-h3')).toBe(false)
  expect(app.shows('id:ft-overflow-h-overflow')).toBe(true)
  await app.press('id:ft-overflow-h-overflow-button')
  await app.waitFor('id:ft-overflow-h-overflow-menu')
  expect(app.texts()).toContain('Five')
  // The last action is reachable through the overflow menu and reports
  // through the same onChange path as a visible row.
  await app.press('id:ft-overflow-h-overflow-menu-h5')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Scroll H frame') && t.endsWith('selected h5')),
  )
  await app.waitFor('id:ft-overflow-h-overflow-menu', { state: 'gone' })
})

test('floating overflow vertical: the short container hides the trailing actions but keeps them pressable', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  // 150dp available: one 48dp action + 48dp trigger (48 + 4 + 48 + 16 =
  // 116 high), 64 wide.
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Overflow V hidden: 4 frame ')),
  )
  const frame = app.texts().find(t => t.startsWith('Overflow V hidden: 4 frame ')) ?? ''
  expect(frame.endsWith('64x116')).toBe(true)
  expect(app.shows('id:ft-overflow-v-v1')).toBe(true)
  expect(app.shows('id:ft-overflow-v-v2')).toBe(false)
  await app.press('id:ft-overflow-v-overflow-button')
  await app.waitFor('id:ft-overflow-v-overflow-menu')
  await app.press('id:ft-overflow-v-overflow-menu-v5')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Scroll H frame') && t.endsWith('selected v5')),
  )
})

test('floating scroll horizontal: content exceeds the measured run and the native Scroll reveals the last action', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  await app.waitUntil(() => app.texts().some(t => t.startsWith('Scroll H frame ')))
  const frame = app.texts().find(t => t.startsWith('Scroll H frame ')) ?? ''
  expect(frame.includes('x64')).toBe(true)
  // The toolbar rides a horizontal Scroll at the capped 180dp run; the
  // last action is outside the viewport until the user scrolls.
  await app.scroll('id:ft-scroll-h-scroller', 220)
  await app.press('id:ft-scroll-h-s6')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Scroll H frame') && t.endsWith('selected s6')),
  )
})

test('floating scroll vertical: the short run scrolls and exposes the last action', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {} })
  await app.waitUntil(() => app.texts().some(t => t.startsWith('Scroll V frame ')))
  const frame = app.texts().find(t => t.startsWith('Scroll V frame ')) ?? ''
  expect(frame.startsWith('Scroll V frame 64x')).toBe(true)
  await app.scroll('id:ft-scroll-v-scroller', 220)
  await app.press('id:ft-scroll-v-t6')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Scroll H frame') && t.endsWith('selected t6')),
  )
})

test('platforms: android (native ripple) and web (ink) both render and press', async () => {
  const android = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {}, platform: 'android' })
  await android.press('id:ft-main-edit')
  await android.waitFor('text:Selected: edit')

  const web = await open('./packages/native-shell-material/tests/fixtures/floating-toolbar.tsx', { clock: {}, platform: 'web' })
  await web.press('id:ft-main-del')
  await web.waitFor('text:Selected: del')
  await web.hover('id:ft-main-share') // hover state layer path must not throw
})
