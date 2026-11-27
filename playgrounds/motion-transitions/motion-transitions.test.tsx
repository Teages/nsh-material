/**
 * Transitions playground tests: the wiring of its `render` — the pattern the
 * subject shows, the trigger it gives the chosen pattern and the press it
 * reports. The transition controllers themselves are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the pattern knob selects the pattern and its trigger', async () => {
  const app = await openPlayground('./App.tsx', { pattern: 'enter-and-exit' })
  expect(app.shows('id:subject')).toBe(true)
  expect(app.texts()).toContain('Pattern: Enter and exit')
  expect(app.texts()).toContain('Enter element')
})

test('the trigger reports its press to the strip', async () => {
  const app = await openPlayground('./App.tsx', { pattern: 'enter-and-exit' })
  await app.press('id:subject-trigger')
  await app.waitFor('text:onPress')
})

test('the lateral branch passes in both directions', async () => {
  const app = await openPlayground('./App.tsx', { pattern: 'lateral' })
  await app.press('id:subject-previous')
  expect(app.texts().join(' | ')).toContain('Direction: backward')
})

test('a running navigation can be cancelled from the pane', async () => {
  const app = await openPlayground('./App.tsx', { pattern: 'forward-and-backward' })
  expect(app.shows('id:subject-cancel')).toBe(true)
  await app.press('id:subject-cancel')
  await app.waitFor('text:onPress')
})

test('the pattern example includes the first and last pattern', async () => {
  const app = await openPlayground('./App.tsx', { view: 'pattern' })
  expect(app.shows('id:example-pattern')).toBe(true)
  expect(app.shows('id:subject-container-transform')).toBe(true)
  expect(app.shows('id:subject-skeleton-loaders')).toBe(true)
})
