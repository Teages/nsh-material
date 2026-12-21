/**
 * The dialog family on the native modal layer (round 12 backfill): back and
 * Escape close through the family's own exit animation (the manual clock),
 * a dialog with no `onDismiss` refuses the native attempts, long content
 * scrolls inside the bounded card between the pinned title and actions, the
 * open pass gives the first action the KEYBOARD focus (macOS/web), and the
 * modal focus scope keeps the background unreachable.
 *
 * Fixture: ./tests/fixtures/dialog.tsx. Every assertion is behaviour; the
 * colour/type/geometry declarations stay with the token core; `tools/screenshots/`
 * shows what a host paints, on demand.
 */

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/dialog.tsx'

test('modal: back closes through the family exit; Escape does the same', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  await app.back()
  // The native layer reports the attempt; the family's onDismiss flips the
  // caller's open, the scrim/card exit plays, then the surface unmounts.
  await app.clock!.runFor(1000)
  expect(app.shows('id:mx')).toBe(false)
  expect(app.texts()).toContain('open|dismiss')

  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  await app.keyboard.press('escape')
  await app.clock!.runFor(1000)
  expect(app.shows('id:mx')).toBe(false)
  expect(app.texts()).toContain('open|dismiss|open|dismiss')
})

test('modal: without onDismiss, Escape and back are refused; the action still closes', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // The trigger sits lower in the fixture's Scroll; bring it into view.
  await app.scroll('id:dx-gate-open', 400)
  await app.press('id:dx-gate-open')
  await app.waitFor('id:gx')
  await app.keyboard.press('escape')
  await app.clock!.runFor(200)
  expect(app.shows('id:gx')).toBe(true)
  await app.back()
  await app.clock!.runFor(200)
  expect(app.shows('id:gx')).toBe(true)
  expect(app.texts()).toContain('gate-open')
  await app.press('id:gx-confirm')
  await app.clock!.runFor(1000)
  expect(app.shows('id:gx')).toBe(false)
  expect(app.texts()).toContain('gate-open|gate-confirm')
})

test('modal: long content scrolls inside the bounded card; the last action is reachable and the actions stay pinned', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:dx-long-open')
  await app.waitFor('id:lx')
  // The card is bounded and its action row is pinned (the guidelines'
  // scrolling rule: title and buttons stay put).
  expect(app.shows('id:lx-confirm')).toBe(true)
  // The long form's final action sits below the fold inside the content
  // Scroll: scrolling the dialog's content reveals it.
  await app.scroll('id:lx-content', 800)
  await app.press('id:lx-last')
  expect(app.texts()).toContain('long-open|long-last')
  expect(app.shows('id:lx-confirm')).toBe(true)
})

test('modal: the open pass gives the first action the keyboard focus (macOS)', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  // The default initial focus is the first rendered action (the dismissive
  // Cancel); the keyboard focus makes Enter press it.
  await app.keyboard.press('enter')
  await app.waitFor('text:open|dismiss-action')
  await app.clock!.runFor(1000)
  await app.waitFor('id:mx', { state: 'gone' })
})

test('keyboard: Tab and Shift+Tab cycle inside the dialog (web)', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  expect(app.texts()).toContain('bg-focus:no')
  // Open focus is Cancel. One Tab reaches Reset; the next wraps to Cancel
  // (accessibility.md "Keyboard navigation") instead of leaving the dialog.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:open|dismiss-action')
  expect(app.texts()).toContain('bg-focus:no')
  await app.clock!.runFor(1000)
  await app.waitFor('id:mx', { state: 'gone' })

  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  // Shift+Tab from the first action wraps to the last (Reset). The event
  // log is one text row, so the second commit lengthens it.
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('enter')
  await app.waitUntil(() => app.texts().join('\n').includes('open|dismiss-action|open|confirm'))
  expect(app.texts()).toContain('bg-focus:no')
})

test('modal: the background never gains the keyboard focus while open (macOS)', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  expect(app.texts()).toContain('bg-focus:no')
  for (let i = 0; i < 8; i++)
    await app.keyboard.press('tab')
  // The native layer's focus scope: the background probe stays unfocused.
  expect(app.texts()).toContain('bg-focus:no')
})

test('focus return: closing a basic or full-screen dialog hands focus back to its trigger (web)', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  const reopen = async (trigger: string, surface: string) => {
    await app.clock!.runFor(40)
    await app.keyboard.press('enter')
    await app.waitFor(`id:${surface}`)
    expect(app.shows(`id:${trigger}`)).toBe(true)
  }
  // Escape
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  await app.keyboard.press('escape')
  await app.clock!.runFor(1000)
  await app.waitFor('id:mx', { state: 'gone' })
  await reopen('dx-open', 'mx')
  // Dismiss action
  await app.press('id:mx-dismiss')
  await app.clock!.runFor(1000)
  await app.waitFor('id:mx', { state: 'gone' })
  await reopen('dx-open', 'mx')
  // Scrim press
  await app.press('id:mx-scrim')
  await app.clock!.runFor(1000)
  await app.waitFor('id:mx', { state: 'gone' })
  await reopen('dx-open', 'mx')
  await app.keyboard.press('escape')
  await app.clock!.runFor(1000)
  await app.waitFor('id:mx', { state: 'gone' })
  // Full-screen Escape
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  await app.keyboard.press('escape')
  await app.clock!.runFor(1000)
  await app.waitFor('id:fx', { state: 'gone' })
  await reopen('dx-full-open', 'fx')
})
