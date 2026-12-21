/**
 * App bar with search playground tests: the wiring of its `render` — the
 * navigation and action presses, the query edit, and the disabled knob
 * reaching the field. The component's own contract is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the leading button and an action report their presses', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-leading')
  await app.waitFor('text:onLeadingPress')
  await app.press('id:subject-action-0')
  await app.waitFor('text:onActionPress 0')
})

test('typing in the search field reports the change', async () => {
  const app = await openPlayground('./App.tsx')
  await app.type('id:subject-search-input', 'mars')
  await app.waitFor('text:onChange {"value":"mars"}')
})

test('the disabled knob reaches the field', async () => {
  const app = await openPlayground('./App.tsx', { disabled: true })
  expect(app.enabled('id:subject-search-input')).toBe(false)
})
