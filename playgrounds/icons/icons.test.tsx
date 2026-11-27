/**
 * Icons playground tests: the wiring of its `render` — the name, size and
 * stroke-width knobs reach the drawn glyph and its caption, and the icon-set
 * example shows one instance per name. The glyphs' geometry is the library's
 * and is never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the name knob reaches the glyph and its caption', async () => {
  const app = await openPlayground('./App.tsx', { name: 'palette' })
  expect(app.texts()).toContain('palette')
  expect(app.shows('id:subject')).toBe(true)
})

test('the size and stroke width knobs reach the caption', async () => {
  const app = await openPlayground('./App.tsx', { size: 40, strokeWidth: 3 })
  expect(app.texts()).toContain('40 dp · 3 stroke')
})

test('the icon-set example shows one instance per name', async () => {
  const app = await openPlayground('./App.tsx', { view: 'icon-set' })
  expect(app.shows('id:subject-check')).toBe(true)
  expect(app.shows('id:subject-check-circle')).toBe(true)
  expect(app.shows('id:subject-animation')).toBe(true)
})
