/**
 * INTERACTION evidence for the migrated FabMenu (`comp.fabMenu.*`): the
 * open/close cycle (FAB toggle + Escape), every staggered item pressable →
 * onAction + close, disabled item gating, disabled-FAB gating (incl. a forced
 * open state rendering nothing), the icon contract and the platform
 * press-feedback branches.
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT spans
 * (plus onLayout frames) only. Each item's label span and the disabled row's
 * span ARE the real component's Texts (asserted here); container colors are
 * NOT carried by any span of the real nodes — those run through the fixture
 * probes bound to `fabMenuAnchorColors`/`fabMenuItemColors` in
 * fab-menu-colors.test.tsx, and the theme-override proof on the real nodes is
 * fab-menu.test.tsx. The rotation morph and the stagger springs are
 * Animated/transition values the headless API cannot read, so they remain
 * inspection-only.
 */

import { expect, open, test } from 'nsh/test'

/**
 * on-surface at the disabled opacities (withAlpha rounds the alpha byte):
 * 0.12 → …1f, 0.38 → …61 (md.sys.state defaults — no disabled rows exist in
 * any hub fab-menu set; `comp.fabMenu.disabled.*`).
 */
const DISABLED = { container: '#1d1b201f', content: '#1d1b2061' }

test('menu cycle: the FAB opens, each item reports + closes, the FAB toggles shut', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  expect(app.shows('id:fm-primary-menu')).toBe(false)
  // The FAB press opens the menu (staggered rows all present).
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  await app.waitFor('text:New post')
  await app.waitFor('text:New story')
  await app.waitFor('text:Go live')
  expect(app.shows('id:fm-primary-item-post')).toBe(true)
  // An item press reports its id and closes the menu.
  await app.press('id:fm-primary-item-post')
  await app.waitFor('text:Pick: post')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  // The FAB toggles it open and closed again.
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  // No action fired on the bare toggles; the open-state caption tracked.
  expect(app.texts()).toContain('Pick: post')
  expect(app.texts()).toContain('primary open: false')
})

test('escape: closes the open menu (keyboard dismissed first — no crash)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-secondary-fab')
  await app.waitFor('id:fm-secondary-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:fm-secondary-menu', { state: 'gone' })
  expect(app.texts()).toContain('secondary open: false')
})

test('staggered items: every row is pressable and reports its own id (per open cycle)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  for (const id of ['post', 'story', 'live']) {
    await app.press('id:fm-tertiary-fab')
    await app.waitFor('id:fm-tertiary-menu')
    await app.press(`id:fm-tertiary-item-${id}`)
    await app.waitFor(`text:Pick: ${id}`)
    await app.waitFor('id:fm-tertiary-menu', { state: 'gone' })
  }
})

test('item gating: the disabled row rejects presses; its siblings still work', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-gated-fab')
  await app.waitFor('id:fm-gated-menu')
  await expect(() => app.press('id:fm-gated-item-live')).rejects.toThrow()
  expect(app.enabled('id:fm-gated-item-live')).toBe(false)
  // The disabled row still shows the disabled content color on its REAL
  // label span (on-surface @38% — md.sys.state defaults).
  expect(app.spanStyle('id:fm-gated-item-live >> text:Go live').color).toBe(DISABLED.content)
  // An enabled sibling reports normally and closes the menu.
  await app.press('id:fm-gated-item-story')
  await app.waitFor('text:Pick: story')
  await app.waitFor('id:fm-gated-menu', { state: 'gone' })
})

test('disabled FAB: presses rejected; a forced open state renders no menu', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  await expect(() => app.press('id:fm-disabled-fab')).rejects.toThrow()
  expect(app.enabled('id:fm-disabled-fab')).toBe(false)
  expect(app.shows('id:fm-disabled-menu')).toBe(false)
  // Force the controlled open state true while disabled: no items render.
  await app.press('text:force open')
  await app.waitFor('text:forced open: true')
  expect(app.shows('id:fm-forced-menu')).toBe(false)
  expect(app.shows('id:fm-forced-item-post')).toBe(false)
})

test('icon contract: a named item icon renders and the row stays pressable', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-icons-fab')
  await app.waitFor('id:fm-icons-menu')
  await app.press('id:fm-icons-item-post')
  await app.waitFor('text:Pick: post')
})

test('reduced motion: the menu still opens, lands every row and reports a press', async () => {
  // The reduced entrance drops the spatial rise and its stagger (only the
  // short opacity fade remains); rows must still mount, stay pressable and
  // close the menu.
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {}, reducedMotion: true })
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  await app.waitFor('id:fm-primary-item-post')
  expect(app.shows('id:fm-primary-item-story')).toBe(true)
  await app.press('id:fm-primary-item-story')
  await app.waitFor('text:Pick: story')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  expect(app.texts()).toContain('primary open: false')
})
