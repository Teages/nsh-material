/**
 * Scrollbar playground tests: the wiring of its `render` — the subject takes
 * the playground's test id, the bar's visibility reaches the event strip, and
 * the fade, thickness and orientation knobs reach it. The bar's own geometry
 * and its token colour are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject takes the playground test id, and its bar draws over the content', async () => {
  const app = await openPlayground('./App.tsx', { fade: false })
  expect(app.shows('id:subject')).toBe(true)
  expect(app.shows('id:subject-bar')).toBe(true)
  await app.waitFor('text:onScrollbarVisibilityChange true')
})

test('the fade knob decides whether the bar is shown while the content overflows', async () => {
  const fading = await openPlayground('./App.tsx', { fade: true })
  await fading.waitFor('text:onScrollbarVisibilityChange false')

  const held = await openPlayground('./App.tsx', { fade: false })
  await held.waitFor('text:onScrollbarVisibilityChange true')
})

test('the thickness knob sets the thumb across its track, and a horizontal area turns it on its side', async () => {
  const thin = await openPlayground('./App.tsx', { fade: false, thickness: 2 })
  expect(thin.layout('id:subject-bar-thumb')?.width).toBe(2)

  const thick = await openPlayground('./App.tsx', { fade: false, thickness: 8 })
  expect(thick.layout('id:subject-bar-thumb')?.width).toBe(8)

  const horizontal = await openPlayground('./App.tsx', { fade: false, horizontal: true })
  expect(horizontal.layout('id:subject-bar-thumb')?.height).toBe(4)
})

test('long content makes the three minimum-thumb examples distinguishable', async () => {
  const app = await openPlayground('./App.tsx', { view: 'thumb-min-length' }, { width: 1280 })
  const [small, medium, large] = [8, 24, 48].map(min => app.layout(`id:subject-${min}-bar-thumb`)!.height)
  expect(small).toBeLessThan(medium!)
  expect(medium).toBeLessThan(large!)
})
