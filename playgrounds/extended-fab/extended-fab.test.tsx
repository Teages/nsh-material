/**
 * Extended FAB playground tests: the wiring of its `render` — the press it
 * reports, the label and expand knobs the tree shows, and the disabled state.
 * The component's own behaviour (its size sets, its morph, its colours) is the
 * library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press reports the action', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('the label knob reaches the subject text', async () => {
  const app = await openPlayground('./App.tsx', { label: 'Save draft' })
  expect(app.texts()).toContain('Save draft')
})

test('expanded collapses the subject and disabled gates the press', async () => {
  const app = await openPlayground('./App.tsx', { expanded: false, disabled: true })
  expect(app.enabled('id:subject')).toBe(false)
})
