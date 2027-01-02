/**
 * INTERACTION evidence for the migrated FabMenu (`comp.fabMenu.*`) that needs a
 * screen of its own: the outside press (its pass-through lands on the fixture's
 * probe) and the reduced-motion entrance. The prop combinations — the
 * open/close cycle, Escape, the re-open during the leave stagger, every item
 * report, the item and anchor gates, the icon contract — are
 * `./fab-menu-playground.test.tsx`'s.
 *
 * The `comp.fabMenu.*` color rows and their overrides are DECLARED in
 * `./tokens.ts`: resolution is the token core's contract
 * (`tests/foundation/component-tokens.test.tsx`) and the row addresses are
 * guarded by `tests/foundation/token-naming.test.tsx`, so nothing here reads a
 * rendered color. The rotation morph and the stagger springs — the entrance's
 * and the close leave's alike — are Animated/transition values the headless
 * API cannot read (a step waits out a self-terminating animation, so the
 * leave is never observable mid-flight); the cycles above still gate the
 * leave's completion, since the column unmounts only when it lands.
 *
 * The touch-target row is pure math and opens nothing.
 */

import { expect, open, test } from 'nsh/test'
import { hitSlopForTarget } from '../../../src/foundation/style'

test('outside press: dismisses the open menu and (desktop) goes through to what it hit', async () => {
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {}, platform: 'macos' })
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

test('reduced motion: the menu still opens, lands every row and reports a press', async () => {
  // The reduced entrance drops the spatial rise and its stagger (only the
  // short opacity fade remains); rows must still mount, stay pressable and
  // close the menu.
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {}, reducedMotion: true })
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
