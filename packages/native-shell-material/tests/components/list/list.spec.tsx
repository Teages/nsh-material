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

test('focus indicator: the unpublished sys values draw no ring; assigned thickness/offset wire the nsh outline channel', () => {
  // Defaults are the hub's sys references, whose numeric values are absent
  // from both pinned snapshots (sys.json focusIndicator note): the resolver
  // produces no outline and the focus state layer stays the cue.
  expect(listFocusIndicator(componentTokenTree(LIST_TOKENS, BASE, LIST_TOKEN_NAME))).toEqual({})

  // A theme assignment at the published rows is CONSUMED: nsh's outline is the
  // native channel for a line OUTSIDE the row frame (a borderWidth would
  // replace it), so the ring never eats the row's own container.
  const stub = {
    focus: {
      indicator: {
        thickness: () => 3,
        outline: {
          offset: () => 2,
        },
        color: () => '#625b71',
      },
    },
  } as ComponentTokenTree<ListTokenContract>
  expect(listFocusIndicator(stub)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: '#625b71',
    outlineStyle: 'solid',
  })
})
