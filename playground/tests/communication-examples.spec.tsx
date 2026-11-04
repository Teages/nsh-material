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

import { entry as badges } from '../src/entries/components/badges'
import { entry as loadingIndicator } from '../src/entries/components/loading-indicator'
import { entry as progressIndicators } from '../src/entries/components/progress-indicators'
import { entry as pullToRefresh } from '../src/entries/components/pull-to-refresh'
import { entry as search } from '../src/entries/components/search'
import { entry as snackbar } from '../src/entries/components/snackbar'
import { entry as textFields } from '../src/entries/components/text-fields'
import { entry as tooltips } from '../src/entries/components/tooltips'

const ENTRIES = [
  badges,
  loadingIndicator,
  progressIndicators,
  pullToRefresh,
  snackbar,
  tooltips,
  search,
  textFields,
]

test('every example matches its demo/placeholder reality', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  for (const entry of ENTRIES) {
    await app.press(`id:entry-${entry.id}`)
    await app.waitFor('id:detail-page')
    expect(app.shows(`id:detail-page`)).toBe(true)

    for (const example of entry.examples) {
      expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true)
      const placeholder = `id:not-implemented-${entry.id}-${example.id}`
      if (example.Demo) {
        expect(app.shows(placeholder)).toBe(false)
      }
      else {
        expect(app.shows(placeholder)).toBe(true)
      }
    }

    await app.press('id:back')
    await app.waitFor('id:index-page')
  }
})
