/**
 * Elevation levels playground tests: the wiring of its `render` — the level and
 * tonal knobs reach the surface's caption, and a level a launch parameter
 * spells as a fraction lands on a whole level. The shadow strings and the roles
 * they resolve to are the library's token data and are never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the level knob reaches the surface it raises', async () => {
  const app = await openPlayground('./App.tsx', { level: 4 })
  const texts = app.texts()
  expect(texts).toContain('Level 4')
  expect(texts).toContain('shadow only')
})

test('a fractional level lands on a whole one', async () => {
  const app = await openPlayground('./App.tsx', { level: 2.6 })
  expect(app.texts()).toContain('Level 3')
})

test('the tonal knob names the tonal role that stands at the level', async () => {
  const app = await openPlayground('./App.tsx', { level: 4, tonal: true })
  expect(app.texts()).toContain('tonal surfaceContainerHigh')
})

test('the levels example shows one surface per level', async () => {
  const app = await openPlayground('./App.tsx', { view: 'levels' })
  for (let level = 0; level <= 5; level++)
    expect(app.shows(`id:subject-${level}`)).toBe(true)
})
