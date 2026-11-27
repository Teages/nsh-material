/**
 * FAB playground tests: the wiring of its `render` — the press it reports, the
 * component the selector mounts, and the knobs the tree shows. The FAB's own
 * behaviour (its sizes, its color styles, its morph) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press reports the action', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('the component selector mounts the animated FAB, and disabled reaches it', async () => {
  const app = await openPlayground('./App.tsx', { component: 'animated', disabled: true })
  expect(app.shows('id:subject')).toBe(true)
  expect(app.enabled('id:subject')).toBe(false)
})

test('an example shows one instance per value of its knob', async () => {
  const app = await openPlayground('./App.tsx', { view: 'size' })
  expect(app.shows('id:subject-small')).toBe(true)
  expect(app.shows('id:subject-regular')).toBe(true)
  expect(app.shows('id:subject-medium')).toBe(true)
  expect(app.shows('id:subject-large')).toBe(true)
})
