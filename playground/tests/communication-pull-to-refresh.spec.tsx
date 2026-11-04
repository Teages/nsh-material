/**
 * Communication + Text inputs migration tests — driven by the real entry
 * modules, so the honesty check follows the registry checklists rather
 * than a copy of them.
 *
 * For every example: the section exists, and the example-level placeholder
 * is present exactly when the example has no `Demo`. The interaction pass
 * exercises one real control per entry that ships demos.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { entry as pullToRefresh } from '../src/entries/components/pull-to-refresh'
import { computeStatus } from '../src/model'

test('pull to refresh: every example ships a real demo and the demo reacts', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-pull-to-refresh')
  await app.waitFor('id:detail-page')
  // All four examples mount the real PullToRefresh — the entry reads
  // ready and no placeholder is rendered anywhere.
  expect(computeStatus(pullToRefresh)).toBe('ready')
  expect(pullToRefresh.examples.every(example => example.Demo !== undefined)).toBe(true)
  for (const panel of [
    'demo-pull-basic',
    'demo-pull-indicator',
    'demo-pull-scale',
    'demo-pull-custom',
  ]) {
    expect(app.shows(`id:${panel}`)).toBe(true)
  }
  for (const example of pullToRefresh.examples) {
    expect(app.shows(`id:not-implemented-${pullToRefresh.id}-${example.id}`)).toBe(false)
  }
  // Drive the basic demo's refresh control: the caption flips
  // "Refreshes: 0 · idle" → "Refreshes: 1 · refreshing" → "… · idle",
  // so the state change comes from the presses.
  expect(app.shows('text:Refreshes: 0 · idle')).toBe(true)
  await app.press('id:demo-pull-basic-trigger')
  await app.waitFor('text:Refreshes: 1 · refreshing')
  await app.press('id:demo-pull-basic-finish')
  await app.waitFor('text:Refreshes: 1 · idle')
})
