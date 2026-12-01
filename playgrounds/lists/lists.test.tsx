/**
 * Lists playground tests: the wiring of its `render` — the subject takes the
 * playground's test id, a press reaches the event strip, the text knobs reach
 * the row, and the selection model the row joins is the one the knob declares.
 * The family's own contract (its heights, colours and the swipe threshold) is
 * the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the subject takes the playground test id and a press reaches the strip', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject')).toBe(true)
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('the text knobs reach the row', async () => {
  const app = await openPlayground('./App.tsx', {
    headline: 'Starred',
    supporting: 'Pinned conversations',
    overline: 'Updates',
  })
  expect(app.texts()).toContain('Starred')
  expect(app.texts()).toContain('Pinned conversations')
  expect(app.texts()).toContain('Updates')
})

test('the selection mode knob makes the row a checked radio or checkbox', async () => {
  const single = await openPlayground('./App.tsx', { selectionMode: 'single', selected: true })
  expect(single.accessibility('id:subject')?.role).toBe('radio')
  expect(single.accessibility('id:subject')?.checked).toBe('true')

  const multiple = await openPlayground('./App.tsx', { selectionMode: 'multiple', selected: true })
  expect(multiple.accessibility('id:subject')?.role).toBe('checkbox')
  expect(multiple.accessibility('id:subject')?.checked).toBe('true')
})

test('the component knob swaps in the expand group, whose toggle reports the next state', async () => {
  const app = await openPlayground('./App.tsx', { component: 'expand-group', expanded: true })
  expect(app.shows('id:subject-head')).toBe(true)
  expect(app.shows('id:subject-documents')).toBe(true)
  await app.press('id:subject-head')
  await app.waitFor('text:onExpandedChange false')
  await app.waitFor('id:subject-documents', { state: 'gone' })
})

test('only the disclosure example reports an expanded state', async () => {
  const app = await openPlayground('./App.tsx', { view: 'component' })
  expect(app.accessibility('id:subject-item')).toMatchObject({ name: 'Inbox, Unread messages' })
  expect(app.accessibility('id:subject-item')?.expanded ?? null).toBeNull()
  expect(app.accessibility('id:subject-expand-group-head')?.expanded).toBe(true)
})
