/**
 * Dynamic color + custom brand catalog demos: driven through the REAL entries mounted in the real catalog app.
 *
 * Proves the demos are not decorative: the content-based demo derives its
 * source from the cover's own pixels (the same buffer the demo renders),
 * pressing another cover changes the generated scheme AND the real
 * Button's label color; the user-generated demo regenerates from a chosen
 * source; the brand demo switches real role maps.
 *
 * The expected role values are recomputed here with the public
 * `createColorScheme` API from the source the demo displays, so the test
 * fails if the demo hardcodes a scheme or stops feeding real pixels.
 * EVIDENCE BOUNDARY: swatch backgrounds cannot be read headlessly; each
 * swatch renders its exact role hex as text, which is asserted instead.
 */

import { createColorScheme, sourceColorFromPixels } from '@teages/native-shell-material'

import { describe, expect, open, test } from 'nsh/test'
import { entry as customBrand } from '../src/entries/styles/custom-brand-color'
import { entry as dynamicColor } from '../src/entries/styles/dynamic-color'
import { computeStatus } from '../src/model'

/** Opens one Styles entry's detail page in the medium (rail) layout. */
async function openEntry(id: string, colorScheme: 'light' | 'dark' = 'light') {
  const app = await open('../src/App.tsx', {
    clock: {},
    width: 700,
    height: 900,
    colorScheme,
  })
  await app.press('id:rail-styles')
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

/** The demo's own displayed source text, e.g. "Cover Lagoon · source #1a3a74". */
function findSource(app: { texts: () => string[] }, prefix: string): string {
  const line = app.texts().find(text => text.startsWith(prefix))
  expect(line).not.toBe(undefined)
  const match = /#([0-9a-f]{6})/.exec(line!)
  expect(match).not.toBe(null)
  return `#${match![1]}`
}

describe('dynamic color demos', () => {
  test('both examples are real demos (entry is ready)', () => {
    expect(computeStatus(dynamicColor)).toBe('ready')
  })

  test('content-based: source comes from the cover pixels; next cover regenerates', async () => {
    const app = await openEntry('dynamic-color')

    // Both examples render with their stable test IDs.
    expect(app.shows('id:demo-dynamic-color-source')).toBe(true)
    expect(app.shows('id:demo-dynamic-color-preview')).toBe(true)
    expect(app.shows('id:demo-dynamic-color-user-source')).toBe(true)

    const firstSource = findSource(app, 'Cover Lagoon')
    const first = createColorScheme(firstSource, { variant: 'content' })
    // The rendered swatch caption is the scheme's exact role value.
    expect(app.texts()).toContain(`primary ${first.light.primary}`)
    expect(app.spanStyle('id:demo-dynamic-color-button >> text:Primary action').color).toBe(
      `${first.light.onPrimary}ff`,
    )

    // The demo exposes the source it derived from the cover's pixels; the
    // public extraction path on the same content must agree (not a
    // hardcoded scheme). The Lagoon cover is 12 opaque RGBA pixels.
    const lagoon: number[] = [
      18,
      58,
      116,
      255,
      18,
      58,
      116,
      255,
      18,
      58,
      116,
      255,
      52,
      148,
      176,
      255,
      18,
      58,
      116,
      255,
      52,
      148,
      176,
      255,
      52,
      148,
      176,
      255,
      236,
      96,
      64,
      255,
      28,
      92,
      140,
      255,
      52,
      148,
      176,
      255,
      242,
      194,
      72,
      255,
      242,
      194,
      72,
      255,
    ]
    expect(sourceColorFromPixels(lagoon)).toBe(firstSource)

    await app.press('id:demo-dynamic-color-next')
    await app.waitUntil(() => app.texts().some(text => text.startsWith('Cover Orchard')))
    const secondSource = findSource(app, 'Cover Orchard')
    expect(secondSource).not.toBe(firstSource)
    const second = createColorScheme(secondSource, { variant: 'content' })
    expect(second.light.primary).not.toBe(first.light.primary)
    expect(app.texts()).toContain(`primary ${second.light.primary}`)
    expect(app.spanStyle('id:demo-dynamic-color-button >> text:Primary action').color).toBe(
      `${second.light.onPrimary}ff`,
    )
  })

  test('dark appearance: the preview reads the same scheme\'s dark role map', async () => {
    const app = await openEntry('dynamic-color', 'dark')
    const source = findSource(app, 'Cover Lagoon')
    const dark = createColorScheme(source, { variant: 'content' })
    expect(app.texts()).toContain(`primary ${dark.dark.primary}`)
    expect(app.spanStyle('id:demo-dynamic-color-button >> text:Primary action').color).toBe(
      `${dark.dark.onPrimary}ff`,
    )

    // The user-generated preview follows the same appearance rule.
    const userSource = findSource(app, 'Source #')
    const userDark = createColorScheme(userSource, { variant: 'tonalSpot' })
    expect(app.texts()).toContain(`primary ${userDark.dark.primary}`)
    expect(app.spanStyle('id:demo-dynamic-color-user-button >> text:Apply').color).toBe(
      `${userDark.dark.onPrimary}ff`,
    )
  })

  test('user-generated: choosing a source regenerates the scheme at runtime', async () => {
    const app = await openEntry('dynamic-color')
    const initial = findSource(app, 'Source #')
    const initialScheme = createColorScheme(initial, { variant: 'tonalSpot' })
    expect(app.texts()).toContain(`primary ${initialScheme.light.primary}`)
    expect(app.spanStyle('id:demo-dynamic-color-user-button >> text:Apply').color).toBe(
      `${initialScheme.light.onPrimary}ff`,
    )

    await app.press('id:demo-dynamic-color-user-teal')
    await app.waitFor('text:Source #00696e')
    const teal = createColorScheme('#00696e', { variant: 'tonalSpot' })
    expect(teal.light.primary).not.toBe(initialScheme.light.primary)
    expect(app.texts()).toContain(`primary ${teal.light.primary}`)
    expect(app.texts()).toContain(`surface ${teal.light.surface}`)
    expect(app.spanStyle('id:demo-dynamic-color-user-button >> text:Apply').color).toBe(
      `${teal.light.onPrimary}ff`,
    )

    await app.press('id:demo-dynamic-color-user-ember')
    await app.waitFor('text:Source #b3261e')
    const ember = createColorScheme('#b3261e', { variant: 'tonalSpot' })
    expect(app.texts()).toContain(`primary ${ember.light.primary}`)
    expect(app.spanStyle('id:demo-dynamic-color-user-button >> text:Apply').color).toBe(
      `${ember.light.onPrimary}ff`,
    )
  })
})

describe('custom brand demo', () => {
  test('the example is a real demo (entry is ready)', () => {
    expect(computeStatus(customBrand)).toBe('ready')
  })

  test('switching brand changes the scoped roles and real component colors', async () => {
    const app = await openEntry('custom-brand-color')
    expect(app.shows('id:demo-custom-brand-source')).toBe(true)

    const acme = createColorScheme('#0061a4', { variant: 'tonalSpot' })
    expect(app.texts()).toContain(`Brand Acme Blue · source #0061a4`)
    expect(app.texts()).toContain(`primary ${acme.light.primary}`)
    expect(app.spanStyle('id:demo-custom-brand-button >> text:Primary').color).toBe(
      `${acme.light.onPrimary}ff`,
    )

    await app.press('id:demo-custom-brand-verde')
    await app.waitFor('text:Brand Verde · source #2e7d32')
    const verde = createColorScheme('#2e7d32', { variant: 'tonalSpot' })
    expect(verde.light.primary).not.toBe(acme.light.primary)
    expect(app.texts()).toContain(`primary ${verde.light.primary}`)
    expect(app.texts()).toContain(`inversePrimary ${verde.light.inversePrimary}`)
    expect(app.spanStyle('id:demo-custom-brand-button >> text:Primary').color).toBe(
      `${verde.light.onPrimary}ff`,
    )

    await app.press('id:demo-custom-brand-ember')
    await app.waitFor('text:Brand Ember · source #b3261e')
    const ember = createColorScheme('#b3261e', { variant: 'tonalSpot' })
    expect(app.texts()).toContain(`primary ${ember.light.primary}`)
    expect(app.spanStyle('id:demo-custom-brand-button >> text:Primary').color).toBe(
      `${ember.light.onPrimary}ff`,
    )
  })
})
