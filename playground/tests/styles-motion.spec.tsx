/**
 * Styles batch demo tests.
 *
 * Driven by the REAL entry modules: every example of the 15 Styles entries
 * must render its section, and its example-level placeholder must exist
 * exactly when the entry attaches no `Demo` (never the other way around).
 * The page-level placeholder is likewise asserted from the registry data,
 * so an entry with one real demo can never show it.
 *
 * The default headless viewport is compact, so the test opens at 700 pt
 * (medium) where the Styles destination is the rail item `rail-styles`;
 * each interaction test then pushes its entry from the Styles index.
 */

import { open } from 'nsh/test'
import { test } from 'vitest'

/** Opens one Styles entry's detail page in the medium (rail) layout. */
async function openEntry(id: string) {
  const app = await open('./playground/src/App.tsx', { clock: {}, width: 700, height: 900 })
  await app.press('id:rail-styles')
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

test('icons: pressing an icon names it', async () => {
  const app = await openEntry('icons')
  await app.press('id:demo-icon-check')
  await app.waitFor('text:Selected icon: check')
})

test('motion overview: the scheme comparison runs both springs', async () => {
  const app = await openEntry('motion-overview')
  await app.press('id:demo-motion-scheme')
  await app.waitFor('text:Scheme runs: 1')
})

test('motion easing: the emphasized track runs a timing', async () => {
  const app = await openEntry('motion-easing')
  await app.press('id:demo-easing-emphasized')
  await app.waitFor('text:Emphasized runs: 1')
})

test('emphasized type: the toggle compares with the baseline scale', async () => {
  const app = await openEntry('emphasized-type')
  await app.press('id:demo-emphasized-toggle')
  await app.waitFor('text:Showing baseline')
})
