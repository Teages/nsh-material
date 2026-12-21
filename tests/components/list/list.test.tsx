/**
 * List — what a declaration cannot answer and the playground cannot hold.
 *
 * The container/content colors, the state-layer rows, the typescale columns,
 * the expressive shape ladder and the geometry rows are DECLARED in
 * `./tokens.ts` and resolve through the token core
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`,
 * `token-node.test.tsx`); the row ADDRESSES are guarded once, globally, by
 * `tests/foundation/token-naming.test.tsx`, which already enumerates every
 * `comp.list.*` leaf (the former per-family inventories here were that same
 * list). So nothing here replays `comp.list.* → md.sys.* → #hex`, and the
 * theme-override contract lives with the token core too.
 *
 * What is left is what neither a declaration nor the playground can answer: the
 * one/two/three-line derivation and the focus-indicator resolver (pure), the
 * roving keyboard walk from the first Tab, the caller-owned long-press
 * selection MODE, and the swipe mechanism on rows the caller drives (a
 * non-pressable row, the `offsetRef` reader, the freeze toggle). The prop
 * combinations — press routing, the selection model, the disabled gate, the
 * multi-action row, the swipe direction gate with its visible alternative, the
 * composed accessible name and the expand group — are
 * `./list-playground.test.tsx`'s. Painted pixels are `tools/screenshots/`'s to show,
 * not asserted.
 *
 * The swipe's dismissal REPORT is the settle's own rule (./swipe-settle.ts), driven here with a
 * hand-resolved spring: the drag harness settles every step, so a spring stopped mid-flight by a
 * newer settle is not a screen it can hold.
 */

import type { ListTokenContract } from '../../../src/components/list/tokens'
import type { SwipeDismissDirection } from '../../../src/components/list/types'

import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { listFocusIndicator, listItemLines } from '../../../src/components/list'
import { createSwipeSettle } from '../../../src/components/list/swipe-settle'
import { LIST_TOKEN_NAME, LIST_TOKENS } from '../../../src/components/list/tokens'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('selection containers: a single-select list is a named radiogroup, a multi-select one a named group', async () => {
  // The container name needs a platform whose `radiogroup` keeps its rows
  // (web here; iOS is the documented platform limit).
  const app = await open('../../fixtures/list.tsx', { clock: {}, platform: 'web' })
  // hub accessibility §Platform-specific labels: the container label
  // "describes the type of selection". The accessibility label is an
  // accessibility-only prop, so the playground carries no knob for it; the
  // rows' roles and their press path are `./list-playground.test.tsx`'s.
  expect(app.count('role:radiogroup[Choose a plan]')).toBe(1)
  expect(app.count('role:group[Choose extras]')).toBe(1)
})

test('selection: a row without a press gets no radio role and no Tab stop', async () => {
  const app = await open('../../fixtures/list-selection.tsx', { clock: {}, platform: 'macos' })
  // The row has no activation handler, so it must not advertise a radio it cannot activate.
  expect(app.accessibility('id:sel-nopress')?.role).toBeUndefined()
  // Tab skips it and lands on the next pressable control.
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: after')
})

test('swipe background: content sits on the reveal side and centers vertically', async () => {
  const app = await open('../../fixtures/list.tsx', { clock: {}, platform: 'web' })
  const tokens = componentTokenTree(LIST_TOKENS, BASE, LIST_TOKEN_NAME)
  // Default direction 'either' reveals the end side (right) on a leftward swipe.
  const endRow = app.layout('id:sw-alpha')!
  const endBg = app.layout('id:sw-bg-alpha')!
  expect(Math.abs(endBg.x + endBg.width - (endRow.x + endRow.width - tokens.listItem.trailingSpace()))).toBeLessThan(1)
  expect(Math.abs(endBg.y + endBg.height / 2 - (endRow.y + endRow.height / 2))).toBeLessThan(1)
  // startToEnd anchors the background to the leading side (left).
  const startRow = app.layout('id:sw-locked')!
  const startBg = app.layout('id:sw-bg-locked')!
  expect(Math.abs(startBg.x - (startRow.x + tokens.listItem.leadingSpace()))).toBeLessThan(1)
  expect(Math.abs(startBg.y + startBg.height / 2 - (startRow.y + startRow.height / 2))).toBeLessThan(1)
})

test('swipe: a slow horizontal drag below the pan threshold cancels the row long press and press', async () => {
  const app = await open('../../fixtures/list-swipe-press.tsx', { clock: {}, platform: 'web' })
  // A short horizontal move (under the 10pt pan gate) held past the 500ms long-press delay:
  // the swipe already began, so neither onLongPress nor onPress fires.
  await app.dragAndHold('id:sp-row', { x: -6 }, { hold: 0 })
  await app.wait(600)
  await app.drop()
  await app.clock!.runFor(800)
  expect(app.texts()).toContain('log: none')
  // A stationary long press still reports after the gesture ended.
  await app.longPress('id:sp-row')
  expect(app.texts()).toContain('log: longpress')
})

test('keyboard: one Tab stop, arrows walk the rows, wrap and skip disabled ones', async () => {
  const app = await open('../../fixtures/list.tsx', { clock: {}, platform: 'macos' })
  // The roving list is the fixture's first pressable group: Tab reaches ONE
  // row, then the arrows move (hub §Keyboard navigation "Down and right arrow
  // keys Moves to the next element in the list; if the focused element is the
  // last in the list, it wraps back to the top of the list").
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: roam1')
  // Down skips the disabled middle row.
  await app.keyboard.press('down')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: roam3')
  // Down at the last row wraps to the first.
  await app.keyboard.press('down')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: roam1')
  // Up wraps backwards, skipping the disabled row again.
  await app.keyboard.press('up')
  await app.keyboard.press('space')
  await app.waitFor('text:picked: roam3')
})

test('lines: the row type follows the filled text slots (androidx ListItemType)', () => {
  // The SLOT combination picks the row type; which height row a type reads is
  // a comp declaration (`list-item.<n>-line.container.height`), so it is not
  // re-asserted here.
  expect(listItemLines({})).toBe(1)
  expect(listItemLines({ supporting: 's' })).toBe(2)
  expect(listItemLines({ overline: 'o' })).toBe(2)
  expect(listItemLines({ overline: 'o', supporting: 's' })).toBe(3)
})

test('long-press: enters the selection mode with the row selected; taps toggle; emptying or the toolbar action exits', async () => {
  const app = await open('../../fixtures/list.tsx', { clock: {} })
  const mode = () => app.texts().find(t => t.startsWith('mode: '))!
  // at rest the mode is off and a plain tap is NOT a selection
  expect(mode()).toBe('mode: off · picked: none · tapped: none')
  await app.press('id:lp-mail')
  expect(mode()).toBe('mode: off · picked: none · tapped: Mail row')
  // the long press selects the row AND enters the mode (hub
  // interaction/selection.md); the press handler does not follow
  await app.longPress('id:lp-mail')
  await app.waitUntil(() => mode().startsWith('mode: on'))
  expect(mode()).toContain('picked: mail')
  // in the mode, taps toggle additional rows (the exit control appears)
  await app.press('id:lp-star')
  expect(mode()).toContain('picked: mail, star')
  await app.press('id:lp-star')
  expect(mode()).toContain('picked: mail')
  // unselecting everything exits the mode
  await app.press('id:lp-mail')
  await app.waitUntil(() => mode().startsWith('mode: off'))
  expect(mode()).toContain('picked: none')
  // the toolbar action exits too
  await app.longPress('id:lp-phone')
  await app.waitUntil(() => mode().startsWith('mode: on'))
  await app.press('id:mode-exit')
  await app.waitUntil(() => mode().startsWith('mode: off'))
  expect(mode()).toContain('picked: none')
})

test('swipe probe: a non-pressable row dismisses (mechanism isolation)', async () => {
  const app = await open('../../fixtures/list.tsx', { clock: {} })
  await app.drag('id:sw-naked', { x: -300 })
  await app.waitUntil(() => app.texts().some(t => t.includes('dismissed: naked')))
}, 15000)

test('swipe: a leftward drag dismisses the row; the blocked direction springs back (the row stays pressable at rest)', async () => {
  const app = await open('../../fixtures/list.tsx', { clock: {} })
  // positive control: the row is alive and hit-testable before anything
  await app.press('id:sw-row-bravo')
  expect(app.texts()).toContain('taps(bravo): 1')
  // the direction-gated row (startToEnd) blocks the same leftward drag:
  // no dismissal, and the press proves the row SPRANG BACK to rest — a
  // row still displaced off its frame is not hit-testable
  await app.drag('id:sw-locked', { x: -300 })
  await app.press('id:sw-row-locked')
  expect(app.texts()).toContain('taps(locked): 1')
  expect(app.texts()).toContain('dismissed: none · 0 dismissed · 4 left')
  // the drag harness always carries fling-level velocity, so the projected
  // settle crosses the 56dp threshold: the row flies off and the caller
  // removes it — the
  // dismiss counter is strictly per-event. ENGINE FINDING (observed, not
  // worked around here): after an Each-row removal, subsequent synthetic
  // presses in the demo stop landing — so the dismissal is this test's
  // LAST interaction.
  await app.drag('id:sw-alpha', { x: -300 })
  await app.waitUntil(() =>
    app.texts().includes('dismissed: alpha endToStart · 1 dismissed · 3 left'),
  )
  expect(app.texts()).toContain('dismissed: alpha endToStart · 1 dismissed · 3 left')
  expect(app.shows('id:sw-row-alpha')).toBe(false)
}, 20000)

test('swipe disabled contract: a frozen row never claims a FULL swipe — the row stays, the counter stays 0, and the offsetRef reader reports 0', async () => {
  // EVIDENCE BOUNDARY: the settle spring runs to completion inside a
  // drag step (a step waits for the app to go quiet, and headless timers
  // do not interleave with a step), so mid-flight displacement is NOT
  // deterministically observable headlessly. What IS deterministic — and
  // asserted here — is the final state after a FULL swipe past the 56dp
  // threshold against a frozen row: the binding guard must have denied
  // the gesture entirely. The reader values come from the component's
  // own offsetRef diagnostic (the UI-thread animated value).
  const app = await open('../../fixtures/list.tsx', { clock: {} })
  // positive control for the reader channel itself: at rest every row
  // reports 0 through its offsetRef
  await app.press('id:sw-read')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('read: ') && t.includes('naked=0')),
  )
  // freeze alpha, then the FULL swipe past the threshold: no dismissal,
  // the row is still mounted (exactly once), the onDismiss counter did
  // not move, and the row's engine value is 0 (never displaced)
  await app.press('id:sw-freeze')
  await app.waitFor('text:Frozen: alpha')
  await app.drag('id:sw-alpha', { x: -300 })
  await app.press('id:sw-read')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('read: ') && t.includes('alpha=0')),
  )
  expect(app.texts()).toContain('dismissed: none · 0 dismissed · 4 left')
  expect(app.shows('id:sw-row-alpha')).toBe(true)
  expect(app.count('id:sw-row-alpha')).toBe(1)
  // the row is functional again the moment it is unfrozen: the same FULL
  // swipe dismisses it exactly once (the counter never double-fires)
  await app.press('id:sw-freeze')
  await app.waitFor('text:Freeze: alpha')
  await app.drag('id:sw-alpha', { x: -300 })
  await app.waitUntil(() =>
    app.texts().includes('dismissed: alpha endToStart · 1 dismissed · 3 left'),
  )
  expect(app.shows('id:sw-row-alpha')).toBe(false)
}, 30000)

test('focus indicator: the hub rows draw the 3dp ring 3dp inside the row; assigned thickness/offset wire the nsh outline channel; a null row draws none', () => {
  // The rows resolve the sys focus indicator (3dp thick); the list row names
  // `focus-indicator.inner-offset`, so the ring is drawn inside the row frame.
  const tree = componentTokenTree(LIST_TOKENS, BASE, LIST_TOKEN_NAME)
  expect(listFocusIndicator(tree)).toEqual({
    outlineWidth: 3,
    outlineOffset: -3,
    outlineColor: tree.focus.indicator.color(),
    outlineStyle: 'solid',
  })

  // A theme assignment at the published rows is CONSUMED: nsh's outline is the
  // native channel for a focus ring (a borderWidth would replace the row's
  // own frame).
  const stub = {
    focus: {
      indicator: {
        thickness: () => 4,
        outline: {
          offset: () => 1,
        },
        color: () => '#625b71',
      },
    },
  } as ComponentTokenTree<ListTokenContract>
  expect(listFocusIndicator(stub)).toEqual({
    outlineWidth: 4,
    outlineOffset: 1,
    outlineColor: '#625b71',
    outlineStyle: 'solid',
  })

  // A theme nulls a row to switch the ring off: nothing is drawn in its place.
  const off = {
    focus: {
      indicator: {
        thickness: () => null,
        outline: {
          offset: () => 1,
        },
        color: () => '#625b71',
      },
    },
  } as ComponentTokenTree<ListTokenContract>
  expect(listFocusIndicator(off)).toEqual({})
})

test('swipe settle: only the fly-off spring that LANDS reports the dismissal — one stopped on the way reports nothing, and a newer same-side settle keeps its own report', async () => {
  // The spring is the engine's promise, resolved by hand as it reports: `{ finished: true }` when
  // a spring lands, `{ finished: false }` when something stopped it.
  const flights: ((result: { finished: boolean }) => void)[] = []
  const launches: [to: number, velocity: number][] = []
  const reports: SwipeDismissDirection[] = []
  const settle = createSwipeSettle(
    {
      onDismiss: direction => reports.push(direction),
    },
    (to, velocity) => {
      launches.push([to, velocity])
      return new Promise(resolve => flights.push(resolve))
    },
  )
  /** The engine reports the oldest spring in flight; the turn lets its settle read the result. */
  const reported = async (finished: boolean) => {
    flights.shift()!({ finished })
    await Promise.resolve()
  }
  // A fly-off that lands reports its side, once, and the settle is over.
  settle.settle(-400, 600)
  expect(settle.isSettling()).toBe(true)
  await reported(true)
  expect(reports).toEqual(['endToStart'])
  expect(settle.isSettling()).toBe(false)
  // The return home is a settle too (it holds a new claim while it runs) but never reports.
  settle.settle(0, 0)
  expect(settle.isSettling()).toBe(true)
  await reported(true)
  expect(reports).toEqual(['endToStart'])
  // A fly-off stopped on the way — the engine's `{ finished: false }` — reports nothing.
  settle.settle(400, 0)
  await reported(false)
  expect(reports).toEqual(['endToStart'])
  expect(settle.isSettling()).toBe(false)
  // A newer settle of the SAME side takes over: the stopped spring's late `{ finished: false }`
  // neither reports nor retires the newer one, which reports once when it lands.
  settle.settle(-400, 0)
  settle.settle(-400, 0)
  await reported(false)
  expect(reports).toEqual(['endToStart'])
  expect(settle.isSettling()).toBe(true)
  await reported(true)
  expect(reports).toEqual(['endToStart', 'endToStart'])
  expect(settle.isSettling()).toBe(false)
  // A landing at rest retires the settle in flight: its late `{ finished: true }` is inert.
  settle.settle(-400, 0)
  settle.reset()
  await reported(true)
  expect(reports).toEqual(['endToStart', 'endToStart'])
  expect(settle.isSettling()).toBe(false)
  // Every settle launched its spring with the target and velocity it was given.
  expect(launches).toEqual([
    [-400, 600],
    [0, 0],
    [400, 0],
    [-400, 0],
    [-400, 0],
    [-400, 0],
  ])
})
