/**
 * Window size classes playground tests: the two things its `render` adds — the
 * width the knob holds, classified, and the live class of the window, which
 * follows a resize. The classes are the entry's own data.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the width knob names the class of the width it holds', async () => {
  const compact = await openPlayground('./App.tsx', { width: 320 })
  expect(compact.texts()).toContain('At 320pt: Compact')

  const expanded = await openPlayground('./App.tsx', { width: 1000 })
  expect(expanded.texts()).toContain('At 1000pt: Expanded')
  expect(expanded.shows('id:subject-expanded')).toBe(true)

  const extraLarge = await openPlayground('./App.tsx', { width: 1700 })
  expect(extraLarge.texts()).toContain('At 1700pt: Extra-large')
})

test('the live readout follows a real window resize', async () => {
  const app = await openPlayground('./App.tsx')
  await app.setViewport(1000, 800)
  await app.waitFor('text:This window: 1000pt')
  await app.waitUntil(() => app.texts().includes('Class: Expanded (840–1199pt)'))
  await app.setViewport(500, 800)
  await app.waitFor('text:This window: 500pt')
  await app.waitUntil(() => app.texts().includes('Class: Compact (0–599pt)'))
})
