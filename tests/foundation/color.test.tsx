/**
 * Dynamic color — algorithm pins + real provider behavior.
 *
 * Part 1 pins the vendored official algorithm (HCT/CAM16, tonal palette,
 * scheme roles, Celebi+Score extraction) to expected values copied from
 * the upstream tests at the pinned commit
 * bd811e4ca2ab94c4ce3cadc89c19b1820b9704b3:
 * - hct/hct_test.ts (CAM16 channel + HCT round-trip values)
 * - palettes/palettes_test.ts (blue tonal palette tones)
 * - quantize/quantizer_celebi_test.ts (single/mixed buffers)
 * - dynamiccolor/color_spec_2021.ts (primary = tone 40 light / 80 dark,
 *   onPrimary = tone 100 light / 20 dark) as EXTENDED by
 *   color_spec_2025.ts / color_spec_2026.ts (the default delegate; the
 *   primary tone follows the source at chroma > 12)
 * The scheme-role expected values below were produced by running the
 * pinned upstream TypeScript itself (`bun` against /tmp/mcu/typescript)
 * and are copied here verbatim; the port must reproduce them exactly.
 *
 * Part 2 drives the real provider fixture: Buttons and Text under nested
 * scheme providers (`schemeTheme(createColorScheme(seed), appearance)`), and
 * under a provider that passes the BASELINE layers again — asserting
 * spanStyle colors change with the provided scheme, a nested provider stays
 * independent, a baseline provider reads the baseline wherever it sits, and
 * the appearance the caller picks is the one the provider renders.
 * EVIDENCE BOUNDARY: the
 * headless API reads text span colors (not container backgrounds), so the
 * provider assertions use label/Text colors — real component colors from
 * the scoped `md.sys.color` nodes — and the demos' swatch backgrounds are
 * asserted through the hex captions they render.
 */

import { describe, expect, open, test } from 'nsh/test'

import { Hct, QuantizerCelebi, TonalPalette } from '../../src/color'
import { BASELINE_COLOR } from '../../src/foundation/theme/baseline'
import {
  createColorScheme,
  schemeRole,
  sourceColorFromPixels,
} from '../../src/foundation/theme/color-scheme'
import { ROLE_NAMES } from '../../src/foundation/token/keys'

/** Absolute tolerance check (nsh/test has no toBeCloseTo). */
function close(actual: number, expected: number, tolerance: number) {
  expect(Math.abs(actual - expected) <= tolerance).toBe(true)
}

/** Upstream palette test: TonalPalette.fromInt(0xff0000ff).tone(t). */
const BLUE_TONES: Array<[number, number]> = [
  [100, 0xFFFFFFFF],
  [95, 0xFFF1EFFF],
  [90, 0xFFE0E0FF],
  [80, 0xFFBEC2FF],
  [70, 0xFF9DA3FF],
  [60, 0xFF7C84FF],
  [50, 0xFF5A64FF],
  [40, 0xFF343DFF],
  [30, 0xFF0000EF],
  [20, 0xFF0001AC],
  [10, 0xFF00006E],
  [0, 0xFF000000],
]

describe('color algorithm (official pins)', () => {
  test('HCT round-trips ARGB and reproduces the official CAM16 channels', () => {
    const green = Hct.fromInt(0xFF00FF00)
    expect(green.toInt()).toBe(0xFF00FF00)
    // hct_test.ts: HCT.fromInt(GREEN).
    close(green.hue, 142.139, 0.005)
    close(green.chroma, 108.41, 0.005)
    close(green.tone, 87.737, 0.005)

    const blue = Hct.fromInt(0xFF0000FF)
    expect(blue.toInt()).toBe(0xFF0000FF)
    close(blue.hue, 282.788, 0.005)
    close(blue.chroma, 87.23, 0.005)
    close(blue.tone, 32.302, 0.005)

    // Every toned color round-trips too (HCT → ARGB → HCT tone).
    for (const tone of [0, 10, 20, 40, 50, 80, 90, 100]) {
      const hct = Hct.from(280, 60, tone)
      close(Hct.fromInt(hct.toInt()).tone, tone, 1.5)
    }
  })

  test('tonal palette reproduces every official blue tone', () => {
    const blue = TonalPalette.fromInt(0xFF0000FF)
    for (const [tone, argb] of BLUE_TONES) {
      expect(blue.tone(tone)).toBe(argb)
    }
  })

  test('tonalSpot scheme maps all 35 roles to the official tones', () => {
    const scheme = createColorScheme('#0000ff')
    expect(scheme.source).toBe('#0000ff')
    expect(scheme.variant).toBe('tonalSpot')
    expect(scheme.contrast).toBe(0)
    // All 35 roles (34 baseline + shadow), both appearances, defined.
    expect(ROLE_NAMES.length).toBe(35)
    for (const name of ROLE_NAMES) {
      expect(typeof scheme.light[name]).toBe('string')
      expect(typeof scheme.dark[name]).toBe('string')
      expect(scheme.light[name]).toMatch(/^#[0-9a-f]{6}$/)
      expect(scheme.dark[name]).toMatch(/^#[0-9a-f]{6}$/)
    }
    // Pinned upstream runtime output for the same seed (see header).
    expect(scheme.light.primary).toBe('#555992')
    expect(scheme.dark.primary).toBe('#bec2ff')
    expect(scheme.light.onPrimary).toBe('#ffffff')
    expect(scheme.dark.onPrimary).toBe('#272b60')
    expect(scheme.light.primaryContainer).toBe('#e0e0ff')
    expect(scheme.dark.primaryContainer).toBe('#3e4278')
    expect(scheme.light.secondary).toBe('#5c5d72')
    expect(scheme.light.surface).toBe('#fbf8ff')
    expect(scheme.dark.surface).toBe('#131318')
    expect(scheme.light.outline).toBe('#777680')
    expect(scheme.light.inversePrimary).toBe('#bec2ff')
    // schemeRole is a pure lookup, not appearance-frozen.
    expect(schemeRole(scheme, 'primary', false)).toBe('#555992')
    expect(schemeRole(scheme, 'primary', true)).toBe('#bec2ff')
  })

  test('contrast and variants change the generated roles', () => {
    const standard = createColorScheme('#0000ff')
    const low = createColorScheme('#0000ff', { contrast: -1 })
    const high = createColorScheme('#0000ff', { contrast: 1 })
    expect(low.light.primary).toBe('#6c70aa')
    expect(high.light.primary).toBe('#22265c')
    // Contrast is clamped to the official -1..1 range.
    expect(createColorScheme('#0000ff', { contrast: -5 }).light.primary).toBe(
      low.light.primary,
    )
    expect(createColorScheme('#0000ff', { contrast: 5 }).light.primary).toBe(
      high.light.primary,
    )

    const content = createColorScheme('#0000ff', { variant: 'content' })
    const expressive = createColorScheme('#0000ff', { variant: 'expressive' })
    expect(content.variant).toBe('content')
    expect(content.light.primary).not.toBe(standard.light.primary)
    expect(expressive.light.tertiary).not.toBe(standard.light.tertiary)
    // Content keeps the source itself in primaryContainer (pinned output).
    expect(content.light.primary).toBe('#0001bb')
    expect(content.light.primaryContainer).toBe('#0000ff')
  })

  test('sourceColorFromPixels is the official Celebi + Score path', () => {
    // quantizer_celebi_test.ts single-color buffers.
    const red = QuantizerCelebi.quantize([0xFFFF0000], 128)
    expect(red.size).toBe(1)
    expect(red.get(0xFFFF0000)).toBe(1)
    expect(red.get(0xFF00FF00)).toBe(undefined)

    const solidGreen = Array.from<number>({ length: 64 }).fill(0).flatMap(() => [0, 255, 0, 255])
    expect(sourceColorFromPixels(solidGreen, { format: 'rgba' })).toBe('#00ff00')

    // 70% blue / 30% red: Score ranks the dominant hue first.
    const mixed: number[] = []
    for (let i = 0; i < 70; i++) mixed.push(0, 0, 255, 255)
    for (let i = 0; i < 30; i++) mixed.push(255, 0, 0, 255)
    expect(sourceColorFromPixels(mixed, { format: 'rgba' })).toBe('#0000ff')

    // Different content produces a different source (content-based).
    const magenta: number[] = []
    for (let i = 0; i < 100; i++) magenta.push(255, 0, 255, 255)
    expect(sourceColorFromPixels(magenta, { format: 'rgba' })).toBe('#ff00ff')
    expect(sourceColorFromPixels(magenta, { format: 'rgba' })).not.toBe(
      sourceColorFromPixels(mixed, { format: 'rgba' }),
    )

    // RGBA: transparent pixels are skipped (upstream image behaviour).
    expect(sourceColorFromPixels([255, 0, 0, 0, 0, 0, 255, 255], { format: 'rgba' })).toBe(
      '#0000ff',
    )
    // Opaque red + transparent blue: the transparent pixel is skipped, red wins.
    expect(sourceColorFromPixels([255, 0, 0, 255, 0, 0, 255, 0], { format: 'rgba' })).toBe(
      '#ff0000',
    )
    // RGB: every pixel is opaque (6 bytes: length divisible by 3, not 4).
    expect(sourceColorFromPixels([0, 255, 0, 0, 255, 0], { format: 'rgb' })).toBe('#00ff00')
    expect(sourceColorFromPixels([])).toBe(undefined)
    expect(sourceColorFromPixels([255, 0, 0, 0], { format: 'rgba' })).toBe(undefined)
    // A declared format whose channel count does not divide the length
    // throws, naming the format: no length-based guessing.
    expect(() => sourceColorFromPixels([1, 2, 3, 4, 5, 6], { format: 'rgba' })).toThrow(
      'RGBA buffer length 6 must be divisible by 4',
    )
    expect(() => sourceColorFromPixels([1, 2, 3, 4, 5], { format: 'rgb' })).toThrow(
      'RGB buffer length 5 must be divisible by 3',
    )
  })

  test('explicit layout: 12-byte RGB blue is never guessed as RGBA', () => {
    // Four opaque blue RGB pixels. The OLD length heuristic saw 12 % 4 === 0
    // first, read three RGBA pixels, skipped two as "alpha 0" and returned
    // the last channel group as RED — this assertion fails on that code.
    const blueRgb = [
      0,
      0,
      255,
      0,
      0,
      255,
      0,
      0,
      255,
      0,
      0,
      255,
    ]
    expect(sourceColorFromPixels(blueRgb, { format: 'rgb' })).toBe('#0000ff')
    expect(sourceColorFromPixels(blueRgb, { format: 'rgb' })).not.toBe('#ff0000')

    // The SAME 12 bytes honestly declared RGBA: the first two pixels have
    // alpha 0 and are filtered; the third is opaque red.
    expect(sourceColorFromPixels(blueRgb, { format: 'rgba' })).toBe('#ff0000')
    expect(sourceColorFromPixels(blueRgb, { format: 'rgba' })).not.toBe(
      sourceColorFromPixels(blueRgb, { format: 'rgb' }),
    )

    // Four opaque blue RGBA pixels (16 bytes, alpha 255) → blue, and the
    // default layout is RGBA, so omitting `format` gives the same value.
    const blueRgba = [
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      255,
      255,
    ]
    expect(sourceColorFromPixels(blueRgba, { format: 'rgba' })).toBe('#0000ff')
    expect(sourceColorFromPixels(blueRgba)).toBe('#0000ff')
    expect(sourceColorFromPixels(blueRgba)).toBe(
      sourceColorFromPixels(blueRgba, { format: 'rgba' }),
    )
  })
})

describe('baseline color data', () => {
  const SETS = [
    'light',
    'dark',
    'lightMediumContrast',
    'lightHighContrast',
    'darkMediumContrast',
    'darkHighContrast',
  ] as const

  test('every value of every appearance and contrast level is a hex color', () => {
    for (const set of SETS) {
      for (const [role, value] of Object.entries(BASELINE_COLOR[set])) {
        expect(`${set} ${role}: ${/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)}`).toBe(
          `${set} ${role}: true`,
        )
      }
    }
  })

  test('the two appearances are distinct (a copied scheme would hide dark-mode bugs)', () => {
    const identical = Object.keys(BASELINE_COLOR.light).filter(
      role => BASELINE_COLOR.light[role as keyof typeof BASELINE_COLOR.light]
        === BASELINE_COLOR.dark[role as keyof typeof BASELINE_COLOR.dark],
    )
    // `scrim` and `shadow` are the two roles the spec paints the same black
    // in both schemes; any OTHER match means one appearance was copied from
    // the other.
    expect(identical.join(',')).toBe('scrim,shadow')
  })

  test('raising the contrast level raises the contrast of text and outlines on surface', () => {
    const luminance = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
        return c <= 0.03928
          ? c / 12.92
          : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ratio = (a: string, b: string): number => {
      const [hi, lo] = [
        luminance(a),
        luminance(b),
      ].sort((x, y) => y - x)
      return (hi + 0.05) / (lo + 0.05)
    }
    for (const mode of ['light', 'dark'] as const) {
      const levels = [BASELINE_COLOR[mode], BASELINE_COLOR[`${mode}MediumContrast`], BASELINE_COLOR[`${mode}HighContrast`]]
      for (const role of ['onSurfaceVariant', 'outline', 'outlineVariant'] as const) {
        const [standard, medium, high] = levels.map(set => ratio(set[role], set.surface))
        expect(`${mode} ${role}: ${standard < medium && medium < high}`).toBe(`${mode} ${role}: true`)
      }
    }
  })
})

describe('the provided scheme layers', () => {
  /** The label color a filled Button resolves from the scheme. */
  const scoped = createColorScheme('#6750a4')
  const inner = createColorScheme('#ff0000')
  const baseOnPrimary = (`${BASELINE_COLOR.light.onPrimary}ff`).toLowerCase()

  test('components follow the provided scheme; the baseline provider reads the baseline', async () => {
    const app = await open('../fixtures/color-scheme.tsx', { clock: {} })
    expect(app.spanStyle('id:fx-scoped-button >> text:scoped').color).toBe(
      `${scoped.light.onPrimary}ff`,
    )
    expect(app.spanStyle('id:fx-inner-button >> text:inner').color).toBe(
      `${inner.light.onPrimary}ff`,
    )
    // Outside: the untouched library baseline (byte-identical data value).
    expect(app.spanStyle('id:fx-baseline-button >> text:baseline').color).toBe(baseOnPrimary)
    expect(app.spanStyle('id:fx-baseline-after-button >> text:baseline after').color).toBe(
      baseOnPrimary,
    )
    // The scoped md.sys.color.primary node follows the nearest provider's
    // scheme, not the baseline layers above it.
    expect(app.spanStyle('id:fx-scoped-text >> text:scoped').color).toBe(`${scoped.light.primary}ff`)
    expect(app.spanStyle('id:fx-inner-text >> text:inner').color).toBe(`${inner.light.primary}ff`)
    expect(app.spanStyle('id:fx-outside >> text:outside').color).toBe(
      (`${BASELINE_COLOR.light.primary}ff`).toLowerCase(),
    )
  })

  test('changing the provided layers re-resolves consumers in place', async () => {
    const app = await open('../fixtures/color-scheme.tsx', { clock: {} })
    const next = createColorScheme('#00ff00')
    expect(app.texts()).not.toContain('Source #00ff00')
    await app.press('id:fx-set-source')
    await app.waitFor('text:Source #00ff00')
    expect(app.spanStyle('id:fx-scoped-button >> text:scoped').color).toBe(
      `${next.light.onPrimary}ff`,
    )
    // The nested provider is independent of its parent's change.
    expect(app.spanStyle('id:fx-inner-button >> text:inner').color).toBe(
      `${inner.light.onPrimary}ff`,
    )
    // A sibling outside the provider did not move.
    expect(app.spanStyle('id:fx-baseline-button >> text:baseline').color).toBe(baseOnPrimary)
  })

  test('a provider that re-provides the baseline layers reads them, wherever it sits', async () => {
    const app = await open('../fixtures/color-scheme.tsx', { clock: {} })
    // The toggled provider starts with the inner red scheme.
    expect(app.spanStyle('id:fx-nullable-button >> text:nullable').color).toBe(
      `${inner.light.onPrimary}ff`,
    )
    await app.press('id:fx-toggle-null')
    await app.waitFor('text:nullable: baseline')
    expect(app.spanStyle('id:fx-nullable-button >> text:nullable').color).toBe(baseOnPrimary)
    await app.press('id:fx-toggle-null')
    await app.waitFor('text:nullable: inner')
    expect(app.spanStyle('id:fx-nullable-button >> text:nullable').color).toBe(
      `${inner.light.onPrimary}ff`,
    )
  })

  test('dark appearance reads the scheme\'s dark role map', async () => {
    const app = await open('../fixtures/color-scheme.tsx', {
      clock: {},
      colorScheme: 'dark',
    })
    expect(app.spanStyle('id:fx-scoped-button >> text:scoped').color).toBe(
      `${scoped.dark.onPrimary}ff`,
    )
    expect(app.spanStyle('id:fx-scoped-text >> text:scoped').color).toBe(`${scoped.dark.primary}ff`)
    expect(app.spanStyle('id:fx-baseline-button >> text:baseline').color).toBe(
      (`${BASELINE_COLOR.dark.onPrimary}ff`).toLowerCase(),
    )
    await app.setColorScheme('light')
    await app.waitUntil(
      () => app.spanStyle('id:fx-scoped-button >> text:scoped').color === `${scoped.light.onPrimary}ff`,
    )
  })
})
