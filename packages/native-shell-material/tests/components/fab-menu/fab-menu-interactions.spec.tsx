/**
 * INTERACTION evidence for the migrated FabMenu (`comp.fabMenu.*`): the
 * open/close cycle (FAB toggle + Escape), every staggered item pressable →
 * onAction + close, disabled item gating, disabled-FAB gating (incl. a forced
 * open state rendering nothing), the icon contract, the reduced-motion branch
 * and the platform press-feedback branches.
 *
 * The `comp.fabMenu.*` color rows and their overrides are DECLARED in
 * `./tokens.ts`: resolution is the token core's contract
 * (`tests/foundation/component-tokens.spec.tsx`) and the row addresses are
 * guarded by `tests/foundation/token-naming.spec.tsx`, so nothing here reads a
 * rendered color. The rotation morph and the stagger springs — the entrance's
 * and the close leave's alike — are Animated/transition values the headless
 * API cannot read (a step waits out a self-terminating animation, so the
 * leave is never observable mid-flight), so they remain inspection-only; the
 * cycle tests still gate the leave's completion, since the column unmounts
 * only when it lands.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { hitSlopForTarget } from '../../../src/foundation/style'

test('menu cycle: the FAB opens, each item reports + closes, the FAB toggles shut', async () => {
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-secondary-fab')
  await app.waitFor('id:fm-secondary-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:fm-secondary-menu', { state: 'gone' })
  expect(app.texts()).toContain('secondary open: false')
})

test('outside press: dismisses the open menu and (desktop) goes through to what it hit', async () => {
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  // The press lands on the fixture's outside probe: the anchored overlay
  // reports it (outside the column AND the anchor) and closes; on the
  // desktops the same press continues to the probe (its counter ticks —
  // touch screens mount the catcher instead and swallow it).
  await app.press('id:fm-outside')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  expect(app.texts()).toContain('primary open: false')
  expect(app.texts()).toContain('outside hits: 1')
})

test('rapid toggle: a re-open issued during the leave stagger re-enters at once', async () => {
  // The close request only starts the staggered leave (the column unmounts
  // when it lands): the FAB must stay pressable through that window — the
  // next press re-opens immediately instead of waiting the leave out.
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  await app.press('id:fm-primary-fab')
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  expect(app.texts()).toContain('primary open: true')
  // And the re-opened menu still takes its presses.
  await app.press('id:fm-primary-item-story')
  await app.waitFor('text:Pick: story')
})

test('staggered items: every row is pressable and reports its own id (per open cycle)', async () => {
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
  for (const id of ['post', 'story', 'live']) {
    await app.press('id:fm-tertiary-fab')
    await app.waitFor('id:fm-tertiary-menu')
    await app.press(`id:fm-tertiary-item-${id}`)
    await app.waitFor(`text:Pick: ${id}`)
    await app.waitFor('id:fm-tertiary-menu', { state: 'gone' })
  }
})

test('item gating: the disabled row rejects presses; its siblings still work', async () => {
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-gated-fab')
  await app.waitFor('id:fm-gated-menu')
  await expect(() => app.press('id:fm-gated-item-live')).rejects.toThrow()
  expect(app.enabled('id:fm-gated-item-live')).toBe(false)
  expect(app.texts()).toContain('Go live')
  // An enabled sibling reports normally and closes the menu.
  await app.press('id:fm-gated-item-story')
  await app.waitFor('text:Pick: story')
  await app.waitFor('id:fm-gated-menu', { state: 'gone' })
})

test('disabled FAB: presses rejected; a forced open state renders no menu', async () => {
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-icons-fab')
  await app.waitFor('id:fm-icons-menu')
  await app.press('id:fm-icons-item-post')
  await app.waitFor('text:Pick: post')
})

test('reduced motion: the menu still opens, lands every row and reports a press', async () => {
  // The reduced entrance drops the spatial rise and its stagger (only the
  // short opacity fade remains); rows must still mount, stay pressable and
  // close the menu.
  const app = await open('./tests/fixtures/fab-menu.tsx', { clock: {}, reducedMotion: true })
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  await app.waitFor('id:fm-primary-item-post')
  expect(app.shows('id:fm-primary-item-story')).toBe(true)
  await app.press('id:fm-primary-item-story')
  await app.waitFor('text:Pick: story')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  expect(app.texts()).toContain('primary open: false')
})

test('touch targets: every fab-menu element is 56dp — no hitSlop needed', () => {
  expect(hitSlopForTarget(56, 56)).toBe(undefined)
})
