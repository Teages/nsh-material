/**
 * Communication + Text inputs: one real interaction per migrated entry,
 * split into groups so the catalog suites parallelize. Driven by the real
 * entry modules.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('communication interactions (3/3)', async () => {
  const app = await open('./App.tsx', { clock: {} })

  // Search: typing filters the list, and the focused view opens.
  await app.press('id:entry-search')
  await app.waitFor('id:detail-page')
  await app.type('id:demo-search-bar', 've')
  await app.waitFor('text:1 of 4 planets · Tap a planet')
  await app.press('id:demo-searchview-full-open')
  await app.waitFor('id:demo-searchview-full')
  // The full-screen search view is the native modal layer now (correct M3
  // full-screen behaviour), so the page header's Back is behind it: a real
  // user dismisses the search view through its own Back affordance first.
  await expect(() => app.press('id:back')).rejects.toThrow()
  await app.press('id:demo-searchview-full-back')
  await app.waitFor('id:demo-searchview-full', { state: 'gone' })
  await app.press('id:back')
  await app.waitFor('id:index-page')

  // Text fields: typing reaches the controlled value and the error state.
  await app.press('id:entry-text-fields')
  await app.waitFor('id:detail-page')
  await app.type('id:demo-textfield-filled', 'Ada')
  await app.waitFor('text:Typed: Ada')
  await app.type('id:demo-textfield-error-outlined', 'bad')
  await app.waitFor('text:Error state active')
  await app.press('id:back')
  await app.waitFor('id:index-page')
})
