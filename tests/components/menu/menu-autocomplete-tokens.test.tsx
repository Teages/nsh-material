/**
 * Menu — the option fields' variant and appearance rows: the default Expressive
 * field (no underline in either variant, matching a sibling plain TextField)
 * against the explicit appearance="baseline" opt-in, where the filled field
 * draws its underline and the outlined one draws none. The filter narrowing,
 * zero-match close and Escape paths of the outlined forms are
 * `./menu-playground.test.tsx`'s; this file adds only that a baseline filled
 * autocomplete still filters and commits and a baseline filled select still
 * opens and commits on its baseline rows. The token definitions and the
 * projection to `comp.*TextField.*` / `comp.menu.*` are `./tokens-autocomplete.ts`'s,
 * so nothing here replays a resolved colour, type or geometry.
 */

import { expect, open, test } from 'nsh/test'

test('appearance: ExposedDropdown and AutocompleteField default to the Expressive field, no underline in either variant, as the sibling TextField', async () => {
  const app = await open('../../fixtures/text-field-option-fields.tsx', { clock: {} })
  expect(app.shows('id:ac-filled-field-indicator')).toBe(false)
  expect(app.shows('id:ac-outlined-field-indicator')).toBe(false)
  expect(app.shows('id:dd-filled-indicator')).toBe(false)
  expect(app.shows('id:dd-outlined-indicator')).toBe(false)
  expect(app.shows('id:tf-filled-indicator')).toBe(false)
})

test('appearance="baseline" opts back in: the filled field draws its underline, the outlined one draws none', async () => {
  const app = await open('../../fixtures/text-field-option-fields.tsx', { clock: {} })
  expect(app.shows('id:ac-baseline-filled-field-indicator')).toBe(true)
  expect(app.shows('id:dd-baseline-filled-indicator')).toBe(true)
  expect(app.shows('id:tf-baseline-filled-indicator')).toBe(true)
  expect(app.shows('id:ac-baseline-outlined-field-indicator')).toBe(false)
  expect(app.shows('id:dd-baseline-outlined-indicator')).toBe(false)
})

test('a baseline filled autocomplete still filters and commits; a baseline filled select still opens and commits', async () => {
  const app = await open('../../fixtures/text-field-option-fields.tsx', { clock: {} })
  await app.type('id:ac-baseline-filled-field-input', 'Ba')
  await app.wait(50)
  expect(app.texts()).toContain('ac-baseline-filled-echo: Ba')
  // Options are Apple, Banana, Cherry: "Ba" narrows them to Banana at index 0.
  expect(app.shows('id:ac-baseline-filled-opt-0')).toBe(true)
  expect(app.shows('id:ac-baseline-filled-opt-1')).toBe(false)
  await app.press('id:ac-baseline-filled-opt-0')
  await app.waitFor('text:ac-baseline-filled-echo: Banana')

  await app.press('id:dd-baseline-filled')
  await app.waitFor('id:dd-baseline-filled-opt-2')
  await app.press('id:dd-baseline-filled-opt-2')
  await app.waitFor('text:dd-baseline-filled-echo: Cherry')
})
