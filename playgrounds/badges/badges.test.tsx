/**
 * Badges playground tests: the wiring of its `render` — the subject's test id,
 * the count and label the tree draws, and the knobs the badge hides behind.
 * The badge's own rules (the cap, the spoken label, the pin offsets) are the
 * library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject draws the count it is given, capped at 999+', async () => {
  const app = await openPlayground('./App.tsx', { count: 1200 })
  expect(app.shows('id:subject')).toBe(true)
  expect(app.texts()).toContain('999+')
})

test('a label replaces the count in the large pill', async () => {
  const app = await openPlayground('./App.tsx', { label: 'New' })
  expect(app.texts()).toContain('New')
  expect(app.texts()).not.toContain('3')
})

test('a zero count stays hidden until showZero asks for it', async () => {
  const hidden = await openPlayground('./App.tsx', { count: 0 })
  expect(hidden.texts()).not.toContain('0')
  const shown = await openPlayground('./App.tsx', { count: 0, showZero: true })
  expect(shown.texts()).toContain('0')
})

test('the dot is a knob with no text', async () => {
  const app = await openPlayground('./App.tsx', { dot: true })
  expect(app.texts()).toEqual(['Badges'])
})
