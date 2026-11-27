/**
 * Radio button playground tests: the wiring of its `render` — the two subjects,
 * the change each reports, and the knobs the tree shows. The components' own
 * contract (single-select, roving focus, the glyph) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press reports the change the bare radio asks the caller for', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onChange')
})

test('a group row selects and reports its id', async () => {
  const app = await openPlayground('./App.tsx', { component: 'group', value: 'alpha' })
  await app.press('id:subject-beta')
  await app.waitFor('text:onChange beta')
})

test('the label is a knob the row shows, and a disabled subject takes no presses', async () => {
  const app = await openPlayground('./App.tsx', { label: 'Standalone radio', disabled: true })
  expect(app.texts()).toContain('Standalone radio')
  expect(app.enabled('id:subject')).toBe(false)
})
