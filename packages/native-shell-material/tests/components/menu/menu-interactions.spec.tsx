/**
 * Menu — the interaction half of the suite: the open/press/close cycle with an
 * ENABLED positive control first, the dismissal paths (outside press — the
 * in-place catcher and the anchored Overlay's onPressOutside — Escape, item
 * press; the caller owns open), both align values, disabled gating with
 * selection moving between rows, and the trailing-slot + divider anatomy.
 *
 * The md.comp.menu.* rows — the panel fill, the selected fill, the per-state
 * layers and the label/trailing typescales — are DECLARED in `./tokens.ts`, so
 * nothing here replays `comp.menu.* → md.sys.* → #hex` or a typeStyle call:
 * resolution and overrides are the token core's
 * (`tests/foundation/component-tokens.spec.tsx`) and the row addresses are
 * guarded by `tests/foundation/token-naming.spec.tsx`. Panel geometry (the
 * anchoring, the upward hang) stays with `tools/catalog-visual.mts`.
 */

import type { MenuTokenContract } from '../../../src/components/menu/tokens'
import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { filterMenuOptions, menuFocusIndicator, menuMaxHeight } from '../../../src/components/menu'
import { MENU_TOKEN_NAME, MENU_TOKENS } from '../../../src/components/menu/tokens'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('presses: an enabled item reports and closes before anything else is asserted', async () => {
  const app = await open('./tests/fixtures/menu.tsx', { clock: {} })
  expect(app.shows('id:mx-sort')).toBe(false)
  // Open → the panel and its rows show.
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  await app.waitFor('text:List view')
  // Positive control first (checkbox false-pass precedent): an ENABLED
  // row reports through its own handler and closes the menu (the demo
  // closes it in the handler — the caller owns open; NO dismiss event).
  await app.press('id:mx-sort-list')
  expect(app.texts()).toContain('open|list')
  expect(app.texts()).toContain('Picked: List view')
  await app.waitFor('id:mx-sort', { state: 'gone' })
  // The mount cycle replays: open again, the rows are back.
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  expect(app.shows('id:mx-sort-grid')).toBe(true)
})

test('dismissal: the catcher tap and Escape both take the onDismiss path', async () => {
  const app = await open('./tests/fixtures/menu.tsx', { clock: {} })
  // Outside press (the invisible catcher 64pt beyond the anchor — hub
  // a11y: "Tapping … outside of the menu" closes it):
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  await app.press('id:mx-sort-catch')
  expect(app.texts()).toContain('open|dismiss')
  await app.waitFor('id:mx-sort', { state: 'gone' })
  // Escape (the when:"always" keymap binding while open; Keyboard.dismiss
  // runs first — no crash):
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  await app.keyboard.press('escape')
  expect(app.texts()).toContain('open|dismiss|open|dismiss')
  await app.waitFor('id:mx-sort', { state: 'gone' })
})

test('anchored mode: an outside press dismisses and goes through to what it hit', async () => {
  const app = await open('./tests/fixtures/menu.tsx', { clock: {} })
  // The anchor mounts the panel through the native Overlay — in front of
  // all other content (unreadable headlessly; the CDP probe owns paint
  // order), so the dismiss contract is what a span can see: the outside
  // press (anywhere in the window, not the ±64 catcher) takes the
  // onDismiss path AND, on the desktops, continues to the button it
  // landed on (nsh-base Popover's semantics; the two events' order is
  // the engine's dispatch detail, not the contract).
  await app.press('id:dx-anchored-open')
  await app.waitFor('id:mx-anchored')
  // Escape closes through the Overlay's onCancel (the engine routes Escape
  // and the Android back button to the TOP overlay — back closes the menu
  // before it navigates under it).
  await app.keyboard.press('escape')
  await app.waitFor('id:mx-anchored', { state: 'gone' })
  expect(app.texts()).toContain('open-anchored|dismiss-anchored')
  // Re-open: the outside press (anywhere in the window, not the ±64
  // catcher) takes the onDismiss path AND, on the desktops, continues to
  // the button it landed on (nsh-base Popover's semantics; the two
  // events' order is the engine's dispatch detail, not the contract).
  await app.press('id:dx-anchored-open')
  await app.waitFor('id:mx-anchored')
  await app.press('id:dx-outside')
  const events = app.texts().find(t => t.includes('open-anchored')) ?? ''
  expect(events).toContain('open-anchored')
  expect(events).toContain('dismiss-anchored')
  expect(events).toContain('outside')
  await app.waitFor('id:mx-anchored', { state: 'gone' })
})

test('align top: the panel opens above the trigger and its rows report', async () => {
  const app = await open('./tests/fixtures/menu.tsx', { clock: {} })
  // The choice trigger sits well below the scroll content origin (the
  // SCROLL-CLIP rule) so the upward-hanging panel shows headlessly.
  await app.press('id:dx-choice-open')
  await app.waitFor('id:mx-choice')
  await app.waitFor('text:Choice A')
  // Geometry (the hang itself) is unreadable headlessly — presence +
  // reporting here; the CDP probe owns layout. The trailingIcon element
  // row reports like any other.
  await app.press('id:mx-choice-b')
  expect(app.texts()).toContain('open-choice|b')
  expect(app.texts()).toContain('Choice: B')
  await app.waitFor('id:mx-choice', { state: 'gone' })
})

test('item states: the disabled row rejects presses; selection moves between rows', async () => {
  const app = await open('./tests/fixtures/menu.tsx', { clock: {} })
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  // Disabled (hub a11y: disabled items receive focus but aren't
  // selectable): the press rejects and the row reports disabled.
  await expect(() => app.press('id:mx-sort-delete')).rejects.toThrow()
  expect(app.enabled('id:mx-sort-delete')).toBe(false)
  // Selection moves to the pressed row: the demo re-opens per read, and the
  // chosen row renders inside the reopened panel.
  await app.press('id:mx-sort-grid')
  await app.waitFor('id:mx-sort', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Grid view')
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  expect(app.shows('id:mx-sort-grid')).toBe(true)
})

test('anatomy: the divider, the trailing slots and the disabled/icon rows render', async () => {
  const app = await open('./tests/fixtures/menu.tsx', { clock: {} })
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  // The divider entry (1dp, between the selection group and the actions).
  expect(app.shows('id:mx-sort-divider')).toBe(true)
  // The trailing text slot renders its content.
  expect(app.texts()).toContain('F2')
  // Every row is present (icons draw on Canvas — the icon colors ride
  // the resolver probes below).
  expect(app.shows('id:mx-sort-rename')).toBe(true)
  expect(app.shows('id:mx-sort-delete')).toBe(true)
})

test('exposed dropdown: the read-only field opens the menu, selection reports, Escape closes', async () => {
  const app = await open('./tests/fixtures/menu-gaps.tsx', { clock: {} })
  expect(app.texts()).toContain('Fruit: Apple')
  // Press the field trigger: the menu opens below it.
  await app.press('id:dx-exposed')
  await app.waitFor('id:dx-exposed-menu')
  await app.waitFor('text:Banana')
  await app.press('id:dx-exposed-opt-2')
  await app.waitFor('text:Fruit: Banana')
  await app.waitFor('id:dx-exposed-menu', { state: 'gone' })
  // Re-open and dismiss with Escape (the shared Menu keymap path).
  await app.press('id:dx-exposed')
  await app.waitFor('id:dx-exposed-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:dx-exposed-menu', { state: 'gone' })
  expect(app.texts()).toContain('Fruit: Banana')
})

test('exposed dropdown: the trigger is genuinely read-only — typing and paste cannot drift the value', async () => {
  const app = await open('./tests/fixtures/menu-gaps.tsx', { clock: {} })
  await app.press('id:dx-exposed')
  await app.waitFor('id:dx-exposed-menu')
  await app.press('id:dx-exposed-opt-2')
  await app.waitFor('text:Fruit: Banana')
  // The real input buffer holds the selected value...
  expect(app.value('id:dx-exposed-input')).toBe('Banana')
  // ...and the input is NOT enabled for editing (nsh `enabled` is false
  // for an input that is readonly — testing-and-trace.md line 366).
  expect(app.enabled('id:dx-exposed-input')).toBe(false)
  // Real typing and paste attempts: the readonly input rejects both, and
  // neither the buffer nor the selection changes. (Headless cannot observe
  // a physical keyboard/IME buffer; app.value IS the native input buffer.)
  await expect(() => app.type('id:dx-exposed-input', 'zzz')).rejects.toThrow()
  expect(app.value('id:dx-exposed-input')).toBe('Banana')
  await expect(() => app.paste('id:dx-exposed-input', { text: 'zzz' })).rejects.toThrow()
  expect(app.value('id:dx-exposed-input')).toBe('Banana')
  expect(app.texts()).toContain('Fruit: Banana')
  // Read-only does not break the field's job: it still opens and selects.
  await app.press('id:dx-exposed')
  await app.waitFor('id:dx-exposed-menu')
  await app.press('id:dx-exposed-opt-0')
  await app.waitFor('text:Fruit: Apple')
  expect(app.value('id:dx-exposed-input')).toBe('Apple')
})

test('autocomplete: typing narrows the option list, choosing reports and closes', async () => {
  const app = await open('./tests/fixtures/menu-gaps.tsx', { clock: {} })
  await app.press('id:dx-auto')
  await app.waitFor('id:dx-auto-menu')
  await app.waitFor('text:Banana')
  // "ap" keeps Apple + Apricot and removes Banana/Blueberry/Cherry.
  await app.type('id:dx-auto-field', 'ap')
  await app.waitFor('text:Apricot')
  await app.waitUntil(() => !app.texts().includes('Banana'))
  expect(app.shows('id:dx-auto-opt-2')).toBe(false)
  expect(app.texts()).toContain('Apple')
  await app.press('id:dx-auto-opt-0')
  await app.waitFor('text:Query: Apple · Selected: Apple')
  await app.waitFor('id:dx-auto-menu', { state: 'gone' })
})

test('multi-autocomplete: options toggle several values, the menu stays open, chips remove', async () => {
  const app = await open('./tests/fixtures/menu-gaps.tsx', { clock: {} })
  expect(app.texts()).toContain('Values: Apple')
  await app.press('id:dx-multi')
  await app.waitFor('id:dx-multi-menu')
  await app.waitFor('text:Lisbon')
  // Toggle Lisbon on: the menu STAYS open (hub guidelines multi-select).
  await app.press('id:dx-multi-opt-1')
  await app.waitFor('text:Values: Apple, Lisbon')
  expect(app.shows('id:dx-multi-menu')).toBe(true)
  // Toggle Rome on too; the selection is a set, not a replacement.
  await app.press('id:dx-multi-opt-5')
  await app.waitFor('text:Values: Apple, Lisbon, Rome')
  // Toggling London off/on is idempotent per press.
  await app.press('id:dx-multi-opt-2')
  await app.waitFor('text:Values: Apple, Lisbon, Rome, London')
  await app.press('id:dx-multi-opt-2')
  await app.waitFor('text:Values: Apple, Lisbon, Rome')
  // Dismiss, then remove the first chip (the Chip input variant's ✕).
  await app.keyboard.press('escape')
  await app.waitFor('id:dx-multi-menu', { state: 'gone' })
  await app.press('id:dx-multi-chip-0-delete')
  await app.waitFor('text:Values: Lisbon, Rome')
})

test('focus indicator: the hub rows draw the 3dp ring 3dp inside the menu row; a null row draws none', () => {
  // The rows resolve the sys focus indicator (3dp thick); the menu rows name
  // `focus-indicator.inner-offset`, so the ring is drawn inside the row frame.
  const tree = componentTokenTree(MENU_TOKENS, BASE, MENU_TOKEN_NAME)
  expect(menuFocusIndicator(tree)).toEqual({
    outlineWidth: 3,
    outlineOffset: -3,
    outlineColor: tree.focus.indicator.color(),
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
  } as ComponentTokenTree<MenuTokenContract>
  expect(menuFocusIndicator(off)).toEqual({})
})

const FRUIT = [
  'Apple',
  'Apricot',
  'Banana',
  'Blueberry',
  'Cherry',
]

test('the androidx height cap and the pure option filter', async () => {
  // androidx MenuVerticalMargin = 48dp applied to both window edges — the hub
  // publishes no max-height row, and nsh has no window-bounds API, so the
  // whole window minus the two margins is the safe upper bound.
  expect(menuMaxHeight(1200)).toBe(1104)
  expect(menuMaxHeight(80)).toBe(0)
  // The filter contract (pure function) — substring, case-insensitive.
  expect(filterMenuOptions(FRUIT, 'ap')).toEqual(['Apple', 'Apricot'])
  expect(filterMenuOptions(FRUIT, '  ')).toEqual([
    'Apple',
    'Apricot',
    'Banana',
    'Blueberry',
    'Cherry',
  ])
  expect(filterMenuOptions(FRUIT, 'zzz')).toEqual([])
})

test('keyboard: roving Up/Down moves the one Tab stop; type-ahead jumps to a label', async () => {
  const app = await open('./tests/fixtures/menu.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  // The open pass focuses the first row (List view); Down reaches Grid view,
  // and Enter activates that focused row.
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:Picked: Grid view')
  await app.waitFor('id:mx-sort', { state: 'gone' })

  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  // A letter moves the roving focus to the first enabled row starting with it.
  await app.keyboard.press('r')
  await app.keyboard.press('enter')
  await app.waitUntil(() => app.texts().some(text => text.includes('rename')))
  expect(app.shows('id:mx-sort')).toBe(true)
})
