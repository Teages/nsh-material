/**
 * Menu — the option fields' variant and appearance rows: the filled field's
 * baseline underline against the outlined field's none, and the Expressive
 * appearance sharing the shared Expressive field (no underline) while the
 * default stays the hub's baseline option-field sets. The filter narrowing,
 * zero-match close and Escape paths of the outlined forms are
 * `./menu-playground.test.tsx`'s; this file adds only that the filled
 * autocomplete filters and commits and the filled select opens and commits on
 * its own baseline rows. The token definitions and the projection to
 * `comp.*TextField.*` / `comp.menu.*` are `./tokens-autocomplete.ts`'s, so
 * nothing here replays a resolved colour, type or geometry.
 */

import { expect, open, test } from 'nsh/test'

test('variant: a filled autocomplete or select draws the baseline underline, an outlined one draws none', async () => {
  const app = await open('../../fixtures/text-field-option-fields.tsx', { clock: {} })
  expect(app.shows('id:ac-filled-field-indicator')).toBe(true)
  expect(app.shows('id:ac-outlined-field-indicator')).toBe(false)
  expect(app.shows('id:dd-filled-indicator')).toBe(true)
  expect(app.shows('id:dd-outlined-indicator')).toBe(false)
})

test('appearance: the option fields default to the baseline field; appearance="expressive" shares the Expressive field (no underline)', async () => {
  const app = await open('../../fixtures/text-field-option-fields.tsx', { clock: {} })
  expect(app.shows('id:ac-expressive-field-indicator')).toBe(false)
  expect(app.shows('id:ac-filled-field-indicator')).toBe(true)
})

test('a filled autocomplete still filters and commits; a filled select still opens and commits', async () => {
  const app = await open('../../fixtures/text-field-option-fields.tsx', { clock: {} })
  await app.type('id:ac-filled-field-input', 'Ba')
  await app.wait(50)
  expect(app.texts()).toContain('ac-filled-echo: Ba')
  // Options are Apple, Banana, Cherry: "Ba" narrows them to Banana at index 0.
  expect(app.shows('id:ac-filled-opt-0')).toBe(true)
  expect(app.shows('id:ac-filled-opt-1')).toBe(false)
  await app.press('id:ac-filled-opt-0')
  await app.waitFor('text:ac-filled-echo: Banana')

  await app.press('id:dd-filled')
  await app.waitFor('id:dd-filled-opt-2')
  await app.press('id:dd-filled-opt-2')
  await app.waitFor('text:dd-filled-echo: Cherry')
})
