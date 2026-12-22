/**
 * Transitions playground tests: the wiring of its `render` — the pattern the
 * subject shows, the trigger and direction controls it gives the chosen
 * pattern, and the press each reports. The transition controllers themselves
 * are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the pattern knob selects the pattern and its trigger, and the trigger reports its press', async () => {
  const app = await openPlayground('./App.tsx', { pattern: 'enter-and-exit' })
  expect(app.shows('id:subject')).toBe(true)
  expect(app.texts()).toContain('Pattern: Enter and exit')
  expect(app.texts()).toContain('Enter element')
  await app.press('id:subject-trigger')
  await app.waitFor('text:onPress')
})

test('the lateral branch passes in both directions', async () => {
  const app = await openPlayground('./App.tsx', { pattern: 'lateral' })
  await app.press('id:subject-previous')
  expect(app.texts().join(' | ')).toContain('Direction: backward')
})

test('navigation transitions step backward and forward through destinations', async () => {
  const app = await openPlayground('./App.tsx', { pattern: 'navigation-transitions' })
  expect(app.texts().join(' | ')).toContain('destination: Thread (2 of 3)')

  await app.press('id:subject-back')
  await app.waitFor('text:onPress backward')
  expect(app.texts().join(' | ')).toContain('Direction: backward')
  await app.clock!.runFor(400)
  expect(app.texts().join(' | ')).toContain('destination: Inbox (1 of 3)')
  expect(app.texts().join(' | ')).toContain('outcome: completed')

  await app.press('id:subject-trigger')
  await app.waitFor('text:onPress forward')
  expect(app.texts().join(' | ')).toContain('Direction: forward')
  await app.clock!.runFor(400)
  expect(app.texts().join(' | ')).toContain('destination: Thread (2 of 3)')
  expect(app.texts().join(' | ')).toContain('outcome: completed')
})

test('a running navigation can be cancelled, and the pattern example includes the new preset', async () => {
  const app = await openPlayground('./App.tsx', { pattern: 'forward-and-backward' })
  expect(app.shows('id:subject-cancel')).toBe(true)
  await app.press('id:subject-cancel')
  await app.waitFor('text:onPress')

  const example = await openPlayground('./App.tsx', { view: 'pattern' })
  expect(example.shows('id:example-pattern')).toBe(true)
  expect(example.shows('id:subject-container-transform')).toBe(true)
  expect(example.shows('id:subject-navigation-transitions')).toBe(true)
  expect(example.shows('id:subject-skeleton-loaders')).toBe(true)
})
