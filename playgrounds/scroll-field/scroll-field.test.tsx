/**
 * Scroll field playground tests: the wiring of its `render` — the option the
 * wheel reports, the knob that sets it, and the label sets a knob swaps in. The
 * wheel's own travel, wrap and voice are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a drag commits the next option and reports it', async () => {
  const app = await openPlayground('./App.tsx')
  await app.drag('id:subject', { y: -60 })
  await app.waitFor('text:onValueChange 4')
})

test('the value knob sets the option the wheel starts on', async () => {
  const app = await openPlayground('./App.tsx', { value: 7 })
  expect(app.texts()).toContain('07')
})

test('the caller formatter names the rows', async () => {
  const app = await openPlayground('./App.tsx', { formatItem: 'hours', count: 24, value: 7 })
  expect(app.texts().join(' | ')).toContain('7:00')
})

test('a label set stands in for the count, and disabled takes no presses', async () => {
  const app = await openPlayground('./App.tsx', { values: 'planets', value: 0, disabled: true })
  expect(app.texts()).toContain('Mercury')
  expect(app.enabled('id:subject')).toBe(false)
})

test('the adjustable control is named for the options shown and exposes their spoken value', async () => {
  const app = await openPlayground('./App.tsx', { values: 'planets', value: 1 })
  expect(app.accessibility('id:subject')).toMatchObject({ name: 'Planet', value: 'Venus, 2 of 6' })
})
