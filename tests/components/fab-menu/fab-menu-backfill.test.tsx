/**
 * FAB menu — the three R22 backfilled capabilities, as their own contract:
 *
 * 1. SCROLLING (fab-menu/guidelines.md §Scrolling: "When window height is
 *    limited ... FAB menu items can scroll"; accessibility.md: "The close
 *    button should always be easy to access and unobstructed"). A short
 *    window caps the column at the room the Overlay reports above the anchor,
 *    a real Scroll carries the rows, and the close button — the anchor,
 *    outside the Scroll — keeps working while the rows are scrolled.
 * 2. THE WEB PRESENTATION (specs.md §Measurements: "On web, the FAB menu
 *    opens from the FAB, and inherits its states and specs from the baseline
 *    menu component"; accessibility.md §Labeling elements, Web: "The FAB's
 *    accessibility label should describe the menu that the FAB will open").
 *    On the web the panel is the baseline Menu, its open focus the first row,
 *    and the FAB keeps its FAB form; the other platforms keep the Expressive
 *    close button (the existing a11y/interaction suites).
 * 3. ANCHOR SIZES (guidelines.md §Adaptive layout: "The FAB menu can open
 *    from any sized FAB"; specs.md §Measurements: "The close button should
 *    always be 56dp"). The closed anchor takes the FAB family's size
 *    vocabulary; the open close button stays 56 in every case.
 *
 * Frames are the fixture's onLayout captions (the carousel/floating-toolbar
 * pattern). The web menu's 4dp gap is a DECISION recorded in the report, not
 * asserted (a declaration, AGENTS.md "never test the wiring").
 */

import { expect, open, test } from 'nsh/test'
import { fabMenuContentHeight } from '../../../src/components/fab-menu/geometry'

test('content height: rows plus the gaps between them, zero for an empty menu', () => {
  const height = 56
  const gap = 4
  expect(fabMenuContentHeight(0, height, gap)).toBe(0)
  expect(fabMenuContentHeight(1, height, gap)).toBe(56)
  expect(fabMenuContentHeight(3, height, gap)).toBe(176)
  expect(fabMenuContentHeight(6, height, gap)).toBe(356)
})

test('scrolling: a tall window fits the six-row column without a Scroll and reports its natural height', async () => {
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {}, height: 900 })
  await app.press('id:fm-six-fab')
  await app.waitFor('id:fm-six-menu')
  // The six rows (356dp) fit the room the Overlay reports: no clipping Scroll
  // wrapper is mounted.
  expect(app.shows('id:fm-six-scroll')).toBe(false)
  await app.waitUntil(() => {
    const caption = app.texts().find(t => t.startsWith('panel six:'))
    return caption != null && !caption.endsWith(': ')
  })
  const caption = app.texts().find(t => t.startsWith('panel six:'))!
  const panelHeight = Number(caption.match(/(\d+)x(\d+)/)![2])
  expect(panelHeight).toBe(356)
})

test('scrolling: a short window caps the column, the rows scroll, and the close button stays reachable', async () => {
  // The six-row row sits near the top of the fixture, so its anchor is inside
  // this 400dp window without a page scroll; the room above it (~253dp) is
  // shorter than the six-row content (6×56 + 5×4 = 356).
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {}, height: 400 })
  await app.press('id:fm-six-fab')
  await app.waitFor('id:fm-six-menu')
  await app.waitUntil(() => {
    const caption = app.texts().find(t => t.startsWith('panel six:'))
    return caption != null && !caption.endsWith(': ')
  })
  const caption = app.texts().find(t => t.startsWith('panel six:'))!
  const panelHeight = Number(caption.match(/(\d+)x(\d+)/)![2])
  expect(panelHeight).toBeGreaterThan(0)
  // Capped by the room above the anchor, NOT the full content.
  expect(panelHeight).toBeLessThan(356)
  // A real Scroll carries the rows (the scroll step only takes a scroll view).
  expect(app.shows('id:fm-six-scroll')).toBe(true)
  // Scrolling to the far end brings the last row into the viewport; it
  // reports its action and closes the menu.
  await app.scroll('id:fm-six-scroll', 100)
  await app.press('id:fm-six-item-f')
  await app.waitFor('text:Pick: f')
  await app.waitFor('id:fm-six-menu', { state: 'gone' })
  // Reopen and scroll back: the close button (the anchor, outside the
  // Scroll) is still reachable and closes the menu.
  await app.press('id:fm-six-fab')
  await app.waitFor('id:fm-six-menu')
  await app.scroll('id:fm-six-scroll', 100)
  await app.press('id:fm-six-fab')
  await app.waitFor('id:fm-six-menu', { state: 'gone' })
  expect(app.texts()).toContain('six open: false')
})

test('web: the baseline Menu presentation — the FAB keeps its form and the first row takes the focus', async () => {
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {}, platform: 'web' })
  // The open labeled FAB keeps its CLOSED frame on the web (the Expressive
  // platforms collapse it to the 56dp close button — the sizes test).
  const closedFrame = app.texts().find(t => t.startsWith('anchor primary:'))!
  expect(closedFrame).not.toBe('')
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  const openFrame = app.texts().find(t => t.startsWith('anchor primary:'))!
  expect(openFrame).toBe(closedFrame)
  // The panel is the baseline Menu: one menu, its three menuitem rows.
  expect(app.count('role:menu')).toBe(1)
  expect(app.count('role:menuitem')).toBe(3)
  // Escape dismisses through the Menu's anchored overlay.
  await app.keyboard.press('escape')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  expect(app.texts()).toContain('primary open: false')
  // The FAB is the baseline menu's trigger, not a close button: the caller's
  // menu label holds while open, and "Toggle menu" never appears.
  await app.press('id:fm-icons-fab')
  await app.waitFor('id:fm-icons-menu')
  expect(app.shows('id:fm-icons >> role:button[Create]')).toBe(true)
  expect(app.shows('id:fm-icons >> role:button[Toggle menu]')).toBe(false)
  // The baseline menus rule: the open pass focuses the FIRST ROW
  // (menus/accessibility.md §Focus), so Enter activates it — the Expressive
  // form focuses the close button instead (the a11y suite).
  await app.keyboard.press('enter')
  await app.waitFor('text:Pick: post')
  await app.waitFor('id:fm-icons-menu', { state: 'gone' })
})

test('web: the menu hugs its labels, and Down moves to the next item', async () => {
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {}, platform: 'web' })
  await app.press('id:fm-icons-fab')
  await app.waitFor('id:fm-icons-menu')
  await app.waitUntil(() => {
    const caption = app.texts().find(t => t.startsWith('panel icons:'))
    return caption != null && !caption.endsWith(': ')
  })
  const caption = app.texts().find(t => t.startsWith('panel icons:'))!
  const panelWidth = Number(caption.match(/(\d+)x(\d+)/)![1])
  // The baseline menu's floor is 112. "New story" does not fit there, so the
  // panel grows, and it stays inside the menu's 280 ceiling.
  expect(panelWidth).toBeGreaterThan(112)
  expect(panelWidth).toBeLessThanOrEqual(280)
  // Down leaves the first row; Enter activates the focused one (story), not
  // the disabled "Go live".
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:Pick: story')
  await app.waitFor('id:fm-icons-menu', { state: 'gone' })
})

test('sizes: the closed anchor takes the size vocabulary and the open close button stays 56', async () => {
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {} })
  await app.waitUntil(() =>
    [
      'small',
      'regular',
      'medium',
      'large',
      'labeled',
    ].every((id) => {
      const caption = app.texts().find(t => t.startsWith(`anchor size-${id}:`))
      return caption != null && !caption.endsWith(': ')
    }),
  )
  const frame = (id: string) => app.texts().find(t => t.startsWith(`anchor size-${id}:`))!
  // The hub's icon-only sizes: small 40, regular 56, medium 80, large 96.
  expect(frame('small')).toContain('40x40')
  expect(frame('regular')).toContain('56x56')
  expect(frame('medium')).toContain('80x80')
  expect(frame('large')).toContain('96x96')
  // The labeled medium hugs its 80dp height; the width comes from the label.
  expect(frame('labeled')).toContain('x80')
  expect(Number(frame('labeled').match(/(\d+)x(\d+)/)![1])).toBeGreaterThan(80)
  // Opening any size still lands the hub's one 56dp close button.
  for (const id of [
    'size-small',
    'size-medium',
    'size-large',
    'size-labeled',
  ]) {
    await app.press(`id:fm-${id}-fab`)
    await app.waitFor(`id:fm-${id}-menu`)
    // The open close button is 56×56 for every closed size (specs.md
    // §Measurements: "The close button should always be 56dp").
    await app.waitUntil(() => app.texts().includes(`anchor ${id}: 56x56`))
    await app.press(`id:fm-${id}-fab`)
    await app.waitFor(`id:fm-${id}-menu`, { state: 'gone' })
  }
})

test('web: Escape returns focus to the FAB and Tab leaves the menu closed', async () => {
  const app = await open('../../fixtures/fab-menu.tsx', { clock: {}, platform: 'web' })
  await app.press('id:fm-icons-fab')
  await app.waitFor('id:fm-icons-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:fm-icons-menu', { state: 'gone' })
  await app.keyboard.press('enter')
  await app.waitFor('id:fm-icons-menu')
  await app.keyboard.press('tab')
  await app.waitFor('id:fm-icons-menu', { state: 'gone' })
})
