/**
 * Menu ↔ Tooltip/RichTooltip suppression: an open Menu hides every non-controlled
 * tooltip at once, cancels in-flight hover delays, blocks reveals while open, and
 * ref-counts overlapping menus; closing the last menu restores normal hover.
 */

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/menu-tooltip-suppression.tsx'

test('opening a Menu closes an already-visible plain Tooltip at once (web)', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  await app.hover('id:tt-plain')
  await app.waitFor('id:tt-plain-tooltip')
  expect(app.shows('id:tt-plain-tooltip')).toBe(true)
  await app.press('id:dx-menu1')
  await app.waitFor('id:tt-plain-tooltip', { state: 'gone', timeout: 3000 })
})

test('opening a Menu closes an already-visible RichTooltip (trigger="hover") at once (web)', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  await app.hover('id:rt-hover')
  await app.clock!.runFor(450)
  await app.waitFor('id:rt-hover-tooltip')
  expect(app.shows('id:rt-hover-tooltip')).toBe(true)
  await app.press('id:dx-menu1')
  await app.waitFor('id:rt-hover-tooltip', { state: 'gone', timeout: 3000 })
})

test('opening a Menu cancels an in-flight hover delay for a plain Tooltip (web)', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  await app.hover('id:tt-plain')
  await app.clock!.runFor(100)
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
  await app.press('id:dx-menu1')
  await app.clock!.runFor(600)
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
})

test('opening a Menu cancels an in-flight hover delay for a RichTooltip (web)', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  await app.hover('id:rt-hover')
  await app.clock!.runFor(100)
  expect(app.shows('id:rt-hover-tooltip')).toBe(false)
  await app.press('id:dx-menu1')
  await app.clock!.runFor(600)
  expect(app.shows('id:rt-hover-tooltip')).toBe(false)
})

test('hovering another plain or rich tooltip trigger while a Menu is open reveals nothing (web)', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  await app.press('id:dx-menu1')
  await app.hover('id:tt-other')
  await app.clock!.runFor(500)
  expect(app.shows('id:tt-other-tooltip')).toBe(false)
  await app.hover('id:rt-other')
  await app.clock!.runFor(500)
  expect(app.shows('id:rt-other-tooltip')).toBe(false)
})

test('closing the Menu restores normal hover without reviving the cancelled plain hover (web)', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  await app.hover('id:tt-plain')
  await app.clock!.runFor(100)
  await app.press('id:dx-menu1')
  await app.clock!.runFor(500)
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
  await app.press('id:mx-one-item')
  await app.clock!.runFor(100)
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
  await app.hover('id:tt-away')
  await app.hover('id:tt-plain')
  await app.clock!.runFor(450)
  await app.waitFor('id:tt-plain-tooltip')
})

test('closing the Menu restores normal hover without reviving the cancelled rich hover (web)', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  await app.hover('id:rt-hover')
  await app.clock!.runFor(100)
  await app.press('id:dx-menu1')
  await app.clock!.runFor(500)
  expect(app.shows('id:rt-hover-tooltip')).toBe(false)
  await app.press('id:mx-one-item')
  await app.clock!.runFor(100)
  expect(app.shows('id:rt-hover-tooltip')).toBe(false)
  await app.hover('id:tt-away')
  await app.hover('id:rt-hover')
  await app.clock!.runFor(450)
  await app.waitFor('id:rt-hover-tooltip')
})

test('overlapping Menus ref-count suppression until the last one closes (web)', async () => {
  const app = await open(FIXTURE, { platform: 'web', clock: {} })
  await app.press('id:dx-menu1')
  await app.press('id:dx-menu2')
  await app.hover('id:tt-plain')
  await app.clock!.runFor(500)
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
  await app.hover('id:tt-away')
  await app.press('id:mx-one-item')
  await app.hover('id:tt-plain')
  await app.clock!.runFor(500)
  await app.hover('id:tt-away')
  await app.hover('id:rt-hover')
  await app.clock!.runFor(500)
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
  expect(app.shows('id:rt-hover-tooltip')).toBe(false)
  await app.hover('id:tt-away')
  await app.press('id:mx-two-item')
  await app.hover('id:tt-plain')
  await app.clock!.runFor(450)
  await app.waitFor('id:tt-plain-tooltip')
  await app.hover('id:rt-hover')
  await app.clock!.runFor(450)
  await app.waitFor('id:rt-hover-tooltip')
})
