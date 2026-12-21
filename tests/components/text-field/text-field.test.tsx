/**
 * TextField — the behavior no token declaration can answer.
 *
 * The two hub namespaces' color/typography/geometry rows are DECLARED in
 * `./tokens.ts` and consumed by `textFieldColors`; that declaration IS the
 * transcription, so nothing here replays `comp.filledTextField.* →
 * md.sys.* → #hex` or flips the scheme to prove it moves. Resolution and the
 * override path belong to the token suite (`tests/foundation/
 * component-tokens.test.tsx`, `token-node.test.tsx`, `material-theme.test.tsx`),
 * and the row ADDRESSES are guarded once, globally, by
 * `tests/foundation/token-naming.test.tsx` (which enumerates both namespaces).
 *
 * What is left is what a declaration cannot answer: the connected/notch
 * geometry (pure math over an independent derivation), the outline seams and
 * the label/text/icon placement invariants, the notch measurement primitive and
 * the outlined label's hugging box, the filled field's focused underline (which declared row draws),
 * the prefix/suffix names the caller spells, the caller's trailing-control
 * slot, a ref-driven focus on a read-only field, and the onLayout frame probes
 * (density, a fixed-height text area). The prop combinations (every variant's
 * edit, the error group, the `disabled`/`readOnly` gates, the uncapped counter,
 * multiline, the label's accessible name, the secure field's visibility toggle
 * and the platform branches) are `./text-field-playground.test.tsx`'s.
 * Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import type { TextFieldTokenSet } from '../../../src/components/text-field'

import { expect, open, test } from 'nsh/test'
import { createThemeSource, extendSys, lightSys, materialRef, themeOf } from '../../../src'
import {
  connectedCornerRadii,
  FILLED_TEXT_FIELD_TOKEN_NAME,
  FILLED_TEXT_FIELD_TOKENS,
  iconShift,
  labelFloatShift,
  labelRestShift,
  notchGeometry,
  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,
  seamEdges,
  textAreaHeight,
  textFieldColors,
  textFieldFocusRing,
  textShift,
} from '../../../src/components/text-field'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('prefix/suffix render beside the input with their spoken names', async () => {
  const app = await open('../../fixtures/text-field.tsx', { clock: {} })
  expect(app.texts()).toContain('$')
  expect(app.texts()).toContain('.00')
  // The glyphs are unchanged; only their accessible names are descriptive
  // (nsh has no aria-labelledby, so each Text carries its own label).
  expect(app.count('label:US dollars')).toBe(1)
  expect(app.count('label:cents')).toBe(1)
})

test('notch measurement: the outlined label box hugs its measured text width (not the content width), so the notch is cut to the label', async () => {
  const app = await open('../../fixtures/text-field.tsx', { clock: {} })
  // The probe text 'Name' at body-small must measure to a non-zero width.
  await app.waitUntil(() => {
    const text = app.texts().find(t => t.startsWith('probe-label-width: '))
    return text !== undefined && !text.endsWith(': 0')
  })
  const probe = app.texts().find(t => t.startsWith('probe-label-width: '))!
  const measured = Number(probe.slice('probe-label-width: '.length))
  const label = app.layout('id:tf-notch-label')!
  const field = app.layout('id:tf-notch-field')!
  expect(measured).toBeGreaterThan(0)
  expect(Math.abs(label.width - measured)).toBeLessThanOrEqual(3)
  expect(label.width).toBeGreaterThan(0)
  // The old stretched box reported the whole content width and cut the notch
  // across the entire border; a shrink-wrapped label is a small fraction of it.
  expect(label.width).toBeLessThan(field.width / 3)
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

test('seam edges: only the leading field strokes its left edge, while every field strokes the divider on its right', () => {
  expect(seamEdges(undefined)).toEqual({ left: true, right: true })
  expect(seamEdges('start')).toEqual({ left: true, right: true })
  expect(seamEdges('middle')).toEqual({ left: false, right: true })
  expect(seamEdges('end')).toEqual({ left: false, right: true })
})

test('placement: the label rests centred, an outlined label floats straddling the top border and a filled label stays in the top padding; the text and icons follow their variants', () => {
  const scale = 4 / 3
  const close = (actual: number, expected: number) => {
    expect(Math.abs(actual - expected)).toBeLessThan(1e-9)
  }
  for (const placement of [
    { containerHeight: 56, verticalPadding: 8, slotHeight: 16 },
    { containerHeight: 48, verticalPadding: 4, slotHeight: 16 },
  ]) {
    // The resting label is centred on the container's centre line.
    close(
      placement.verticalPadding + labelRestShift(placement, scale) + 16 * scale / 2,
      placement.containerHeight / 2,
    )
    // The outlined float centres its 16dp slot on the top border; filled stays put.
    close(placement.verticalPadding + labelFloatShift(placement, 'outlined') + 8, 0)
    expect(labelFloatShift(placement, 'filled')).toBe(0)
    // The outlined input row is centred (or at the top padding when multi-line).
    const single = { ...placement, inputLineHeight: 24, multiline: false }
    close(
      placement.verticalPadding + 16 + textShift(single, 'outlined', 1),
      (placement.containerHeight - 24) / 2,
    )
    expect(
      placement.verticalPadding + 16 + textShift({ ...single, multiline: true }, 'outlined', 1),
    ).toBe(placement.verticalPadding + 8)
    // The filled text follows the label: half a slot lower at rest, under it once floated.
    expect(textShift(single, 'filled', 0)).toBe(8)
    expect(textShift(single, 'filled', 1)).toBe(0)
    // Both variants: the row flows a slot below the top padding, so a 24dp icon centred in it
    // (its centre at `padding + slot + 12`) rises back onto the container's centre line.
    close(
      placement.verticalPadding + placement.slotHeight + 12 + iconShift(placement),
      placement.containerHeight / 2,
    )
  }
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

test('focus ring: the secure visibility toggle reads the sys 3dp/2dp secondary ring; a null sys row draws none', () => {
  const md = themeOf(BASE)
  expect(textFieldFocusRing(md)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: md.sys.color.secondary(),
    outlineStyle: 'solid',
  })
  const noThickness = themeOf(createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, {
      state: {
        focusIndicator: { thickness: null },
      },
    }),
  }))
  expect(textFieldFocusRing(noThickness)).toEqual({})
  const noOffset = themeOf(createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, {
      state: {
        focusIndicator: { outerOffset: null },
      },
    }),
  }))
  expect(textFieldFocusRing(noOffset)).toEqual({})
})

test('secure visibility: Tab reaches the toggle after the input, and Space/Return flips it', async () => {
  const app = await open('../../fixtures/text-field.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  await app.waitFor('text:secure-visible: no focused: yes')
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:secure-visible: yes focused: no')
  expect(app.count('role:button[Hide password]')).toBe(1)
  await app.keyboard.press('enter')
  await app.waitFor('text:secure-visible: no focused: no')
  expect(app.count('role:button[Show password]')).toBe(1)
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

test('read-only: focus still reaches the input (the caller ref the playground cannot hold)', async () => {
  // The gate itself — the honest `, read-only` name, the kept value and the
  // refused edit — is the playground's; this row is the one place a caller's
  // `inputRef` can move the focus.
  const app = await open('../../fixtures/text-field.tsx', { clock: {} })
  await app.press('id:tf-readonly-focus')
  await app.waitFor('text:readonly-focused: yes')
})

test('density: dense is opt-in (48dp) and the default stays 56dp', async () => {
  const app = await open('../../fixtures/text-field.tsx', { clock: {} })
  await app.waitUntil(() => {
    const text = app.texts().find(t => t.startsWith('dense-height:'))
    return text !== undefined && !text.endsWith('0')
  })
  expect(app.texts()).toContain('dense-height: 48 default-height: 56')
  // Pure geometry, independent of the token rows.
  expect(textAreaHeight(20, 4, 8)).toBe(96)
  expect(textAreaHeight(20, 0, 4)).toBe(28)
})

test('text area: rows fixes the field height, and the extra text goes into the input instead of growing it', async () => {
  const app = await open('../../fixtures/text-field.tsx', { clock: {} })
  await app.waitUntil(() => {
    const text = app.texts().find(t => t.startsWith('area-height:'))
    return text !== undefined && !text.endsWith(': 0')
  })
  const before = app.texts().find(t => t.startsWith('area-height:'))!
  const frame = app.layout('id:tf-area-input')?.height
  const seeded = app.value('id:tf-area-input') ?? ''
  await app.type('id:tf-area-input', ' Additional text that would grow an ordinary multiline field.')
  await app.wait(50)
  expect(app.texts().find(t => t.startsWith('area-height:'))).toBe(before)
  expect(app.layout('id:tf-area-input')?.height).toBe(frame)
  expect(app.value('id:tf-area-input')).toBe(`${seeded} Additional text that would grow an ordinary multiline field.`)
})

test('error icon: a caller trailing control wins the slot and receives its press', async () => {
  const app = await open('../../fixtures/text-field.tsx', { clock: {} })
  expect(app.shows('id:tf-error-trailing-error-icon')).toBe(false)
  expect(app.shows('role:button[Retry]')).toBe(true)
  await app.press('id:tf-error-trailing-action')
  await app.waitFor('text:trailing-presses: 1')
})
