/**
 * App bars playground tests: the wiring of its `render` — the leading button and
 * the actions report their presses, the overflow reports the index it fires, the
 * text knobs reach the bar it drives, and the search component forwards its
 * query, press and disabled wiring. The bar's own contract (its heights, phases,
 * search alignment/width and scroll fill) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the leading button and an action report their presses on the top app bar', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-leading')
  await app.waitFor('text:onLeadingPress')
  await app.press('id:subject-action-0')
  await app.waitFor('text:onActionPress 0')
})

test('a knob reaches the top app bar and a capped row keeps later actions in overflow', async () => {
  const app = await openPlayground('./App.tsx', {
    title: 'Files',
    subtitle: '3 selected',
    leading: 'none',
  })
  expect(app.texts()).toContain('Files')
  expect(app.texts()).toContain('3 selected')
  expect(app.shows('id:subject-leading')).toBe(false)

  const capped = await openPlayground('./App.tsx', {
    actions: 'many',
    adaptiveActions: true,
    maxVisibleActions: 3,
  })
  expect(capped.shows('id:subject-action-2')).toBe(false)
  await capped.press('id:subject-overflow')
  await capped.press('id:subject-overflow-item-2')
  await capped.waitFor('text:onActionPress 2')
})

test('the search component forwards typing, presses and the disabled knob', async () => {
  const app = await openPlayground('./App.tsx', { component: 'search', leading: 'menu' })
  await app.type('id:subject-search-input', 'mars')
  await app.waitFor('text:onChange {"value":"mars"}')
  await app.press('id:subject-leading')
  await app.waitFor('text:onLeadingPress')
  await app.press('id:subject-action-0')
  await app.waitFor('text:onActionPress 0')

  const disabled = await openPlayground('./App.tsx', {
    component: 'search',
    disabled: true,
  })
  expect(disabled.enabled('id:subject-search-input')).toBe(false)
})

test('the bar takes the available width at wide and compact sizes', async () => {
  for (const width of [1280, 420]) {
    const app = await openPlayground('./App.tsx', {}, { width })
    expect(app.layout('id:subject')?.width).toBe(width - 48)
  }
})
