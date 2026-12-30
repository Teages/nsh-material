/**
 * BottomSheet — the card's LAYOUT options on tests/fixtures/bottom-sheet-layout.tsx: the
 * skipped partial anchor, the pinned `header` / `footer` slots (fixed, and removed at runtime), the
 * non-scrolling body and the `maxHeight` cap, on the modal surface and on the standard dock. The
 * variants, the dismissal paths and the two-anchor state machine on the default card are ./bottom-sheet.test.tsx's.
 *
 * EVIDENCE BOUNDARY: `app.layout` and `measure()` read LAYOUT positions — the anchor is a
 * translate neither sees — so an anchor is read through the pinned dismissal rule (the
 * technique of ./bottom-sheet.test.tsx), and the slots through their frames relative to the
 * card's. Painted pixels stay with `tools/screenshots/`.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ModalBottomSheet.kt
 *   (`skipPartiallyExpanded`: "the sheet will always expand to the Expanded state and move to
 *   the Hidden state when hiding")
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility}.md
 */

import type { App, ViewLayout } from 'nsh/test'
import { expect, open, test } from 'nsh/test'
import { hasView, layoutNode } from '../../layout-query'

const FIXTURE = '../../fixtures/bottom-sheet-layout.tsx'
/** The standard dock's shrink-wrapped context (the knob-view layout). */
const SHRINKWRAP_FIXTURE = '../../fixtures/bottom-sheet-shrinkwrap.tsx'
/** The headless window (`open`'s default): its height is the cap's and the dock's reference. */
const WINDOW_HEIGHT = 844
/** The handle's block: the 32×4 pill inside its 22/22 wrapper. */
const HANDLE_BLOCK = 48
/** The fixture's docks' `peekHeight`: their collapsed anchor. */
const PEEK = 56
/** A fixture text row: 16pt type on a 24pt line. */
const ROW_HEIGHT = 24

/** The fixture's event log (`ev`), joined as it prints it. */
function events(app: App): string {
  return app.texts().find(text => text.includes('dismiss')) ?? 'no events'
}

/**
 * A view's layout frame; a missing one fails the test naming the id. Read from
 * the layout tree: 0.12 `app.layout` resolves only views that show where they
 * are drawn, and the partial sheet's footer is translated below the window.
 */
function frame(app: App, id: string): ViewLayout {
  const node = layoutNode(app, id)
  if (node === undefined)
    throw new Error(`no view matches id:${id}`)
  return {
    ...node.frame,
    hidden: node.hidden,
    clipped: node.clipped,
  }
}

test('skipPartiallyExpanded: a tall modal rests expanded — Escape, the handle, the scrim and a drag each dismiss it in one step', async () => {
  const app = await open(FIXTURE, { clock: {} })
  const settled = () => app.clock!.runFor(1500)
  const openSheet = async (id: string) => {
    await app.press(`id:dx-${id}`)
    await app.waitFor(`id:${id}`)
    await settled()
  }
  const closed = async (id: string) => {
    await app.waitFor(`id:${id}`, { state: 'gone' })
    await app.clock!.runFor(300)
  }
  // The premise, as a control: the SAME content with the house anchor has two — once raised to
  // its expanded rest (the handle's press), a request only collapses it and the next dismisses.
  await openSheet('tall')
  await app.press('id:tall-handle')
  await settled()
  await app.keyboard.press('escape')
  await settled()
  expect(app.shows('id:tall')).toBe(true)
  await app.keyboard.press('escape')
  await closed('tall')
  // Escape: no height to collapse through first.
  await openSheet('skip')
  await app.keyboard.press('escape')
  await closed('skip')
  // The handle: the hub's "… or close the sheet" arm, with nothing to cycle through.
  await openSheet('skip')
  await app.press('id:skip-handle')
  await closed('skip')
  // The scrim: pressed at its top corner, clear of the bottom-docked card.
  await openSheet('skip')
  await app.press('id:skip-scrim', {
    position: { x: 12, y: 12 },
  })
  await closed('skip')
  // A downward drag past the threshold: straight to hidden.
  await openSheet('skip')
  await app.drag('id:skip-handle', { y: 100 })
  await closed('skip')
  expect(events(app)).toBe('dismiss-tall|dismiss-skip|dismiss-skip|dismiss-skip|dismiss-skip')
  // An upward drag has nowhere to expand to: the one anchor settles back and nothing dismisses.
  await openSheet('skip')
  await app.drag('id:skip-handle', { y: -80 })
  await settled()
  expect(app.shows('id:skip')).toBe(true)
  expect(events(app)).toBe('dismiss-tall|dismiss-skip|dismiss-skip|dismiss-skip|dismiss-skip')
})

test('header and footer: pinned around the body inside the capped card, unmoved by the body\'s scroll; a drag on the header drags the sheet', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:dx-pinned')
  await app.waitFor('id:pin')
  await app.clock!.runFor(1500)
  const card = frame(app, 'pin')
  const header = frame(app, 'pin-header')
  const body = frame(app, 'pin-body')
  const footer = frame(app, 'pin-footer')
  // The house cap still holds the card: 80% of the window, under content taller than it.
  expect(Math.abs(card.height - WINDOW_HEIGHT * 0.8)).toBeLessThan(0.5)
  // Header above the body, footer below it, both mounted at their own height (a 24pt text
  // row: neither gives anything up), and the footer ending flush on the card's bottom edge
  // (this run has no bottom inset). The sheet rests at its partial anchor, so the footer is
  // below the fold until expanded; the layout tree still holds the whole card.
  expect(header.height).toBe(ROW_HEIGHT)
  expect(footer.height).toBe(ROW_HEIGHT)
  expect(body.height).toBe(card.height - HANDLE_BLOCK - ROW_HEIGHT * 2)
  expect(header.y + header.height).toBeLessThanOrEqual(body.y)
  expect(body.y + body.height).toBeLessThanOrEqual(footer.y)
  expect(Math.abs(footer.y + footer.height - (card.y + card.height))).toBeLessThan(0.5)
  expect(app.shows('id:pin-header')).toBe(true)
  expect(hasView(app, 'pin-footer')).toBe(true)
  // The body is what gives: its last row starts clipped…
  expect(frame(app, 'pin-last').clipped).toBe(true)
  // …and scrolling it brings that row into view…
  await app.scroll('id:pin-body', 300)
  expect(frame(app, 'pin-last').clipped).toBe(false)
  // …while neither pinned slot moves.
  expect(frame(app, 'pin-header')).toEqual(header)
  expect(frame(app, 'pin-footer')).toEqual(footer)
  // The header is part of the drag surface: the card's own pan takes a drag started on it.
  await app.drag('id:pin-header', { y: 100 })
  await app.waitFor('id:pin', { state: 'gone' })
  expect(events(app)).toBe('dismiss-pin')
})

test('the home indicator: the modal card ends flush above the surface\'s bottom inset, the body giving up the height', async () => {
  // An iPhone's home indicator: the surface's bottom safe-area inset.
  const app = await open(FIXTURE, {
    clock: {},
    safeArea: { bottom: 34 },
  })
  await app.press('id:dx-pinned')
  await app.waitFor('id:pin')
  await app.clock!.runFor(1500)
  const card = frame(app, 'pin')
  const footer = frame(app, 'pin-footer')
  // The card is no taller for the inset (the house cap still holds it)…
  expect(Math.abs(card.height - WINDOW_HEIGHT * 0.8)).toBeLessThan(0.5)
  // …its surface still reaches the bottom edge, and the footer ends one inset above it…
  expect(card.y + card.height).toBe(WINDOW_HEIGHT)
  expect(Math.abs(card.y + card.height - (footer.y + footer.height) - 34)).toBeLessThan(0.5)
  // …mounted and whole: the body is what gave up the inset's height.
  expect(footer.clipped).toBe(false)
  expect(hasView(app, 'pin-footer')).toBe(true)
})

test('maxHeight: caps the modal card from above, still docked to the bottom, and the body scrolls inside the cap', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:dx-capped')
  await app.waitFor('id:capped')
  await app.clock!.runFor(1500)
  const card = frame(app, 'capped')
  const body = frame(app, 'capped-body')
  // Under the house cap and under the content: the card is exactly the caller's height…
  expect(card.height).toBe(300)
  // …still at the bottom edge.
  expect(card.y + card.height).toBe(WINDOW_HEIGHT)
  // The handle keeps its block; the body takes the rest and scrolls inside it.
  expect(body.height).toBe(300 - HANDLE_BLOCK)
  expect(frame(app, 'capped-last').clipped).toBe(true)
  await app.scroll('id:capped-body', 700)
  expect(frame(app, 'capped-last').clipped).toBe(false)
})

test('scrollable={false}: the body is a plain view — no scroll view holds the content', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:dx-plain')
  await app.waitFor('id:plain')
  await app.clock!.runFor(1500)
  // The body is there with its content, capped like any card…
  expect(frame(app, 'plain').height).toBe(300)
  expect(frame(app, 'plain-body').height).toBe(300 - HANDLE_BLOCK)
  // …but nothing scrolls it: the step finds no scroll view in or around the body. (The pinned
  // and capped sheets' bodies, above, are the controls: there the same step scrolls.)
  await expect(app.scroll('id:plain-body', 300)).rejects.toMatchObject({ code: 'ERR_NSH_TEST_NOT_FOUND' })
  // Nor does any scroll view HOLD the content: the last row, past the body's box, is not on
  // screen at all (in a scrolling body it would be, clipped, within the scroll's reach).
  expect(app.layout('id:plain-last')).toBeNull()
})

test('standard dock: in a shrink-wrapped parent the anchored heights stay the requested points', async () => {
  const app = await open(SHRINKWRAP_FIXTURE, { clock: {} })
  // A percentage maxHeight resolved against the dock's own box used to fold
  // 104 -> 83 and 56 -> 45; the anchored frame must be the exact height asked.
  const tall = frame(app, 'sd-shrinkwrap')
  expect(tall.height).toBe(104)
  expect(frame(app, 'sd-shrinkwrap-handle').height).toBe(HANDLE_BLOCK)
  expect(frame(app, 'sd-shrinkwrap-short').height).toBe(PEEK)
  expect(frame(app, 'sd-shrinkwrap-short-handle').height).toBe(HANDLE_BLOCK)
  // The handle press expands to the whole natural height: handle + three rows.
  await app.press('label:Shrink-wrapped dock handle')
  await app.waitUntil(() => frame(app, 'sd-shrinkwrap').height > 104)
  expect(frame(app, 'sd-shrinkwrap').height).toBe(HANDLE_BLOCK + ROW_HEIGHT * 3)
})

test('standard dock: the pinned slots count toward the expanded height, and a fixed body never scrolls', async () => {
  const app = await open(FIXTURE, { clock: {} })
  const expand = async (label: string, id: string) => {
    await app.press(`label:${label}`)
    // The dock's height is the anchor observable: PEEK while collapsed, taller once expanded.
    await app.waitUntil(() => frame(app, id).height > PEEK)
  }
  // Collapsed at the peek, the footer is under the fold.
  expect(app.shows('id:sd-pinned-footer')).toBe(false)
  await expand('Pinned dock handle', 'sd-pinned')
  const dock = frame(app, 'sd-pinned')
  const header = frame(app, 'sd-pinned-header')
  const body = frame(app, 'sd-pinned-body')
  const footer = frame(app, 'sd-pinned-footer')
  // Expanded, the dock is tall enough for all of it — the handle, the header, the whole body
  // (a row, a 120pt spacer and a row) and the footer — in that order, nothing clipped.
  expect(dock.height).toBe(HANDLE_BLOCK + ROW_HEIGHT + (ROW_HEIGHT * 2 + 120) + ROW_HEIGHT)
  expect(header.height).toBe(ROW_HEIGHT)
  expect(footer.height).toBe(ROW_HEIGHT)
  expect(body.height).toBe(ROW_HEIGHT * 2 + 120)
  expect(header.y + header.height).toBeLessThanOrEqual(body.y)
  expect(body.y + body.height).toBeLessThanOrEqual(footer.y)
  expect(footer.y + footer.height).toBeLessThanOrEqual(dock.y + dock.height + 0.5)
  for (const id of ['sd-pinned-header', 'sd-pinned-tail', 'sd-pinned-footer'])
    expect(frame(app, id).clipped).toBe(false)
  // The fixed-body dock, collapsed: its content overflows the peek (a scrolling body would have
  // a range to scroll here)…
  expect(frame(app, 'sd-plain').height).toBe(PEEK)
  expect(frame(app, 'sd-plain-first').clipped).toBe(true)
  // …but its body is a plain view: the step finds no scroll view to scroll.
  await expect(app.scroll('id:sd-plain-body', 100)).rejects.toMatchObject({ code: 'ERR_NSH_TEST_NOT_FOUND' })
  // It expands the same way as any dock, to the whole body…
  await expand('Fixed dock handle', 'sd-plain')
  expect(frame(app, 'sd-plain-tail').clipped).toBe(false)
  // …and still nothing scrolls it.
  await expect(app.scroll('id:sd-plain-body', 100)).rejects.toMatchObject({ code: 'ERR_NSH_TEST_NOT_FOUND' })
})

test('standard dock: a pinned slot removed at runtime stops counting toward the expanded height, and counts again when it returns', async () => {
  const app = await open(FIXTURE, { clock: {} })
  const height = () => app.layout('id:sd-live')?.height
  await app.press('label:Live slots handle')
  // The dock's height is the anchor observable: taller than the peek once expanded.
  await app.waitUntil(() => height()! > PEEK)
  // Expanded with both slots: the handle, the header, the whole body (a row, a 120pt spacer and a
  // row) and the footer.
  const body = ROW_HEIGHT * 2 + 120
  expect(height()).toBe(HANDLE_BLOCK + ROW_HEIGHT * 2 + body)
  // The header leaves: its measuring view goes with it, and so does its block — nothing keeps the
  // height it last had.
  await app.press('id:dx-live-header')
  await app.waitFor('id:sd-live-title', { state: 'gone' })
  await app.waitUntil(() => height() === HANDLE_BLOCK + ROW_HEIGHT + body)
  expect(app.shows('id:sd-live-actions')).toBe(true)
  // The footer leaves too: the handle and the body are all that is left.
  await app.press('id:dx-live-footer')
  await app.waitFor('id:sd-live-actions', { state: 'gone' })
  await app.waitUntil(() => height() === HANDLE_BLOCK + body)
  // Both return, and the dock is whole again.
  await app.press('id:dx-live-header')
  await app.press('id:dx-live-footer')
  await app.waitFor('id:sd-live-title')
  await app.waitFor('id:sd-live-actions')
  await app.waitUntil(() => height() === HANDLE_BLOCK + ROW_HEIGHT * 2 + body)
  // The body fits the whole dock, nothing clipped.
  expect(frame(app, 'sd-live-tail').clipped).toBe(false)
})
