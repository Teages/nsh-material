/**
 * Canonical layouts playground tests: the wiring of its `render` — the knob
 * that picks the composition, the selection the list-detail composition owns
 * and reports, and the panes the window's class decides. The components the
 * compositions are built from are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the layout knob picks one composition at a time', async () => {
  const supporting = await openPlayground('./App.tsx', { layout: 'supporting-pane' })
  expect(supporting.shows('id:subject-supporting')).toBe(true)
  expect(supporting.shows('id:subject-list')).toBe(false)

  const feed = await openPlayground('./App.tsx', { layout: 'feed' })
  expect(feed.shows('id:subject-feed')).toBe(true)
  expect(feed.shows('id:subject-supporting')).toBe(false)
})

test('a row press moves the detail and reports the selection to the strip', async () => {
  const app = await openPlayground('./App.tsx')
  // The default window is compact: the list is the one pane until a row opens the detail.
  await app.press('id:subject-list-row-sent')
  await app.waitFor('text:Messages you sent, neatly filed.')
  await app.waitFor('text:onChange sent')
  await app.press('id:subject-back')
  await app.waitFor('id:subject-detail', { state: 'gone' })
})

test('the selected knob seeds the mailbox the detail starts on', async () => {
  const app = await openPlayground('./App.tsx', { selected: 'drafts' })
  // A medium window shows both panes, so the seeded selection is on screen.
  await app.setViewport(750, 900)
  await app.waitFor('text:A draft is still waiting to be finished.')
})

test('the supporting pane reports the action it was pressed for', async () => {
  const app = await openPlayground('./App.tsx', { layout: 'supporting-pane' })
  await app.press('id:subject-action')
  await app.waitFor('text:onPress Add to notes')
})
