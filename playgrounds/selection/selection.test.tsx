/**
 * Selection playground tests: the wiring of its `render` — a press selects an
 * item and reports the new selection, the disabled-items knob reaches the
 * subject, the kind knob swaps in chips with horizontal keyboard ranges, and
 * Escape clears through the keymap. The multi-selection controller itself is
 * the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press selects one item, updates the summary and reports the selection', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.texts()).toContain('Selected 1 of 5: Design')
  await app.press('id:subject-item-research')
  await app.waitFor('text:onSelectionChange Research')
  expect(app.texts()).toContain('Selected 1 of 5: Research')
  expect(app.accessibility('id:subject-item-research')?.selected).toBe(true)
  expect(app.accessibility('id:subject-item-design')?.selected).toBe(false)
})

test('the disabledItems knob reaches the subject: its disabled item takes no press', async () => {
  const app = await openPlayground('./App.tsx', { disabledItems: 'last' })
  expect(app.enabled('id:subject-item-archive')).toBe(false)
  expect(app.enabled('id:subject-item-writing')).toBe(true)
  await expect(() => app.press('id:subject-item-archive')).rejects.toThrow()
  expect(app.texts()).toContain('Selected 1 of 5: Design')
})

test('the kind knob swaps in chips, whose horizontal Shift+Arrow extends the range', async () => {
  const app = await openPlayground('./App.tsx', { kind: 'chips', disabledItems: 'none' })
  await app.press('id:subject-item-design')
  await app.keyboard.press('shift+right')
  await app.waitFor('text:onSelectionChange Design, Research')
  expect(app.texts()).toContain('Selected 2 of 5: Design, Research')
})

test('Escape clears the selection through the keymap and reports none', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-item-design')
  await app.keyboard.press('escape')
  await app.waitFor('text:onSelectionChange none')
  expect(app.texts()).toContain('Selected 0 of 5: none')
  expect(app.accessibility('id:subject-item-design')?.selected).toBe(false)
})
