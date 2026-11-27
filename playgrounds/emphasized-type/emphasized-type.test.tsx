/**
 * Emphasized type playground tests: the wiring of its `render` — the subject's
 * test id, the role and set the knobs choose, and the comparison the example
 * lays out. The type values themselves are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject names its role and type set', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject')).toBe(true)
  expect(app.texts()).toContain('Headline Large · emphasized')
  expect(app.texts()).toContain('Material you')
})

test('the role, set and text knobs reach the subject', async () => {
  const app = await openPlayground('./App.tsx', {
    role: 'titleLarge',
    emphasized: false,
    text: 'Compare the two',
  })
  expect(app.texts()).toContain('Title Large · baseline')
  expect(app.texts()).toContain('Compare the two')
})

test('the emphasis example shows the same role in both sets', async () => {
  const app = await openPlayground('./App.tsx', { view: 'emphasis' })
  expect(app.shows('id:example-emphasis')).toBe(true)
  expect(app.shows('id:subject-off')).toBe(true)
  expect(app.shows('id:subject-on')).toBe(true)
})
