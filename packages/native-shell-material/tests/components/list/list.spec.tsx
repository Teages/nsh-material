/**
 * List — what renders, what a press does, and the list-item derivations.
 *
 * The container/content colors, the state-layer rows, the typescale columns,
 * the expressive shape ladder and the geometry rows are DECLARED in
 * `./tokens.ts` and resolve through the token core
 * (`tests/foundation/component-tokens.spec.tsx`, `material-theme.spec.tsx`,
 * `token-node.spec.tsx`); the row ADDRESSES are guarded once, globally, by
 * `tests/foundation/token-naming.spec.tsx`, which already enumerates every
 * `comp.list.*` leaf (the former per-family inventories here were that same
 * list). So nothing here replays `comp.list.* → md.sys.* → #hex`, and the
 * theme-override contract lives with the token core too. What is left is this
 * family's behavior: the press report with an ENABLED positive control before
 * any disabled assertion (false-pass guard), the disabled rejection, the
 * one/two/three-line derivation, the additive slots (overline, trailing text,
 * icon names, segmented variant), the `expand` group, the long-press selection
 * mode, swipe-to-dismiss with its disabled contract, and the focus-outline
 * channel. Painted pixels stay with `tools/catalog-visual.mts`.
 */

import type { ListTokenContract } from '../../../src/components/list/tokens'

import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { listFocusIndicator, listItemLines } from '../../../src/components/list'
import { LIST_TOKEN_NAME, LIST_TOKENS } from '../../../src/components/list/tokens'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('presses: an ENABLED row reports through onPress before anything else is asserted (false-pass guard)', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
  await app.press('id:li-a')
  expect(app.texts()).toContain('picked: alpha')
  // the selection follows the press (li-b started selected)
  expect(app.texts()).toContain('sel: a')
  await app.press('id:li-c')
  expect(app.texts()).toContain('picked: charlie')
  expect(app.texts()).toContain('sel: a')
})

test('disabled: the enabled control reports first, disabled rows reject presses', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
  // positive control: an enabled row of the SAME list reports
  await app.press('id:li-live')
  expect(app.texts()).toContain('picked: live')
  // the disabled rows are inert
  expect(app.enabled('id:li-frozen')).toBe(false)
  await expect(() => app.press('id:li-frozen')).rejects.toThrow()
  expect(app.texts()).toContain('picked: live')
  expect(app.enabled('id:li-kept')).toBe(false)
  await expect(() => app.press('id:li-kept')).rejects.toThrow()
  expect(app.texts()).toContain('picked: live')
})

/* ─── the backfilled rows: selection, multi-action, roving, baseline ─── */

test('selection: single-select rows are radios, multi-select rows checkboxes, in named containers', async () => {
  // The container name needs a platform whose `radiogroup` keeps its rows
  // (web here; iOS is the documented platform limit).
  const app = await open('./tests/fixtures/list.tsx', { clock: {}, platform: 'web' })
  // hub accessibility §Platform-specific labels: "Single-select lists … Role:
  // List item: Radio button" / "Multi-select lists … Role: List item:
  // Checkbox", and the container label "describes the type of selection".
  expect(app.count('role:radiogroup[Choose a plan]')).toBe(1)
  expect(app.count('id:ls-single >> role:radio[Basic]')).toBe(1)
  expect(app.count('id:ls-single >> role:checkbox')).toBe(0)
  expect(app.count('role:group[Choose extras]')).toBe(1)
  expect(app.count('id:ls-multi >> role:checkbox[Extra cheese]')).toBe(1)
  expect(app.count('id:ls-multi >> role:radio')).toBe(0)
  // Selection still runs through the row's own press (the family's controlled
  // convention); a press selects.
  await app.press('id:ls-single-pro')
  await app.waitFor('text:plan: pro')
  await app.press('id:ls-multi-olives')
  await app.waitFor('text:extras: 2')
})

test('baseline: the baseline variant keeps the selection model and the rows interactive', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {}, platform: 'web' })
  // The baseline set (hub specs §Variants "Baseline list items have square
  // corners and standard colors") resolves the baseline token rows; the row's
  // corner VALUE is a declaration (token core), so this test pins what the
  // variant must not change: the roles and the press path.
  expect(app.count('role:radiogroup[Choose a size]')).toBe(1)
  expect(app.count('id:ls-baseline >> role:radio[Small]')).toBe(1)
  await app.press('id:ls-baseline-s')
  await app.waitFor('text:size: s')
})

test('multi-action: the primary action and each labelled trailing action are separate elements', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {}, platform: 'web' })
  // hub accessibility §Multi-action lists: "The list item as a whole isn't
  // selectable; only the individual actions are." The container leaves the
  // tree; the primary action and the three actions are their own buttons.
  expect(app.count('id:ma >> role:button[Quarterly report, Draft · 2 MB]')).toBe(1)
  expect(app.count('role:button[Archive report]')).toBe(1)
  expect(app.count('role:button[Delete report]')).toBe(1)
  expect(app.count('role:button[Share report]')).toBe(1)
  // Each action reports its own handler …
  await app.press('role:button[Archive report]')
  await app.waitFor('text:picked: archive')
  // … the primary action its own …
  await app.press('id:ma >> role:button[Quarterly report, Draft · 2 MB]')
  await app.waitFor('text:picked: primary')
  // … and the disabled one refuses.
  expect(app.enabled('role:button[Share report]')).toBe(false)
  await expect(() => app.press('role:button[Share report]')).rejects.toThrow()
})

test('swipe alternative: the visible action fires what the swipe hides', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {}, platform: 'web' })
  // hub accessibility §Swipe: "List items that can be swiped should include
  // alternative ways to access hidden actions, such as a more icon." The
  // swiping row mirrors its hidden action as a visible labelled button.
  await app.press('role:button[Delete report]')
  await app.waitFor('text:picked: delete')
  // The swipe itself still dismisses the row (the gesture is unchanged).
  await app.drag('id:ma-swipe', { x: -260, y: 0 })
  await app.waitFor('text:picked: swipe-archive')
})

test('keyboard: one Tab stop, arrows walk the rows, wrap and skip disabled ones', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {}, platform: 'macos' })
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

test('naming: a row is ONE element named by its visible text (label + supporting)', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
  // accessibility.md §Labeling elements: "The accessibility label for a list
  // item is typically the same as the label text and supporting text." The
  // row is one element, so the row's name is the whole visible text — the
  // supporting line (and the overline / trailing meta, in reading order) is
  // no longer dropped.
  expect(app.count('role:button[Bravo, Two-line supporting, 9:41]')).toBe(1)
  expect(app.count('role:button[Over, Charlie, Three-line supporting]')).toBe(1)
  expect(app.count('role:button[Alpha]')).toBe(1)
})

test('additive slots: overline, trailing text and icon names render; segmented rows mount', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
  // the three-line row renders all three text rows (overline + headline +
  // supporting); the trailing text and icon-name slots mount
  expect(app.texts()).toContain('Over')
  expect(app.texts()).toContain('Charlie')
  expect(app.texts()).toContain('Three-line supporting')
  expect(app.texts()).toContain('9:41')
  // the segmented variant + its non-pressable rows render
  expect(app.texts()).toContain('Segment A')
  expect(app.texts()).toContain('Segment B')
  expect(app.texts()).toContain('ALT')
})

test('expand: the group toggles the folder and its rows report', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
  // closed at rest: no child rows, the caption tracks the state
  expect(app.texts()).toContain('expand: closed')
  expect(app.shows('id:lx-docs')).toBe(false)
  // pressing the header reveals the children (positive control: the child
  // press reports, so the revealed rows are the real ones)
  await app.press('id:lx-head')
  await app.waitUntil(() => app.texts().includes('expand: open'))
  expect(app.shows('id:lx-docs')).toBe(true)
  expect(app.shows('id:lx-movies')).toBe(true)
  await app.press('id:lx-docs')
  expect(app.texts()).toContain('picked: docs')
  // collapse: the children leave the tree
  await app.press('id:lx-head')
  await app.waitUntil(() => !app.texts().includes('expand: open'))
  expect(app.shows('id:lx-movies')).toBe(false)
})

test('long-press: enters the selection mode with the row selected; taps toggle; emptying or the toolbar action exits', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
  await app.drag('id:sw-naked', { x: -300 })
  await app.waitUntil(() => app.texts().some(t => t.includes('dismissed: naked')))
}, 15000)

test('swipe: a leftward drag dismisses the row; the blocked direction springs back (the row stays pressable at rest)', async () => {
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/list.tsx', { clock: {} })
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
