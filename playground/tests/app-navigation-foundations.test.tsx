/**
 * Catalog navigation: every Foundations entry opens from its section index in
 * the expanded (rail) shell. Split from the all-sections walk so the suite
 * parallelizes per section.
 */

import { expect, open, test } from 'nsh/test'

import { entriesOf } from '../src/registry'

test('every Foundations entry opens from its index', async () => {
  const app = await open('../src/App.tsx', { clock: {}, width: 1200, height: 900 })
  await app.press('id:rail-foundations')
  await app.waitFor('id:index-page')
  for (const entry of entriesOf('foundations')) {
    await app.press(`id:entry-${entry.id}`)
    await app.waitFor('id:detail-page')
    expect(app.texts()).toContain(entry.title)
  }
})
