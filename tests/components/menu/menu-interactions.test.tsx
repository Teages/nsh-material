/**
 * Menu — the interaction half of the suite: the dismissal paths (outside press
 * — the in-place catcher and the anchored Overlay's onPressOutside — and
 * Escape), the caller-owned selection loop, the androidx height cap with its
 * measured frame, the pure option filter and focus indicator, and the
 * keyboard's roving focus, type-ahead and submenu traversal.
 *
 * The prop combinations — which rows an items preset renders, a row press's
 * payload and the close it triggers, the disabled row's gate, both align
 * values, the role a `selected` row leaves, the expressive sections and the
 * three field forms — are `./menu-playground.test.tsx`'s, driven through the
 * menus playground.
 *
 * The md.comp.menu.* rows — the panel fill, the selected fill, the per-state
 * layers and the label/trailing typescales — are DECLARED in `./tokens.ts`, so
 * nothing here replays `comp.menu.* → md.sys.* → #hex` or a typeStyle call:
 * resolution and overrides are the token core's
 * (`tests/foundation/component-tokens.test.tsx`) and the row addresses are
 * guarded by `tests/foundation/token-naming.test.tsx`. Panel placement is
 * `./layout`'s declared style and the side flip is the core's, so neither is
 * re-played here.
 */

import type { ListTokenContract } from '../../../src/components/list/tokens'
import type { MenuTokenContract } from '../../../src/components/menu/tokens'
import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'

import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { filterMenuOptions, menuFocusIndicator, menuItemColors, menuMaxHeight } from '../../../src/components/menu'
import { MENU_TOKEN_NAME, MENU_TOKENS } from '../../../src/components/menu/tokens'
import { withAlpha } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('dismissal: the catcher tap and Escape both take the onDismiss path', async () => {
  const app = await open('../../fixtures/menu.tsx', { clock: {} })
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
  const app = await open('../../fixtures/menu.tsx', { clock: {} })
  // The anchor mounts the panel through the native Overlay — in front of
  // all other content (paint order is the host's, not re-played here), so the
  // dismiss contract is what a span can see: the outside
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

test('item states: a press moves the caller\'s selection and the reopened panel renders it', async () => {
  const app = await open('../../fixtures/menu.tsx', { clock: {} })
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  // Selection is the caller's (`sortPick`), so the demo re-opens per read and
  // the chosen row renders inside the reopened panel.
  await app.press('id:mx-sort-grid')
  await app.waitFor('id:mx-sort', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Grid view')
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  expect(app.shows('id:mx-sort-grid')).toBe(true)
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

test('colors: baseline supporting text projects the list supporting row, not the label', () => {
  const pair = (color: string, opacity = 1) => ({
    color: () => color,
    opacity: () => opacity,
  })
  const layer = (color: string) => ({
    stateLayer: pair(color, 0.08),
  })
  const item = {
    labelText: pair('#111111'),
    supportingText: pair('#222222'),
    trailingSupportingText: pair('#333333'),
    leadingIcon: pair('#444444'),
    trailingIcon: pair('#555555'),
    hover: layer('#666666'),
    focus: layer('#777777'),
    pressed: layer('#888888'),
    disabled: {
      labelText: pair('#999999', 0.38),
      supportingText: pair('#aaaaaa', 0.38),
      leadingIcon: pair('#bbbbbb', 0.38),
      trailingIcon: pair('#cccccc', 0.38),
    },
    selected: {
      container: {
        color: () => '#dddddd',
      },
      labelText: pair('#eeeeee'),
      supportingText: pair('#123456'),
      leadingIcon: pair('#234567'),
      trailingIcon: pair('#345678'),
      hover: layer('#456789'),
      focus: layer('#56789a'),
      pressed: layer('#6789ab'),
    },
  }
  const tokens = { listItem: item } as unknown as ComponentTokenTree<ListTokenContract>
  expect(menuItemColors({}, tokens).supporting).toBe('#222222')
  expect(menuItemColors({ selected: true }, tokens).supporting).toBe('#123456')
  expect(menuItemColors({ disabled: true }, tokens).supporting)
    .toBe(withAlpha('#aaaaaa', 0.38))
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

test('keyboard: disabled rows stay in the roving focus chain but Enter does nothing', async () => {
  const app = await open('../../fixtures/menu.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:dx-sort-open')
  await app.waitFor('id:mx-sort')
  // Rows: List view, Grid view, Rename, Delete (disabled). The open pass
  // focuses List view; three Downs land on the disabled Delete row.
  for (let i = 0; i < 3; i++)
    await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('id:mx-sort')
  expect(app.texts()).toContain('open')
  expect(app.texts()).not.toContain('open|list')
  // Type-ahead reaches the disabled row too, and Enter there is still a no-op.
  await app.keyboard.press('up')
  await app.keyboard.press('d')
  await app.keyboard.press('enter')
  expect(app.shows('id:mx-sort')).toBe(true)
  // Leaving it wraps to the first row, which still activates.
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('id:mx-sort', { state: 'gone' })
  expect(app.texts()).toContain('open|list')
})

test('keyboard: roving Up/Down moves the one Tab stop; type-ahead jumps to a label', async () => {
  const app = await open('../../fixtures/menu.tsx', { clock: {}, platform: 'macos' })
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
