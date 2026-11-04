/**
 * Component demo pages — the catalog entries whose demos ARE the composition
 * under test: the example panel renders (no "Not implemented" placeholder) and
 * the real demo responds. These used to live in the library's per-family
 * suites; the library owns its components (tests/ under
 * packages/native-shell-material), the catalog owns its pages, so the
 * page-level coverage lives here.
 *
 * What is NOT here: the component contracts themselves (the library's suite
 * drives them through its own fixtures) and the demo → registry wiring
 * (playground/tests/registry.spec.ts pins the checklist, the per-section
 * suites open every entry).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('trailing icon slot: the catalog\'s filter-with-trailing-icon demo renders (no placeholder) and the whole chip still carries the press', async () => {
  // The real-component surface is the catalog entry: the demo chip carries a
  // static trailing "close" while the compact-window ruling keeps the
  // secondary action on the whole-chip press.
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-chips')
  await app.waitFor('id:detail-page')
  // The example panel renders the demo — no "Not implemented" slot.
  expect(app.shows('id:example-chips-filter-with-trailing-icon')).toBe(true)
  expect(app.shows('id:not-implemented-chips-filter-with-trailing-icon')).toBe(false)
  // The chip body toggles selection with the trailing icon mounted (the
  // static slot takes no presses — the caption flips through the demo's own
  // caption text).
  expect(app.texts()).toContain(
    'Trailing remove icon: selected — the slot rides on-secondary-container',
  )
  await app.press('id:demo-chip-filter-trailing')
  await app.waitFor(
    'text:Trailing remove icon: unselected — on-surface-variant',
  )
  await app.press('id:demo-chip-filter-trailing')
  await app.waitFor(
    'text:Trailing remove icon: selected — the slot rides on-secondary-container',
  )
})

test('corner morph demo: the catalog chip toggles unselected -> selected -> unselected', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-chips')
  await app.waitFor('id:detail-page')
  expect(app.shows('id:example-chips-corner-morphing')).toBe(true)
  expect(app.shows('id:not-implemented-chips-corner-morphing')).toBe(false)
  expect(app.texts()).toContain('Corner morph: unselected · target 12dp · pressed 8dp')
  await app.press('id:demo-chip-corner-morph')
  await app.waitFor('text:Corner morph: selected · target 16dp · pressed 8dp')
  await app.press('id:demo-chip-corner-morph')
  await app.waitFor('text:Corner morph: unselected · target 12dp · pressed 8dp')
})

test('the catalog\'s vertical demo renders (and its placeholder is gone)', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-divider')
  await app.waitFor('id:detail-page')
  expect(app.shows('id:demo-divider-vertical')).toBe(true)
  expect(app.shows('id:not-implemented-divider-vertical')).toBe(false)
})

test('password field: the catalog demo types, echoes, and the toggle\'s accessibility label flips between the spec\'s function pair', async () => {
  // The real-component surface is the catalog entry: SecureTextField rides the
  // Input primitive's masked channel — engine-side bullets (crates/nsh-engine
  // components tests cover the masking itself; the headless API cannot read
  // the masked glyphs).
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-text-fields')
  await app.waitFor('id:detail-page')
  // The example panel renders the demo — no "Not implemented" slot.
  expect(app.shows('id:example-text-fields-password')).toBe(true)
  expect(app.shows('id:not-implemented-text-fields-password')).toBe(false)
  // Hidden by default; the toggle's label names the FUNCTION (the a11y page:
  // "Show password" while hidden).
  expect(app.texts()).toContain('Masked · 0 characters')
  // Typing reaches the echo; the value is held by the caller either way.
  await app.type('id:demo-textfield-password-input', 's3cret')
  await app.waitFor('text:Masked · 6 characters')
  // The toggle reveals and hides through the a11y pair; the echo (and the
  // value) survive the flip.
  await app.press('label:Show password')
  await app.waitFor('text:Visible · 6 characters')
  await app.press('label:Hide password')
  await app.waitFor('text:Masked · 6 characters')
})

test('connected fields: the catalog demo types into both joined parts under the shared outline', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-text-fields')
  await app.waitFor('id:detail-page')
  expect(app.shows('id:example-text-fields-connected-fields')).toBe(true)
  expect(app.shows('id:not-implemented-text-fields-connected-fields')).toBe(false)
  expect(app.texts()).toContain('One outline · 0 USD')
  await app.type('id:demo-textfield-connected-amount-input', '42')
  await app.waitFor('text:One outline · 42 USD')
  await app.type('id:demo-textfield-connected-currency-input', 'EUR')
  await app.waitFor('text:One outline · 42 EUR')
})

test('catalog demos: the six scroll-behavior rows render real bars and respond', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-app-bars')
  await app.waitFor('id:detail-page')
  // Every app-bars example now has a Demo (the six scroll-behavior rows included).
  for (const id of [
    'adaptive-actions',
    'pinned-on-scroll',
    'enter-always',
    'medium-flexible',
    'large-flexible',
    'custom-two-rows',
  ]) {
    expect(app.shows(`id:not-implemented-app-bars-${id}`)).toBe(false)
  }
  // Adaptive actions: the demo's 240-wide panel runs out of room, so the
  // overflow indicator is real and its menu reports the chosen action.
  await app.press('id:demo-appbar-adaptive-overflow')
  await app.waitFor('id:demo-appbar-adaptive-overflow-panel')
  await app.press('id:demo-appbar-adaptive-overflow-item-8')
  await app.waitFor('text:Overflow choice: Camera')
  // Enter-always: a real drag over the demo's scroll moves the caller offset.
  await app.scroll('id:demo-appbar-enter-scroll', 80)
  await app.waitFor('text:/Scrolled [1-9][0-9]* pt/')
  // Custom two rows: the chip row shares the bar and selects.
  await app.press('id:demo-appbar-two-rows-video')
  await app.waitFor('text:Showing Video')
})
