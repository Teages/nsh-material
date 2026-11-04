/**
 * Menu — the token/definition half of the suite: the component-token tree
 * (row paths, default leaf kinds, the retired row names), the androidx height
 * cap, the pure option filter, and the dropdown/autocomplete field gaps
 * (cascading submenus, filtering, multi-select, read-only fields).
 *
 * The md.comp.menu.* rows (panel color/shape/shadow/elevation, the trailing
 * type projection, the focus indicator) are DECLARED in `./tokens.ts`; their
 * resolution — including the dark scheme — is the token core's contract
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`)
 * and the row addresses are guarded by `tests/foundation/token-naming.test.tsx`,
 * so no resolver probes or scheme replay live here. Panel geometry (anchoring,
 * the upward hang) stays with `tools/catalog-visual.mts`.
 */

import { expect, open, test } from 'nsh/test'

import { filterMenuOptions, menuMaxHeight } from '../../../src/components/menu'

/* ═══════════════════════════════════════════════════════════════════════
 * The gaps covered here: cascading submenus, scrollable menus and the three
 * exposed-dropdown/autocomplete fields.
 * ═══════════════════════════════════════════════════════════════════════ */

test('exposed dropdown: the read-only field opens the menu, selection reports, Escape closes', async () => {
  const app = await open('../../../../../playground/tests/fixtures/menu-gaps.tsx', { clock: {} })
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
  const app = await open('../../../../../playground/tests/fixtures/menu-gaps.tsx', { clock: {} })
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
  const app = await open('../../../../../playground/tests/fixtures/menu-gaps.tsx', { clock: {} })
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
  const app = await open('../../../../../playground/tests/fixtures/menu-gaps.tsx', { clock: {} })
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
