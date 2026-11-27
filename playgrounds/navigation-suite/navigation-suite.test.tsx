/**
 * Navigation suite playground tests: the wiring of its `render` — the
 * destination press it reports, the knobs that pin a presentation, and the
 * modal rail's dismissal, which is the open flag the caller owns. The suite's
 * own breakpoints and chrome are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a destination press reports the selection the caller keeps', async () => {
  const app = await openPlayground('./App.tsx')
  // The default window is compact, so the suite presents the bar.
  await app.press('id:subject-bar-search')
  await app.waitFor('text:onChange search')
})

test('the layout and headline knobs reach the presentation they configure', async () => {
  const app = await openPlayground('./App.tsx', { layout: 'drawer', headline: 'Workspace' })
  expect(app.shows('id:subject-drawer')).toBe(true)
  expect(app.shows('id:subject-bar')).toBe(false)
  expect(app.texts()).toContain('Workspace')
})

test('dismissing the modal rail reports the open flag the caller owns', async () => {
  const app = await openPlayground('./App.tsx', { layout: 'rail', railVariant: 'expanded', railModal: true })
  await app.waitFor('id:subject-rail')
  await app.keyboard.press('escape')
  await app.waitFor('text:onRailOpenChange false')
  await app.waitFor('id:subject-rail', { state: 'gone' })
})

test('a destination preset hands the drawer the group anatomy', async () => {
  const app = await openPlayground('./App.tsx', { layout: 'drawer', destinations: 'grouped' })
  expect(app.texts()).toContain('Workspace')
})
