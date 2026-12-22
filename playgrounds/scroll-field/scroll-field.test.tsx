/**
 * Scroll field playground tests: the wiring of its `render` — the option the
 * wheel reports, the knob that sets it, the label sets and the formatter a
 * knob swaps in, and the keyboard toggle the text-input knob places beside the
 * field. The wheel's own travel, wrap, spring, fling and text entry are the
 * library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a drag commits the next option and reports it', async () => {
  const app = await openPlayground('./App.tsx')
  await app.drag('id:subject', { y: -60 })
  await app.waitFor('text:onValueChange 4')
})

test('the value knob sets the option the wheel starts on, and the caller formatter names the rows', async () => {
  const plain = await openPlayground('./App.tsx', { value: 7 })
  expect(plain.texts()).toContain('07')
  const hours = await openPlayground('./App.tsx', { formatItem: 'hours', count: 24, value: 7 })
  expect(hours.texts().join(' | ')).toContain('7:00')
})

test('a label set stands in for the count, names the adjustable control, and disabled takes no presses', async () => {
  const app = await openPlayground('./App.tsx', { values: 'planets', value: 1 })
  expect(app.texts()).toContain('Venus')
  expect(app.accessibility('id:subject')).toMatchObject({ name: 'Planet', value: 'Venus, 2 of 6' })
  const off = await openPlayground('./App.tsx', { values: 'planets', value: 0, disabled: true })
  expect(off.texts()).toContain('Mercury')
  expect(off.enabled('id:subject')).toBe(false)
})

test('the keyboard toggle swaps the wheel for the text entry and reports the mode', async () => {
  const app = await openPlayground('./App.tsx', { textInput: true })
  expect(app.count('id:subject-input')).toBe(0)
  await app.press('id:subject-keyboard')
  await app.waitFor('text:onModeChange input')
  expect(app.count('id:subject-input')).toBe(1)
  // The toggle is held too: it now offers the way back.
  expect(app.accessibility('id:subject-keyboard')).toMatchObject({ name: 'Switch to the scroll field' })
  await app.press('id:subject-keyboard')
  await app.waitFor('text:onModeChange scroll')
  expect(app.count('id:subject-input')).toBe(0)
})
