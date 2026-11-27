/**
 * Checkbox playground tests: the wiring of its `render` — the state the subject
 * asks the caller for, the tri-state rule, and the knobs the tree shows. The
 * Checkbox's own contract is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press flips the box and reports the state it asks the caller for', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onChange true')
  await app.press('id:subject')
  await app.waitFor('text:onChange false')
})

test('pressing a mixed box selects all', async () => {
  const app = await openPlayground('./App.tsx', { checked: 'mixed' })
  await app.press('id:subject')
  await app.waitFor('text:onChange true')
})

test('the label is a knob the row shows, and a disabled subject takes no presses', async () => {
  const app = await openPlayground('./App.tsx', { label: 'Sync automatically', disabled: true })
  expect(app.texts()).toContain('Sync automatically')
  expect(app.enabled('id:subject')).toBe(false)
})
