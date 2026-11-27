/**
 * NavigationDrawer — the modal's prop combinations, driven through the
 * navigation-drawer playground.
 *
 * The playground's `variant` knob picks the presentation (the trigger opens
 * the modal; the docks begin open) and `items` is a preset of destination
 * sets, so a combination is an address (`variant=modal&items=standard`) rather
 * than a fixture row. What is asserted is the component's: press routing with
 * the sheet staying open (the caller owns `open`), and the three dismissal
 * paths. The playground's own wiring is
 * `playgrounds/navigation-drawer/navigation-drawer.test.tsx`'s; the accessible
 * names, the dock's open gate, the caller's anatomy slots and the roving
 * keyboard stay on the library's fixture.
 */

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const MODAL = { variant: 'modal' } as const

function reported(app: Parameters<typeof events>[0], name = 'onChange'): unknown[] {
  return events(app, name).map(event => event.detail)
}

test('modal: every enabled destination reports its own id and the sheet stays open', async () => {
  const app = await openPlayground('navigation-drawer', MODAL, { width: 900, height: 900 })
  await app.press('id:subject')
  await app.waitFor('id:subject-drawer')
  // Positive control first: an enabled destination reports through onChange.
  await app.press('id:subject-drawer-item-starred')
  expect(reported(app)).toEqual(['starred'])
  for (const id of ['inbox', 'sent', 'trash'])
    await app.press(`id:subject-drawer-item-${id}`)
  expect(reported(app)).toEqual(['starred', 'inbox', 'sent', 'trash'])
  // Selecting an item does NOT close a modal drawer (the caller owns `open`):
  // the scrim is still shown and no dismissal was reported.
  expect(app.shows('id:subject-drawer-scrim')).toBe(true)
  expect(reported(app, 'onDismiss')).toEqual([])
})

test('dismissal: the scrim tap and Escape both take the onDismiss path', async () => {
  // A tablet-sized viewport: the sheet is 360dp wide, so on a phone viewport
  // the scrim's own centre lies behind it and a centre-press could never land.
  const app = await openPlayground('navigation-drawer', MODAL, { width: 900, height: 900 })
  await app.press('id:subject')
  await app.waitFor('id:subject-drawer-scrim')
  await app.press('id:subject-drawer-scrim')
  expect(reported(app, 'onDismiss')).toHaveLength(1)
  await app.waitFor('id:subject-drawer-scrim', { state: 'gone' })

  // Escape (modal + open only — the keymap when:"always" binding):
  await app.press('id:subject')
  await app.waitFor('id:subject-drawer-scrim')
  await app.keyboard.press('escape')
  expect(reported(app, 'onDismiss')).toHaveLength(2)
  await app.waitFor('id:subject-drawer-scrim', { state: 'gone' })
})

test('dismissal: a leftward drag past the threshold closes the modal (pan-to-dismiss)', async () => {
  const app = await openPlayground('navigation-drawer', MODAL, { width: 900, height: 900 })
  await app.press('id:subject')
  await app.waitFor('id:subject-drawer-scrim')
  // Drag the sheet toward its anchoring (left) edge past SWIPE_DISMISS_DISTANCE
  // (0.4 × 360 = 144dp): 220dp qualifies.
  await app.drag('id:subject-drawer', { x: -220, y: 0 })
  expect(reported(app, 'onDismiss')).toHaveLength(1)
  await app.waitFor('id:subject-drawer-scrim', { state: 'gone' })
})
