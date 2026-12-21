/**
 * NavigationDrawer — the container width contract: the 240–360dp band and the host cap
 * (`maxWidth: '100%'`), androidx's `sizeIn(minWidth = 240.dp, maxWidth = 360.dp)`.
 *
 * The fixture's docks sit in the scroll body's 16dp padding, so a 320dp window leaves a
 * 288dp host; the modal overlay's popup fills the window itself. The width knob's
 * playground wiring stays the playground's suite.
 */

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/navigation-drawer.tsx'

test('width: a wide host caps at 360, a narrow host shrinks the dock and the modal sheet without overflow', async () => {
  const wide = await open(FIXTURE, { clock: {}, width: 900, height: 900 })
  expect(wide.layout('id:dx-std')?.width).toBe(360)

  const narrow = await open(FIXTURE, { clock: {}, width: 320, height: 900 })
  const dock = narrow.layout('id:dx-std')!
  // The scroll body's 16dp side padding leaves 288dp for the dock (between 240 and 360).
  expect(dock.width).toBe(288)
  expect(dock.x + dock.width).toBeLessThanOrEqual(320)

  await narrow.press('id:dx-open')
  await narrow.waitFor('id:mx')
  const modal = narrow.layout('id:mx')!
  expect(modal.width).toBe(320)
  expect(modal.x).toBe(0)
})
