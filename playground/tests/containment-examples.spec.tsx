/**
 * Containment batch: the honesty check. Every example panel renders, and the
 * example-level placeholder is present exactly when the example has NO demo.
 * Driven by the real entry modules, so the checklist is the registry data.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { backToIndex, ENTRIES, openEntry } from '../src/containment-helpers'

test('every containment example renders a demo exactly when it has one', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })

  for (const entry of ENTRIES) {
    await openEntry(app, entry.id)

    for (const example of entry.examples) {
      expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true)
      const placeholder = app.shows(`id:not-implemented-${entry.id}-${example.id}`)
      expect(placeholder).toBe(example.Demo === undefined)
    }

    await backToIndex(app)
  }
})
