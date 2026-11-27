/**
 * Baseline scheme playground tests: the wiring of its `render` — the role and
 * contrast knobs reach the swatch, a press reports the role, and the palette
 * example shows one instance per role. The baseline values themselves are the
 * library's theme data and are never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the role knob reaches the swatch and its token path', async () => {
  const app = await openPlayground('./App.tsx', { role: 'tertiaryContainer' })
  const texts = app.texts()
  expect(texts).toContain('tertiaryContainer')
  expect(texts).toContain('md.sys.color.tertiaryContainer')
})

test('the contrast knob and the stage\'s scheme name the layer shown', async () => {
  const app = await openPlayground('./App.tsx', {
    role: 'primary',
    contrast: 'high',
    scheme: 'dark',
  })
  expect(app.texts()).toContain('dark · high')
})

test('a press reports the role the swatch shows', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onPress primary')
})

test('the palette example shows one instance per role', async () => {
  const app = await openPlayground('./App.tsx', { view: 'palette' })
  expect(app.shows('id:subject-primary')).toBe(true)
  expect(app.shows('id:subject-surfacecontainerhighest')).toBe(true)
})
