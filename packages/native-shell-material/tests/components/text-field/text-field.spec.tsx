/**
 * TextField — the behavior no token declaration can answer.
 *
 * The two hub namespaces' color/typography/geometry rows are DECLARED in
 * `./tokens.ts` and consumed by `textFieldColors`; that declaration IS the
 * transcription, so nothing here replays `comp.filledTextField.* →
 * md.sys.* → #hex` or flips the scheme to prove it moves. Resolution and the
 * override path belong to the token suite (`tests/foundation/
 * component-tokens.spec.tsx`, `token-node.spec.tsx`, `material-theme.spec.tsx`),
 * and the row ADDRESSES are guarded once, globally, by
 * `tests/foundation/token-naming.spec.tsx` (which enumerates both namespaces).
 *
 * What is left: typing/floating/counter on the REAL components, disabled
 * gating, the error prop still allowing edits, the connected/notch geometry
 * (pure math over an independent derivation), the notch measurement primitive,
 * the filled field's focused underline (which declared row draws), the
 * catalog's password + connected-field demos and the platform branches.
 * Painted pixels stay with `tools/catalog-visual.mts`.
 */

import type { TextFieldTokenSet } from '../../../src/components/text-field'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  connectedCornerRadii,
  FILLED_TEXT_FIELD_TOKEN_NAME,
  FILLED_TEXT_FIELD_TOKENS,
  notchGeometry,
  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,
  textAreaHeight,
  textFieldColors,
} from '../../../src/components/text-field'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('typing: the field echoes the text and floats the label', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  expect(app.texts()).toContain('echo-basic: ')
  expect(app.texts()).toContain('floating: no')
  await app.type('id:tf-basic-input', 'Ada')
  await app.waitFor('text:echo-basic: Ada')
  await app.waitFor('text:floating: yes')
})

test('error toggle: the real field follows the error prop, and edits still work while in error', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  expect(app.texts()).toContain('error: false')
  // No alert while the field is valid.
  expect(app.count('role:alert')).toBe(0)
  expect(app.shows('id:tf-error-error-icon')).toBe(false)
  await app.press('id:toggle-error')
  expect(app.shows('id:tf-error-error-icon')).toBe(true)
  // accessibility.md: an error icon with no actionable role is named "Error".
  expect(app.count('label:Error')).toBe(1)
  await app.waitFor('text:error: true')
  // accessibility.md §Labeling elements: "When there is an error, 'alert' is
  // applied to the role and the error message to the text label." The
  // supporting Text IS the error message here (the hub: "the error message
  // displays as supporting text"), so it carries the alert role — and only
  // in error.
  expect(app.count('role:alert[Error message lands here]')).toBe(1)
  // Error is visual only: the field still edits while the flag is up.
  await app.type('id:tf-error-input', '!')
  // (The fixture seeds the field with "m3"; the typed '!' lands after it.)
  expect(app.value('id:tf-error-input')).toBe('m3!')
  expect(app.texts()).toContain('error: true')
})

test('disabled: the input is not enabled and edits are rejected', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  expect(app.enabled('id:tf-disabled-input')).toBe(false)
  await expect(() => app.type('id:tf-disabled-input', 'x')).rejects.toThrow()
  // The caption never moved.
  expect(app.texts()).toContain('echo-disabled: ')
})

test('counter: the character counter is display-only — input past maxChars is NOT capped, the counter reads \'n / max\'', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  expect(app.texts()).toContain('0 / 12')
  // accessibility.md §Labeling elements: "The accessibility label for the
  // character counter clarifies the number of characters that can be entered
  // into the text field" — it is called "character count" there.
  expect(app.count('label:character count 0 of 12')).toBe(1)
  const twenty = 'abcdefghijklmnopqrst'
  await app.type('id:tf-counter-input', twenty)
  await app.waitFor(`text:echo-counter: ${twenty}`)
  expect(app.texts()).toContain('20 / 12')
})

test('prefix/suffix render beside the input with their spoken names', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  expect(app.texts()).toContain('$')
  expect(app.texts()).toContain('.00')
  // The glyphs are unchanged; only their accessible names are descriptive
  // (nsh has no aria-labelledby, so each Text carries its own label).
  expect(app.count('label:US dollars')).toBe(1)
  expect(app.count('label:cents')).toBe(1)
})

test('multiline: the growing configuration accepts text (the nsh Input primitive)', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  await app.type('id:tf-multiline-input', 'hello')
  await app.waitFor('text:echo-multiline: hello')
})

test('naming: the input carries the field label as its accessible name', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  // accessibility.md §Labeling elements: "The accessibility label for a text
  // field is the same as the text field label." The name sits on the Input
  // (the visible floating label is its rendering, not a second element).
  expect(app.count('label:Name')).toBe(1)
  expect(app.count('label:Frozen')).toBe(1)
})

test('password toggle: the trailing control names its function and flips with the state', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  // accessibility.md §Labeling elements: "when a password is hidden, the label
  // for the view icon is 'Show password', and when the password is visible,
  // the label is 'Hide password'" — a button, per the same page.
  expect(app.count('role:button[Show password]')).toBe(1)
  expect(app.count('role:button[Hide password]')).toBe(0)
  expect(app.texts()).toContain('secure-visible: false')
  await app.press('id:tf-secure-visibility')
  await app.waitFor('text:secure-visible: true')
  expect(app.count('role:button[Hide password]')).toBe(1)
  expect(app.count('role:button[Show password]')).toBe(0)
})

test('notch measurement: the onLayout advance width of a label text reports headlessly (the primitive that sizes the outlined notch)', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  // The probe text 'Name' at body-small must measure to a non-zero width.
  expect(
    app.texts().some(t => t.startsWith('probe-label-width: ') && !t.endsWith(': 0')),
  ).toBe(true)
})

test('notch geometry: the pure gap edges match the hub/androidx derivation (gapStart = contentPadding − 4dp, full gap = labelWidth + 2×4dp, sweep anchored leading, edges clamped to the field)', () => {
  // 16dp content padding, a 60pt label → gap 12..80 (label text at 16,
  // 4dp padding each side: 60 + 8 = 68 wide). Fully open at progress 1.
  expect(notchGeometry(16, 60, 1)).toEqual({ gapStart: 12, gapEnd: 80, gapWidth: 68 })
  // Closed at progress 0 (both edges meet → the complete border).
  expect(notchGeometry(16, 60, 0)).toEqual({ gapStart: 12, gapEnd: 12, gapWidth: 0 })
  // The sweep anchors at the leading edge (gapStart fixed, gapEnd moves).
  expect(notchGeometry(16, 60, 0.5).gapWidth).toBe(34)
  expect(notchGeometry(16, 60, 0.5).gapStart).toBe(12)
  // With a leading icon the content padding is 12 → the gap starts at 8
  // (the label text stays aligned with the input text at 12).
  expect(notchGeometry(12, 60, 1).gapStart).toBe(8)
  expect(notchGeometry(12, 60, 1).gapEnd).toBe(76)
  // Edges clamp to the field like androidx (coerceAtLeast(0) /
  // coerceAtMost(width)); progress clamps to 0..1.
  expect(notchGeometry(2, 60, 1, 50).gapStart).toBe(0)
  expect(notchGeometry(16, 600, 1, 50).gapEnd).toBe(50)
  expect(notchGeometry(16, 60, 2).gapWidth).toBe(68)
  expect(notchGeometry(16, 60, -1).gapWidth).toBe(0)
  // A zero-width label never opens the notch (androidx: labelWidth > 0).
  expect(notchGeometry(16, 0, 1).gapWidth).toBe(0)
})

test('connected corners: the per-position radii the joined fields draw (outer corners round at 4dp, seams stay square — the shared outline reads as one rounded rect)', () => {
  // Standalone: all four at the base radius.
  expect(connectedCornerRadii(undefined, 4)).toEqual({
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  })
  // Start: the left pair rounds, the seam side squares.
  expect(connectedCornerRadii('start', 4)).toEqual({
    borderTopLeftRadius: 4,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 0,
  })
  // End: mirrored.
  expect(connectedCornerRadii('end', 4)).toEqual({
    borderTopLeftRadius: 0,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 4,
  })
  // Middle: both edges are seams — fully square.
  expect(connectedCornerRadii('middle', 4)).toEqual({
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  })
})

test('filled focus: the focused underline stays the 2dp height row (the thickness leaf aliases the keyboard ring, which is not the underline)', () => {
  // An assigned `focus.activeIndicator.thickness` wins over the height row.
  // The hub's row aliases `md.sys.state.focus-indicator.thickness` — the
  // keyboard ring's 3dp — but the underline is not the ring, so the leaf stays
  // `null`: pointed at the sys row it would thicken the 2dp underline to 3dp.
  const tokens: TextFieldTokenSet = {
    filled: componentTokenTree(FILLED_TEXT_FIELD_TOKENS, BASE, FILLED_TEXT_FIELD_TOKEN_NAME),
    outlined: componentTokenTree(OUTLINED_TEXT_FIELD_TOKENS, BASE, OUTLINED_TEXT_FIELD_TOKEN_NAME),
  }
  expect(textFieldColors('filled', { focused: true }, tokens).indicatorHeight).toBe(2)
})

test('platform branches: android and web open, type and hover without error', async () => {
  const android = await open('./tests/fixtures/text-field.tsx', { clock: {}, platform: 'android' })
  await android.type('id:tf-basic-input', 'ok')
  await android.waitFor('text:echo-basic: ok')

  const web = await open('./tests/fixtures/text-field.tsx', { clock: {}, platform: 'web' })
  await web.type('id:tf-filled-input', 'ok')
  await web.waitFor('text:echo-filled: ok')
  // The hover paths (the filled pre-blended state layer + the outlined
  // label/outline retint signals) must not throw.
  await web.hover('id:tf-basic-field')
  await web.hover('id:tf-filled-field')
})

test('read-only: the field keeps focus and enabled styling but refuses edits', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  await app.press('id:tf-readonly-focus')
  await app.waitFor('text:readonly-focused: yes')
  // The name carries the honest read-only channel explicitly (no aria-readonly
  // exists in nsh's AccessibilityState).
  expect(app.count('label:Policy, read-only')).toBe(1)
  expect(app.value('id:tf-readonly-input')).toBe('Fixed policy')
  await expect(() => app.type('id:tf-readonly-input', 'x')).rejects.toThrow()
  expect(app.value('id:tf-readonly-input')).toBe('Fixed policy')
})

test('density: dense is opt-in (48dp) and the default stays 56dp', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  await app.waitUntil(() => {
    const text = app.texts().find(t => t.startsWith('dense-height:'))
    return text !== undefined && !text.endsWith('0')
  })
  expect(app.texts()).toContain('dense-height: 48 default-height: 56')
  // Pure geometry, independent of the token rows.
  expect(textAreaHeight(20, 4, 8)).toBe(96)
  expect(textAreaHeight(20, 0, 4)).toBe(28)
})

test('text area: rows fixes the field height and the input scrolls instead of growing', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  await app.waitUntil(() => {
    const text = app.texts().find(t => t.startsWith('area-height:'))
    return text !== undefined && !text.endsWith(': 0')
  })
  const before = app.texts().find(t => t.startsWith('area-height:'))!
  await app.type('id:tf-area-input', ' Additional text that would grow an ordinary multiline field.')
  await app.scroll('id:tf-area-input', 200)
  expect(app.texts().find(t => t.startsWith('area-height:'))).toBe(before)
})

test('error icon: a caller trailing control wins the slot and receives its press', async () => {
  const app = await open('./tests/fixtures/text-field.tsx', { clock: {} })
  expect(app.shows('id:tf-error-trailing-error-icon')).toBe(false)
  expect(app.shows('role:button[Retry]')).toBe(true)
  await app.press('id:tf-error-trailing-action')
  await app.waitFor('text:trailing-presses: 1')
})
