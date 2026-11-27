/**
 * Text fields playground tests: the wiring of its `render` — the text a field
 * reports on every edit, the knobs that reach it, and the three components the
 * `component` knob selects. The fields' own contract (notch, label spring,
 * error announcement) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('typing reports the change the field asks the caller for', async () => {
  const app = await openPlayground('./App.tsx')
  await app.type('id:subject-input', 'Ada')
  await app.waitFor('text:onChange {"value":"Ada"}')
})

test('the label and value knobs reach the field', async () => {
  const app = await openPlayground('./App.tsx', { label: 'Email', value: 'ada@example.com' })
  expect(app.texts()).toContain('Email')
  expect(app.value('id:subject-input')).toBe('ada@example.com')
})

test('the secure field reports its visibility toggle', async () => {
  const app = await openPlayground('./App.tsx', { component: 'secure', value: 's3cret' })
  await app.press('id:subject-visibility')
  await app.waitFor('text:onVisibleChange true')
})

test('the connected group joins the fields its knob names', async () => {
  const app = await openPlayground('./App.tsx', { component: 'connected', fields: 'name' })
  expect(app.texts()).toContain('First name')
  expect(app.shows('id:subject-second-input')).toBe(true)
  await app.type('id:subject-first-input', 'Ada')
  await app.waitFor('text:onChange {"value":"Ada"}')
})
