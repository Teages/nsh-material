/**
 * Chips playground tests: the wiring of its `render` — the press and the remove
 * it reports, the knobs the tree shows, and the group the `group` knob swaps in.
 * The Chip contract itself (its selection rows, its shapes, its focus channel)
 * is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press reaches the strip', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('a chip with a remove action reports it from its own control', async () => {
  const app = await openPlayground('./App.tsx', { removable: true })
  await app.press('id:subject-delete')
  await app.waitFor('text:onDelete')
})

test('the label and disabled knobs reach the subject', async () => {
  const app = await openPlayground('./App.tsx', { label: 'On sale', disabled: true })
  expect(app.texts()).toContain('On sale')
  expect(app.enabled('id:subject')).toBe(false)
})

test('the group knob swaps the subject for a chip group that reports the chip pressed', async () => {
  const app = await openPlayground('./App.tsx', { group: 'group' })
  expect(app.shows('id:subject-2')).toBe(true)
  await app.press('id:subject-2')
  await app.waitFor('text:onPress 2')
})
