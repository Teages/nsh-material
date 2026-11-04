/**
 * Communication + Text inputs: one real interaction per migrated entry,
 * split into groups so the catalog suites parallelize. Driven by the real
 * entry modules.
 */

import { open } from 'nsh/test'
import { test } from 'vitest'

test('communication interactions (2/3)', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })

  // Progress: advance the determinate value.
  await app.press('id:entry-progress-indicators')
  await app.waitFor('id:detail-page')
  await app.press('id:demo-progress-advance')
  await app.waitFor('text:Determinate · 60%')
  await app.press('id:back')
  await app.waitFor('id:index-page')

  // Snackbar: open the actioned pill and press its action.
  await app.press('id:entry-snackbar')
  await app.waitFor('id:detail-page')
  await app.press('id:demo-snackbar-action-open')
  await app.waitFor('id:demo-snackbar-action')
  await app.press('id:demo-snackbar-action-action')
  await app.waitFor('text:Undone 1 times')
  await app.press('id:back')
  await app.waitFor('id:index-page')

  // Tooltips: the manual rich tooltip opens and closes from its button.
  await app.press('id:entry-tooltips')
  await app.waitFor('id:detail-page')
  await app.press('id:demo-richtooltip-manual-toggle')
  await app.waitFor('text:Tooltip is open')
  await app.press('id:demo-richtooltip-manual-toggle')
  await app.waitFor('text:Tooltip is closed')
  await app.press('id:back')
  await app.waitFor('id:index-page')
})
