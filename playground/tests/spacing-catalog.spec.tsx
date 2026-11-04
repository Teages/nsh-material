/**
 * Spacing catalog entry (Styles) — the released page, driven as a user does.
 *
 * The default headless viewport is compact; the Styles destination is the
 * rail item `rail-styles` at 700 pt (medium), so the test opens there first.
 *
 * What is proven:
 * 1. the entry is READY by derivation (its only example attaches a Demo) and
 *    presses through the catalog to a real detail page: the example panel is
 *    present, the page- and example-level placeholders are not;
 * 2. every official `md.sys.measurement.space*` token renders a row whose
 *    bar width IS the token (the demo draws `spacing(token)`);
 * 3. the demo's measured captions (onLayout of token-sized views) report the
 *    official values, and a second token reports a different one — the
 *    assertion discriminates instead of matching any number.
 *
 * The scale itself is pinned value-for-value in tests/foundation/spacing.spec.tsx; this
 * suite proves the catalog page renders it.
 */

import { SPACING_TOKENS } from '@teages/native-shell-material'

import { open } from 'nsh/test'
import { describe, expect, test } from 'vitest'
import { entry } from '../src/entries/styles/spacing'
import { computeStatus } from '../src/model'

/** Opens the Spacing entry's detail page in the medium (rail) layout. */
async function openSpacing() {
  const app = await open('./playground/src/App.tsx', { clock: {}, width: 700, height: 900 })
  await app.press('id:rail-styles')
  await app.press('id:entry-spacing')
  await app.waitFor('id:detail-page')
  return app
}

describe('spacing catalog entry', () => {
  test('the entry is ready and its only example is a real demo', () => {
    expect(computeStatus(entry)).toBe('ready')
    expect(entry.section).toBe('styles')
    expect(entry.spec).toBe('styles/spacing/overview')
    expect(entry.examples.length).toBe(1)
    expect(entry.examples[0].id).toBe('tokens')
    expect(typeof entry.examples[0].Demo).toBe('function')
    // The scale the demo renders is the library's public table.
    expect(SPACING_TOKENS.length).toBe(14)
  })

  test('pressing the entry shows the demo panel and no placeholder', async () => {
    const app = await openSpacing()
    expect(app.shows('id:example-spacing-tokens')).toBe(true)
    expect(app.shows('id:not-implemented-spacing-tokens')).toBe(false)
    expect(app.shows('id:not-implemented-page')).toBe(false)
    expect(app.shows('id:demo-spacing-tokens')).toBe(true)
    expect(app.shows('id:demo-spacing-applied')).toBe(true)
  })

  test('every official spacing token has a row in the scale', async () => {
    const app = await openSpacing()
    for (const token of SPACING_TOKENS) {
      expect(`${token.name}: ${app.shows(`id:demo-spacing-token-${token.name}`)}`).toBe(
        `${token.name}: true`,
      )
    }
    // The two ends of the officially published range are rendered too, not
    // only the middle of it.
    expect(app.shows('text:0 pt')).toBe(true)
    expect(app.shows('text:72 pt')).toBe(true)
  })

  test('the demo\'s measured captions report the official values', async () => {
    const app = await openSpacing()
    // onLayout → caption: the laid-out width of the space400 and space600
    // token bars, i.e. the engine's own geometry.
    await app.waitFor('text:space400 32 pt')
    await app.waitFor('text:space600 48 pt')
    // Discriminating: the two tokens differ, and neither reports the other's
    // value (a demo that hardcoded one number would fail here).
    expect(app.shows('text:space400 48 pt')).toBe(false)
    expect(app.shows('text:space600 32 pt')).toBe(false)
    expect(app.shows('text:space400 16 pt')).toBe(false)
  })
})
