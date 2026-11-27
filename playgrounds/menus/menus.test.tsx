/**
 * Menus playground tests: the wiring of its `render` — the trigger that opens
 * the menu, the row press it reports, the field forms' choices, and the knobs
 * the tree shows. The menu's own contract (anchoring, focus, dismissal) is the
 * library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the trigger opens the menu and a row press reaches the strip', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  await app.press('id:subject-item-copy')
  await app.waitFor('text:onPress Copy')
})

test('the items and selection knobs reach the menu rows', async () => {
  const app = await openPlayground('./App.tsx', { items: 'grouped', selected: 'first' })
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  expect(app.texts()).toContain('Rename')
  expect(app.texts()).toContain('⌘X')
})

test('the component knob swaps the menu for the exposed dropdown, whose choice it reports', async () => {
  const app = await openPlayground('./App.tsx', { component: 'exposed' })
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  await app.press('id:subject-opt-1')
  await app.waitFor('text:onChange Apricot')
})

test('the disabled and label knobs reach the field', async () => {
  const app = await openPlayground('./App.tsx', {
    component: 'exposed',
    disabled: true,
    label: 'Places',
  })
  expect(app.enabled('id:subject')).toBe(false)
  expect(app.texts()).toContain('Places')
})
