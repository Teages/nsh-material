/**
 * NavigationDrawer — the composable body: the caller's `children` in place of `items`, on the
 * standard dock and on the modal, with the body's own scroller on and off. The `items` drawer —
 * its names, its docks' gates, its anatomy slots and its roving keyboard — is
 * ./navigation-drawer.test.tsx's; the modal's dismissal paths on an `items` body are
 * ./navigation-drawer-playground.test.tsx's.
 *
 * What is asserted is what the `children` contract adds: the body keeps its own roles and presses
 * inside the named sheet, under the `headline` and above the `footer`; the drawer still scrolls it
 * unless `scrollable` is off, and then nothing does; the modal keeps its scrim and Escape
 * dismissal around a body it does not own, and a press inside it does not close the sheet.
 *
 * EVIDENCE BOUNDARY: the body's scroller is read through the `scroll` step (it finds the scroll
 * view in or around the view it names, and rejects when there is none) and through the last row's
 * frame — the technique of ../bottom-sheet/bottom-sheet-layout.test.tsx. The sheet's own geometry
 * and paint stay with `tools/screenshots/`.
 */

import type { App } from 'nsh/test'
import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/navigation-drawer-children.tsx'

/** The fixture's event log (`ev`): the joined events, or its `no events`. */
function events(app: App): string {
  return app.texts().find(text => text === 'no events' || /^(?:open|dismiss|pressed-)/.test(text)) ?? 'missing log'
}

test('standard dock: `children` stand in for the destinations — their own role and press, under the headline, in the named region', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // No `items`, no `value`: the sheet is still the named navigation region, with the hub
  // headline above the caller's body.
  expect(app.count('role:navigation[Navigation menu]')).toBeGreaterThan(0)
  expect(app.shows('id:cx-std >> text:Projects')).toBe(true)
  // The body keeps its own role and press (a button here: the drawer adds no tab, no selection).
  expect(app.count('role:tab')).toBe(0)
  expect(app.count('id:cx-std >> role:button')).toBeGreaterThan(0)
  await app.press('id:cx-std-first')
  await app.waitFor('text:cx-std first · pressed')
  // The dock is a dock: nothing closed, nothing reported.
  expect(events(app)).toBe('pressed-cx-std-first')
})

test('scrollable: the `children` body scrolls in the drawer by default, and is a plain view with `scrollable={false}`', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // Both bodies are taller than their 300pt docks. In the scrolling one the last row is clipped,
  // within its scroll's reach; in the plain one it is past the dock's box, not on screen at all.
  expect(app.layout('id:cx-std-tail')?.clipped).toBe(true)
  expect(app.layout('id:cx-fixed-tail')).toBeNull()
  // The scrolling body: the step scrolls the drawer's own scroller and brings the row into view…
  await app.scroll('id:cx-std-first', 300)
  await app.waitUntil(() => app.layout('id:cx-std-tail')?.clipped === false)
  // …the plain one: no scroll view holds it, so nothing scrolls…
  await expect(() => app.scroll('id:cx-fixed-first', 300)).rejects.toMatchObject({ code: 'ERR_NSH_TEST_NOT_FOUND' })
  // …and its last row is still off screen.
  // The first rows — what the plain body shows — are on screen and pressable either way.
  expect(app.layout('id:cx-fixed-first')?.clipped).toBe(false)
  await app.press('id:cx-fixed-first')
  await app.waitFor('text:cx-fixed first · pressed')
})

test('modal: `children` in the modal sheet — a press inside keeps it open, and the scrim and Escape each dismiss', async () => {
  // A tablet-sized viewport: the sheet is 360dp wide, so on a phone viewport the scrim's own
  // centre lies behind it and a centre-press could never land.
  const app = await open(FIXTURE, { clock: {}, width: 900, height: 900 })
  const regions = app.count('role:navigation[Navigation menu]')
  await app.press('id:dx-open')
  await app.waitFor('id:cx-modal-scrim')
  // The body and the footer slot are in the sheet, each with its own press; the sheet is one
  // more named region, with no destination tab in it.
  expect(app.count('role:navigation[Navigation menu]')).toBe(regions + 1)
  expect(app.count('role:tab')).toBe(0)
  await app.press('id:cx-modal-account')
  await app.waitFor('text:Account · pressed')
  await app.press('id:cx-modal-footer')
  await app.waitFor('text:Settings · pressed')
  // A press inside the body is not a dismissal: the caller owns `open`, the scrim still shows.
  expect(app.shows('id:cx-modal-scrim')).toBe(true)
  expect(events(app)).toBe('open|pressed-cx-modal-account|pressed-cx-modal-footer')
  // The scrim tap dismisses.
  await app.press('id:cx-modal-scrim')
  await app.waitFor('id:cx-modal-scrim', { state: 'gone' })
  // Escape dismisses.
  await app.press('id:dx-open')
  await app.waitFor('id:cx-modal-scrim')
  await app.keyboard.press('escape')
  await app.waitFor('id:cx-modal-scrim', { state: 'gone' })
  expect(events(app)).toBe('open|pressed-cx-modal-account|pressed-cx-modal-footer|dismiss|open|dismiss')
})
