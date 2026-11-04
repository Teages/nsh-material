/**
 * Catalog navigation: every Components (first half) entry opens from its section index in
 * the expanded (rail) shell. Split from the all-sections walk so the suite
 * parallelizes per section.
 */

import { expect, open, test } from 'nsh/test'

import { entriesOf } from '../src/registry'

test('every Components entry in the first half opens from its index', async () => {
  const app = await open('../src/App.tsx', { clock: {}, width: 1200, height: 900 })
  await app.press('id:rail-components')
  await app.waitFor('id:index-page')
  for (const entry of entriesOf('components').slice(0, Math.ceil(entriesOf('components').length / 2))) {
    await app.press(`id:entry-${entry.id}`)
    await app.waitFor('id:detail-page')
    expect(app.texts()).toContain(entry.title)
  }
})
