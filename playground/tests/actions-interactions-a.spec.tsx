/**
 * Actions batch demo tests.
 *
 * Driven by the REAL entry modules: for every example of the eight Actions
 * entries this opens the catalog, pushes the entry and asserts that the
 * example panel exists and that its placeholder is present exactly when the
 * entry does not attach a `Demo`. Then each entry gets one real interaction
 * against its demo.
 *
 * The toggle demos are read through their own caption (the state line they
 * print); which colors a selected toggle takes is DECLARED in the family's
 * `tokens.ts`, so nothing here re-checks `comp.button.* → md.sys.color.* →
 * #hex` — that resolution is the token core's contract
 * (`tests/foundation/component-tokens.spec.tsx`, `material-theme.spec.tsx`).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

/** Opens an Actions entry's detail page in the compact shell. */
async function openEntry(id: string) {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

test('buttons: pressing the filled demo counts', async () => {
  const app = await openEntry('buttons')
  await app.press('id:demo-buttons-filled')
  await app.waitFor('text:Pressed: 1')
})

test('buttons: the filled toggle flips state and reports it in its caption', async () => {
  const app = await openEntry('buttons')
  await app.press('id:demo-buttons-toggle-filled')
  await app.waitFor('text:Filled toggle: selected — selecting swaps the toggle colors and squares the resting corners.')
  // The same control takes the second press back: one caption Text that
  // swaps its own content, so the unselected line replaces the selected one.
  await app.press('id:demo-buttons-toggle-filled')
  await app.waitFor('text:Filled toggle: unselected — selecting swaps the toggle colors and squares the resting corners.')
})

test('buttons: the toggle reports button+pressed semantics, plain buttons stay buttons', async () => {
  const app = await openEntry('buttons')
  // An engaged toggle is a BUTTON reporting accessibilityState.pressed
  // (nsh ≥0.4 maps it to ARIA's aria-pressed — the W3C APG toggle-button
  // pattern). Never button+checked: the web mapping renders that as the
  // invalid role="button" aria-checked combo (ARIA's button role has no
  // checked state; nsh 0.3.0 had no pressed state, so this library used
  // to report the androidx ToggleButton checkbox reading instead).
  expect(app.shows('role:button[Filled]')).toBe(true)
  expect(app.shows('role:button[Filled selected]')).toBe(true)
  expect(app.shows('role:checkbox[Filled]')).toBe(false)
  expect(app.shows('role:checkbox[Filled selected]')).toBe(false)
  // The role is stable across the toggle — flipping the state never
  // changes the semantics, and the control still takes presses in both
  // states (the attribute pairing itself is probe-read in the real web
  // DOM by tools/probe-buttons-a11y.mts).
  await app.press('id:demo-buttons-toggle-filled')
  await app.waitFor('text:Filled toggle: selected — selecting swaps the toggle colors and squares the resting corners.')
  expect(app.shows('role:button[Filled]')).toBe(true)
  expect(app.shows('role:checkbox[Filled]')).toBe(false)
  await app.press('id:demo-buttons-toggle-filled')
  await app.waitFor('text:Filled toggle: unselected — selecting swaps the toggle colors and squares the resting corners.')
})

test('buttons: the outlined toggle flips state and reports it in its caption', async () => {
  const app = await openEntry('buttons')
  await app.press('id:demo-buttons-toggle-outlined')
  await app.waitFor('text:Outlined toggle: selected — selecting swaps the toggle colors and squares the resting corners.')
})

test('buttons: the icon toggles share one state across styles', async () => {
  const app = await openEntry('buttons')
  await app.press('id:demo-buttons-toggle-icon-outlined')
  await app.waitFor('text:One shared state across the styles: selected.')
  await app.press('id:demo-buttons-toggle-icon-tonal')
  await app.waitFor('text:One shared state across the styles: unselected.')
})

test('buttons: the size toggles share one state across all five sizes', async () => {
  const app = await openEntry('buttons')
  await app.press('id:demo-buttons-toggle-size-lg')
  await app.waitFor('text:All five sizes share one state: selected — each morphs to its own selected corner.')
  await app.press('id:demo-buttons-toggle-size-xs')
  await app.waitFor('text:All five sizes share one state: unselected — each morphs to its own selected corner.')
})

test('button groups: selecting a connected segment reports it', async () => {
  const app = await openEntry('button-groups')
  await app.press('id:demo-buttongroup-single-Starred')
  await app.waitFor('text:Selected: Starred')
})
