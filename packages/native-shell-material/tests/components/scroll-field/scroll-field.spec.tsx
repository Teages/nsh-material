// ---------------------------------------------------------------------------
// ScrollField (src/components/scroll-field/index.tsx) — the generic wrapping wheel.
// Layers: pure index/geometry pins, the token DEFINITION tree, real drag/tap/
// disabled/dynamic-prop interactions through the fixture's own captions.
// The md.comp.scrollField color/typography rows are DECLARED in
// ./scroll-field/tokens.ts: their resolution — light, dark or themed — is the
// token core's contract (tests/foundation/component-tokens.spec.tsx,
// material-theme.spec.tsx) and their addresses are guarded by
// tests/foundation/token-naming.spec.tsx.
// ---------------------------------------------------------------------------

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import {
  normalizeScrollFieldIndex,
  scrollFieldIndexAfterDrag,
  scrollFieldRowTop,
  scrollFieldVisibleOffsets,
} from '../../../src/components/scroll-field'

import { withAlpha } from '../../../src/foundation/style'
import { BASELINE_COLOR } from '../../../src/foundation/theme/baseline'

const round3 = (n: number): number => Math.round(n * 1000) / 1000

test('scroll field: index normalization wraps negative and overflowing values', () => {
  expect(normalizeScrollFieldIndex(3, 10)).toBe(3)
  expect(normalizeScrollFieldIndex(10, 10)).toBe(0)
  expect(normalizeScrollFieldIndex(-1, 10)).toBe(9)
  expect(normalizeScrollFieldIndex(-11, 10)).toBe(9)
  expect(normalizeScrollFieldIndex(undefined, 10)).toBe(0)
  expect(normalizeScrollFieldIndex(4, 0)).toBe(0)
})

test('scroll field: a drag moves one row per item height and wraps at both ends', () => {
  // Positive delta = finger up = later options.
  expect(scrollFieldIndexAfterDrag(0, 52, 52, 10)).toBe(1)
  expect(scrollFieldIndexAfterDrag(0, 60, 52, 10)).toBe(1)
  expect(scrollFieldIndexAfterDrag(0, 104, 52, 10)).toBe(2)
  expect(scrollFieldIndexAfterDrag(9, 52, 52, 10)).toBe(0)
  expect(scrollFieldIndexAfterDrag(0, -52, 52, 10)).toBe(9)
  expect(scrollFieldIndexAfterDrag(3, 0, 52, 10)).toBe(3)
  // Garbage metrics resolve to the token item height.
  expect(scrollFieldIndexAfterDrag(0, 52, 0, 10)).toBe(1)
})

test('scroll field: rows are centered on the box, and the visible window covers it', () => {
  // 120 box / 52 row: the selected row's top is (120 - 52) / 2 = 34.
  expect(scrollFieldRowTop(0, 52, 120)).toBe(34)
  expect(scrollFieldRowTop(1, 52, 120)).toBe(86)
  expect(round3(scrollFieldRowTop(-1, 52, 120))).toBe(-18)
  const offsets = scrollFieldVisibleOffsets(120, 52)
  expect(offsets).toContain(0)
  expect(offsets).toContain(-3)
  expect(offsets).toContain(3)
  expect(offsets[0]).toBeLessThan(0)
  expect(offsets[offsets.length - 1]).toBeGreaterThan(0)
})

test('theme: the mounted field resolves container/content/selected and the 0.38 disabled rows', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/scroll-field.tsx', { clock: {} })
  await app.waitFor('id:sf-colors')
  const light: Record<string, string> = BASELINE_COLOR.light
  /** The role's value as the component paints it (the baseline hex form). */
  const tokenHex = (name: string): string => light[name].toLowerCase()
  const container = tokenHex('surfaceContainerLowest')
  const content = tokenHex('outline')
  const selected = tokenHex('onSurface')
  const text = app.texts().find(entry => entry.startsWith('container:')) ?? ''
  expect(text).toContain(`container:${container}`)
  expect(text).toContain(`content:${content}`)
  expect(text).toContain(`selected:${selected}`)
  expect(text).toContain(`disabledContainer:${withAlpha(container, 0.38)}`)
  expect(text).toContain(`disabledContent:${withAlpha(selected, 0.38)}`)
})

test('scroll field interaction: drag moves by rows, tap selects, and the wheel wraps', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/scroll-field.tsx', { clock: {} })
  await app.waitFor('id:sf-basic')
  expect(app.texts()).toContain('basic:3')
  await app.drag('id:sf-basic', { y: -60 })
  expect(app.texts()).toContain('basic:4')
  await app.press('id:sf-basic-5')
  expect(app.texts()).toContain('basic:5')

  // Wrap: 4 -> 0 on a +1-row drag.
  expect(app.texts()).toContain('wrap:4')
  await app.drag('id:sf-wrap', { y: -60 })
  expect(app.texts()).toContain('wrap:0')
  await app.press('id:sf-wrap-1')
  expect(app.texts()).toContain('wrap:1')
})

test('scroll field interaction: hour/minute and value/unit fields report through onChange', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/scroll-field.tsx', { clock: {} })
  await app.waitFor('id:sf-hour')
  expect(app.texts()).toContain('09:30')
  await app.drag('id:sf-hour', { y: -60 })
  expect(app.texts()).toContain('10:30')
  await app.drag('id:sf-minute', { y: -60 })
  expect(app.texts()).toContain('10:31')
  expect(app.texts()).toContain('5 g')
  await app.drag('id:sf-unit', { y: -60 })
  expect(app.texts()).toContain('5 kg')
  await app.press('id:sf-value-4')
  expect(app.texts()).toContain('4 kg')
})

test('scroll field interaction: disabled refuses, dynamic value re-renders', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/scroll-field.tsx', { clock: {} })
  await app.waitFor('id:sf-disabled')
  expect(app.texts()).toContain('disabled:7')
  await app.drag('id:sf-disabled', { y: -60 })
  expect(app.texts()).toContain('disabled:7')

  expect(app.texts()).toContain('dynamic:2')
  await app.press('id:sf-dynamic-set')
  expect(app.texts()).toContain('dynamic:8')
})
