/**
 * Spacing tokens: the official `md.sys.measurement.space*` scale, its data
 * file and the `spacing()` helper.
 *
 * What is proven here:
 * 1. DATA — the scale in src/foundation/theme/tokens/spacing.ts is the official one, value
 *    for value and in order, with the system token id each row transcribes
 *    (m3.material.io/styles/spacing/tokens, pinned mirror referenced in that
 *    module's header: the 0x base + the 1x..9x multiples of 8dp + the nested
 *    0.25x/0.5x/0.75x/1.25x/1.5x/1.75x/2.5x/4.5x units — the 18 rows of
 *    androidx `MeasurementTokens.kt`).
 * 2. REAL LAYOUT — `spacing()` drives styles the engine actually lays out:
 *    a token-sized view really measures that many points wide, and a padded
 *    view really adds 2 x the token around identical content. Both are
 *    measured through `onLayout` into a caption: the headless engine exposes
 *    no view-frame read, so a layout assertion belongs in the suite and the
 *    caption IS the geometry assertion. A second token
 *    measures differently, so the assertion discriminates.
 * 3. THE WHOLE SCALE — `spacing()` answers every official token with its dp
 *    value in a mounted app, and a token name switched AFTER mount re-lays
 *    the same view out at the other length.
 * 4. A CONSTANT — the values are design data, not a theme read, so light and
 *    dark resolve identical lengths and switching the appearance at runtime
 *    changes none of them.
 *
 * The fixture is tests/fixtures/spacing.tsx (a real library mount).
 */

import type { SpacingToken } from '../../src/foundation/token/keys'

import { describe, expect, open, test } from 'nsh/test'
import { SPACING_TOKENS } from '../../src/foundation/theme/static'
import { SPACING_SCALE } from '../../src/foundation/theme/tokens/spacing'

/**
 * The official scale, transcribed from the pinned hub page and androidx
 * `MeasurementTokens.kt`: `space0` (0dp), the nested units `space25` (2dp),
 * `space50` (4dp), `space75` (6dp), `space100` (8dp, the 1x base), `space125`
 * (10dp), `space150` (12dp), `space175` (14dp), `space250` (20dp) and
 * `space450` (36dp), and the 2x..9x multiples `space200` (16dp) … `space900`
 * (72dp). The hub defines no other system spacing value; custom units (e.g.
 * `space225`) are a product's own extension and are deliberately absent.
 */
const OFFICIAL = [
  ['space0', 0],
  ['space25', 2],
  ['space50', 4],
  ['space75', 6],
  ['space100', 8],
  ['space125', 10],
  ['space150', 12],
  ['space175', 14],
  ['space200', 16],
  ['space250', 20],
  ['space300', 24],
  ['space400', 32],
  ['space450', 36],
  ['space500', 40],
  ['space600', 48],
  ['space700', 56],
  ['space800', 64],
  ['space900', 72],
] as const satisfies readonly (readonly [SpacingToken, number])[]

/**
 * The union and the pinned table agree in BOTH directions: a name added to
 * `SpacingToken` without an official row fails to compile here.
 */
type UnpinnedToken = Exclude<SpacingToken, (typeof OFFICIAL)[number][0]>
const ALL_TOKENS_PINNED: [UnpinnedToken] extends [never] ? true : false = true

const FIXTURE = '../fixtures/spacing.tsx'

describe('spacing token data', () => {
  test('the token table is the official scale, value for value and in order', () => {
    expect(ALL_TOKENS_PINNED).toBe(true)
    expect(OFFICIAL.length).toBe(18)

    const rows = SPACING_SCALE.map(row => [row.name, row.dp] as const)
    expect(rows).toEqual(OFFICIAL.map(([name, dp]) => [name, dp]))

    for (const row of SPACING_SCALE) {
      // The short name is the system token id minus its prefix: `space100`
      // is `md.sys.measurement.space100`, spelled as the hub prints it.
      const suffix = row.name.replace('space', '')
      expect(row.systemToken).toBe(`md.sys.measurement.space${suffix}`)
      // The scale is linear from the 8dp base; space100 is 1x.
      expect(row.dp).toBe(8 * row.multiplier)
      if (suffix !== '0')
        expect(row.multiplier).toBe(Number(suffix) / 100)
    }
    // `space100` is the base the hub names explicitly: 8dp, 1x.
    expect(SPACING_SCALE.find(row => row.name === 'space100')?.dp).toBe(8)
  })

  test('SPACING_TOKENS mirrors the scale data, in the hub\'s order, with distinct steps', () => {
    expect(SPACING_TOKENS.map(row => row.name)).toEqual(SPACING_SCALE.map(row => row.name))
    expect(SPACING_TOKENS.map(row => row.dp)).toEqual(OFFICIAL.map(([, dp]) => dp))
    expect(SPACING_TOKENS.map(row => row.systemToken)).toEqual(
      SPACING_SCALE.map(row => row.systemToken),
    )
    expect(SPACING_TOKENS.map(row => row.multiplier)).toEqual(
      SPACING_SCALE.map(row => row.multiplier),
    )
    // Ascending, so a scale consumer (bar widths, gap ladders) stays sane.
    for (let i = 1; i < SPACING_TOKENS.length; i += 1) {
      expect(SPACING_TOKENS[i].dp).toBeGreaterThan(SPACING_TOKENS[i - 1].dp)
    }
  })
})

describe('spacing token pipeline (real layout)', () => {
  test('a token width really lays out: space400 measures 32 pt', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // onLayout → caption: the real frame of the token-sized view.
    await app.waitFor('text:sp-bar-400 32')
    // Negative control: a different token, a different width.
    await app.waitFor('text:sp-bar-200 16')
    expect(app.shows('text:sp-bar-400 16')).toBe(false)
    expect(app.shows('text:sp-bar-200 32')).toBe(false)
  })

  test('a token padding adds exactly 2 x space100 around the same content', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // padding: space100 = 8 pt on both sides, measured against an unpadded
    // view holding the same text.
    await app.waitFor('text:sp-pad-diff 16')
    expect(app.shows('text:sp-pad-diff 8')).toBe(false)
    expect(app.shows('text:sp-pad-diff 32')).toBe(false)
  })

  test('spacing() resolves every official token and drives a laid-out width', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // spacing(name) in a mounted app: one caption per official token.
    for (const [name, dp] of OFFICIAL) {
      await app.waitFor(`text:sp-helper-${name} ${dp}`)
    }
    // And through a style object into a real frame: space600 = 48 pt.
    await app.waitFor('text:sp-style-600 48')
    expect(app.shows('text:sp-style-600 56')).toBe(false)
  })

  test('a provider\'s md.sys.measurement override reaches a real laid-out width', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // The fixture nests a MaterialThemeProvider overriding space400 to 20;
    // the same token default lays out 32 in the baseline theme (asserted above),
    // so the 20 proves the override reached the style the engine laid out.
    await app.waitFor('text:sp-scoped-400 20')
    expect(app.shows('text:sp-scoped-400 32')).toBe(false)
  })

  test('a token name switched after mount re-lays the same view out', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // space200 = 16 pt: the first frame.
    await app.waitFor('text:sp-toggle 16')
    await app.press('id:sp-toggle')
    // space700 = 56 pt: the same view, the other token.
    await app.waitFor('text:sp-toggle 56')
    await app.press('id:sp-toggle')
    await app.waitFor('text:sp-toggle 16')
  })
})

describe('spacing tokens in both appearances', () => {
  test('light and dark resolve identical lengths, and a runtime switch keeps them', async () => {
    const light = await open(FIXTURE, { clock: {} })
    await light.waitFor('text:sp-helper 16')
    await light.waitFor('text:sp-style-600 48')
    for (const [name, dp] of OFFICIAL) {
      expect(`${name} light: ${light.shows(`text:sp-helper-${name} ${dp}`)}`).toBe(
        `${name} light: true`,
      )
    }

    const dark = await open(FIXTURE, { clock: {}, colorScheme: 'dark' })
    await dark.waitFor('text:sp-helper 16')
    await dark.waitFor('text:sp-style-600 48')
    for (const [name, dp] of OFFICIAL) {
      expect(`${name} dark: ${dark.shows(`text:sp-helper-${name} ${dp}`)}`).toBe(
        `${name} dark: true`,
      )
    }
    // The lengths do not drift with the appearance: they are constant
    // design data with no light/dark pair to choose between.
    expect(dark.shows('text:sp-helper 32')).toBe(false)
    expect(dark.shows('text:sp-style-600 64')).toBe(false)

    // Switching the appearance at runtime keeps every length.
    await light.setColorScheme('dark')
    expect(light.shows('text:sp-helper 16')).toBe(true)
    expect(light.shows('text:sp-style-600 48')).toBe(true)
    await light.setColorScheme('light')
    expect(light.shows('text:sp-helper 16')).toBe(true)
    expect(light.shows('text:sp-toggle 16')).toBe(true)
  })
})
