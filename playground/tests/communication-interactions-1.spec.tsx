/**
 * Communication + Text inputs: one real interaction per migrated entry,
 * split into groups so the catalog suites parallelize. Driven by the real
 * entry modules.
 */

import { open } from 'nsh/test'
import { test } from 'vitest'

test('communication interactions (1/3)', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })

  // Badges: clear and restore the count.
  await app.press('id:entry-badges')
  await app.waitFor('id:detail-page')
  await app.press('id:demo-badge-toggle')
  await app.waitFor('text:No unread items')
  await app.press('id:back')
  await app.waitFor('id:index-page')

  // Loading indicator: hide and restore the morphing indicator.
  await app.press('id:entry-loading-indicator')
  await app.waitFor('id:detail-page')
  await app.press('id:demo-loading-toggle')
  await app.waitFor('text:Indicator hidden')
  await app.press('id:back')
  await app.waitFor('id:index-page')
})
