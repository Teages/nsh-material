/**
 * Overview playground tests: the wiring of its `render` — the subject's test
 * id, the preset it names and the press it reports. The springs themselves are
 * the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject names the scheme and spring the knobs choose', async () => {
  const app = await openPlayground('./App.tsx', { motionScheme: 'standard', spring: 'slowSpatial' })
  expect(app.shows('id:subject')).toBe(true)
  expect(app.texts()).toContain('Slow spatial · standard')
})

test('a press reaches the strip', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('the spring example includes a spatial and an effects preset', async () => {
  const app = await openPlayground('./App.tsx', { view: 'spring' })
  expect(app.shows('id:example-spring')).toBe(true)
  expect(app.shows('id:subject-fastspatial')).toBe(true)
  expect(app.shows('id:subject-sloweffects')).toBe(true)
})
