/**
 * Color roles playground tests: the wiring of its `render` — the role knob
 * reaches both columns, a press reports the appearance it read, the contrast
 * knob reaches the caption, and a family example shows its roles. The values
 * themselves are the baseline's data and are never probed here.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the role knob reaches both columns of the pair', async () => {
  const app = await openPlayground('./App.tsx', { role: 'tertiary' })
  const texts = app.texts()
  expect(texts).toContain('tertiary')
  expect(texts).toContain('light')
  expect(texts).toContain('dark')
  expect(app.shows('id:subject-light')).toBe(true)
  expect(app.shows('id:subject-dark')).toBe(true)
})

test('a press reports the role and the appearance it read', async () => {
  const app = await openPlayground('./App.tsx', { role: 'tertiary' })
  await app.press('id:subject-dark')
  await app.waitFor('text:onPress tertiary dark')
})

test('the contrast knob reaches the pair\'s caption', async () => {
  const app = await openPlayground('./App.tsx', { role: 'primary', contrast: 'high' })
  expect(app.texts()).toContain('high contrast')
})

test('a family example shows one pair per role', async () => {
  const app = await openPlayground('./App.tsx', { view: 'primary' })
  expect(app.shows('id:subject-primary')).toBe(true)
  expect(app.shows('id:subject-onprimarycontainer')).toBe(true)
})
