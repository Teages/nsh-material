/**
 * Dynamic color playground tests: the wiring of its `render` — the cover knob
 * switches to the content path, the text source reaches the caption when no
 * cover drives it, the variant knob reaches the caption, and a source that is
 * not a colour is explained. The extracted colour and the scheme itself are the
 * algorithm's and are never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the cover knob derives the source from the cover\'s own pixels', async () => {
  const app = await openPlayground('./App.tsx', { cover: 'lagoon' })
  expect(app.shows('id:subject-cover')).toBe(true)
  expect(app.texts()).toContain('Derived from the Lagoon cover\'s pixels.')
})

test('the source knob reaches the caption when no cover drives it', async () => {
  const app = await openPlayground('./App.tsx', { source: '#00696e' })
  expect(app.texts()).toContain('Source #00696e · tonalSpot')
  expect(app.texts()).toContain('A source colour a person chose.')
})

test('the variant knob reaches the caption', async () => {
  const app = await openPlayground('./App.tsx', { source: '#6750a4', variant: 'vibrant' })
  expect(app.texts()).toContain('Source #6750a4 · vibrant')
})

test('a source that is not a colour is explained, not generated', async () => {
  const app = await openPlayground('./App.tsx', { source: 'violet' })
  expect(app.texts()).toContain('Not a source colour: "violet". Use #rgb, #rrggbb or #aarrggbb.')
})
