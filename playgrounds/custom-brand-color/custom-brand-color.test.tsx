/**
 * Custom brand color playground tests: the wiring of its `render` — the source,
 * variant and contrast knobs reach the generated scheme's caption, a source
 * that is not a colour is explained instead of crashing, and the brand example
 * shows one scheme per source. The scheme values are the generator's and are
 * never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the source knob reaches the generated scheme\'s caption', async () => {
  const app = await openPlayground('./App.tsx', { source: '#2e7d32' })
  expect(app.texts()).toContain('Source #2e7d32 · tonalSpot · contrast 0')
})

test('the variant and contrast knobs reach the caption', async () => {
  const app = await openPlayground('./App.tsx', {
    source: '#0061a4',
    variant: 'vibrant',
    contrast: 1,
  })
  expect(app.texts()).toContain('Source #0061a4 · vibrant · contrast 1')
})

test('a source that is not a colour is explained, not generated', async () => {
  const app = await openPlayground('./App.tsx', { source: 'teal' })
  expect(app.texts()).toContain('Not a source colour: "teal". Use #rgb, #rrggbb or #aarrggbb.')
})

test('the brands example shows one scheme per source', async () => {
  const app = await openPlayground('./App.tsx', { view: 'brands' })
  expect(app.shows('id:subject-0061a4')).toBe(true)
  expect(app.shows('id:subject-2e7d32')).toBe(true)
  expect(app.shows('id:subject-b3261e')).toBe(true)
})
