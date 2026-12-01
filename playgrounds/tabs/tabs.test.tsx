/**
 * Tabs playground tests: the wiring of its `render` — a tab press selects and
 * reports its id, the starting value reaches the row, the item set's disabled
 * tab takes no press, and the custom indicator slot mounts with the selected
 * tab's frame. The row's own contract (its variants, widths, keyboard walk and
 * sliding bar) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a tab press selects it and reports the id', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-favorites')
  await app.waitFor('text:onChange favorites')
  expect(app.accessibility('id:subject-favorites')?.selected).toBe(true)
})

test('the starting value reaches the row as the selected tab', async () => {
  const app = await openPlayground('./App.tsx', { value: 'profile' })
  expect(app.accessibility('id:subject-profile')?.selected).toBe(true)
})

test('the item set is a knob, and its disabled tab takes no press', async () => {
  const app = await openPlayground('./App.tsx', { items: 'disabled' })
  expect(app.enabled('id:subject-favorites')).toBe(false)
  expect(app.enabled('id:subject-home')).toBe(true)
})

test('the custom indicator slot mounts under the selected tab and follows the selection', async () => {
  const app = await openPlayground('./App.tsx', { indicator: 'pill' })
  const first = app.layout('id:subject-pill')
  await app.press('id:subject-profile')
  await app.waitFor('text:onChange profile')
  const second = app.layout('id:subject-pill')
  expect(first).not.toBeNull()
  expect(second).not.toBeNull()
  expect(second!.x).toBeGreaterThan(first!.x)
})

test('each selection example has its advertised tab selected', async () => {
  const app = await openPlayground('./App.tsx', { view: 'selection' })
  for (const id of [
    'home',
    'favorites',
    'profile',
    'chocolate',
    'strawberry',
    'vanilla',
    'caramel',
    'pistachio',
  ])
    expect(app.accessibility(`id:subject-${id}-${id}`)?.selected).toBe(true)
})
