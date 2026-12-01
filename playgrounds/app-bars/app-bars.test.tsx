/**
 * App bars playground tests: the wiring of its `render` — the leading button and
 * the actions report their presses, the overflow reports the index it fires, and
 * the text knobs reach the bar it drives. The bar's own contract (its heights,
 * phases and scroll fill) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the leading button reports its press', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-leading')
  await app.waitFor('text:onLeadingPress')
})

test('an action reports the index it was pressed at', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-action-0')
  await app.waitFor('text:onActionPress 0')
})

test('a knob reaches the bar where the tree shows it', async () => {
  const app = await openPlayground('./App.tsx', {
    title: 'Files',
    subtitle: '3 selected',
    leading: 'none',
  })
  const texts = app.texts()
  expect(texts).toContain('Files')
  expect(texts).toContain('3 selected')
  expect(app.shows('id:subject-leading')).toBe(false)
})

test('a capped row keeps its later actions in the overflow menu', async () => {
  const app = await openPlayground('./App.tsx', {
    actions: 'many',
    adaptiveActions: true,
    maxVisibleActions: 3,
  })
  expect(app.shows('id:subject-action-2')).toBe(false)
  await app.press('id:subject-overflow')
  await app.press('id:subject-overflow-item-2')
  await app.waitFor('text:onActionPress 2')
})

test('the bar takes the available width at wide and compact sizes', async () => {
  for (const width of [1280, 420]) {
    const app = await openPlayground('./App.tsx', {}, { width })
    expect(app.layout('id:subject')?.width).toBe(width - 48)
  }
})
