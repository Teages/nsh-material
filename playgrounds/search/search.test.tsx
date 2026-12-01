/**
 * Search playground tests: the wiring of its `render` — the query an edit
 * reports, the trigger that opens the search view, the close it reports and
 * the result rows its knob names. The bar's and the view's own contract is the
 * library's suite.
 */

import { expect, open, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('typing in the bar reports the change it asks the caller for', async () => {
  const app = await openPlayground('./App.tsx')
  await app.type('id:subject-input', 'mars')
  await app.waitFor('text:onChange {"value":"mars"}')
})

test('the trigger opens the search view, which reports its close', async () => {
  // The focus change that follows the close takes the strip's last line, so the
  // close is read from the posts.
  const app = await open('./App.tsx', {
    clock: {},
    host: {
      params: { component: 'view' },
      handlers: { 'playground.event': null },
    },
  })
  await app.press('id:subject')
  await app.waitFor('id:subject-view-input')
  await app.press('id:subject-view-back')
  await app.waitFor('id:subject-view-surface', { state: 'gone' })
  const opens = app.host.posts()
    .filter(post => post.name === 'playground.event')
    .map(post => post.data as { name: string, detail?: unknown })
    .filter(event => event.name === 'onOpenChange')
    .map(event => event.detail)
  expect(opens).toEqual([false])
})

test('the docked layout opens over its scrim with the result rows', async () => {
  const app = await openPlayground('./App.tsx', {
    component: 'view',
    layout: 'docked',
    resultItems: 'planets',
  })
  await app.press('id:subject')
  await app.waitFor('id:subject-view-surface')
  expect(app.texts()).toContain('Mercury')
  await app.press('id:subject-view-scrim')
  await app.waitFor('id:subject-view-surface', { state: 'gone' })
})

test('the results slot takes the caller rows in place of the built-in ones', async () => {
  const app = await openPlayground('./App.tsx', { component: 'view', results: true })
  await app.press('id:subject')
  await app.waitFor('id:subject-results')
  await app.press('id:subject-result-mars')
  await app.waitFor('text:onPress Mars')
})

test('disabled is a knob the bar shows', async () => {
  const app = await openPlayground('./App.tsx', { disabled: true, query: 'mars' })
  expect(app.enabled('id:subject-input')).toBe(false)
})

test('the stage gives the constrained search bar room to respond to width', async () => {
  const wide = await openPlayground('./App.tsx', {}, { width: 1280 })
  const compact = await openPlayground('./App.tsx', {}, { width: 420 })
  expect(wide.layout('id:subject')?.width).toBeGreaterThan(compact.layout('id:subject')!.width)
})
