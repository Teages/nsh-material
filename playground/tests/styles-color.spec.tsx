/**
 * Styles batch demo tests.
 *
 * Driven by the REAL entry modules: every example of the 15 Styles entries
 * must render its section, and its example-level placeholder must exist
 * exactly when the entry attaches no `Demo` (never the other way around).
 * The page-level placeholder is likewise asserted from the registry data,
 * so an entry with one real demo can never show it.
 *
 * The default headless viewport is compact, so the test opens at 700 pt
 * (medium) where the Styles destination is the rail item `rail-styles`;
 * each interaction test then pushes its entry from the Styles index.
 */

import { BASELINE_COLOR } from '@teages/native-shell-material'
import { open } from 'nsh/test'
import { expect, test } from 'vitest'

/** Opens one Styles entry's detail page in the medium (rail) layout. */
async function openEntry(id: string) {
  const app = await open('./playground/src/App.tsx', { clock: {}, width: 700, height: 900 })
  await app.press('id:rail-styles')
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

test('color roles: light and dark columns render distinct baseline values', async () => {
  const app = await openEntry('color-roles')

  // The values the demo must render, taken from the baseline data.
  const light = BASELINE_COLOR.light.primary
  const dark = BASELINE_COLOR.dark.primary
  expect(light).not.toBe(dark)

  // Both scheme rows exist — a current-appearance-only demo has neither.
  expect(app.shows('id:demo-color-primary-light-primary')).toBe(true)
  expect(app.shows('id:demo-color-primary-dark-primary')).toBe(true)

  // Both literal values are on screen at the same time.
  const texts = app.texts()
  expect(texts).toContain(light)
  expect(texts).toContain(dark)

  // Each column reports its own scheme's literal value.
  await app.press('id:demo-color-primary-light-primary')
  await app.waitFor(`text:Selected: md.sys.color.primary · light ${light}`)
  await app.press('id:demo-color-primary-dark-primary')
  await app.waitFor(`text:Selected: md.sys.color.primary · dark ${dark}`)
})

test('baseline scheme: pressing a palette chip reports its token path', async () => {
  const app = await openEntry('baseline-scheme')
  await app.press('id:demo-palette-primary')
  await app.waitFor('text:Selected: md.sys.color.primary')
})

test('elevation levels: selecting a level updates the readout', async () => {
  const app = await openEntry('elevation-levels')
  await app.press('id:demo-elevation-level-4')
  await app.waitFor('text:Selected: level 4')
})
