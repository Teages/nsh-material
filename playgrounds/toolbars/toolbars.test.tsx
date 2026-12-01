/**
 * Toolbars playground tests: the wiring of its `render` — the `component` knob
 * picks which toolbar is under observation, an action press reports its id, the
 * docked overflow reports the action it fires, the expansion knob reveals the
 * pill's labels, and a disabled action takes no press. The toolbars' own
 * contract (fit, morphs, scroll behaviors) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a docked action press reports its id', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject-group')).toBe(false)
  await app.press('id:subject-photos')
  await app.waitFor('text:onChange photos')
})

test('the docked overflow keeps the actions that do not fit and reports the one pressed', async () => {
  // The bar spans the stage, so the window sets how many of the six fit.
  const app = await openPlayground('./App.tsx', { items: 'many' }, { width: 360 })
  expect(app.shows('id:subject-favorite')).toBe(false)
  await app.press('id:subject-overflow-button')
  await app.waitFor('id:subject-overflow-menu')
  await app.press('id:subject-overflow-menu-favorite')
  await app.waitFor('text:onChange favorite')
})

test('the floating pill follows the expansion knob', async () => {
  const collapsed = await openPlayground('./App.tsx', { component: 'floating' })
  expect(collapsed.shows('id:subject-group')).toBe(true)
  expect(collapsed.texts()).not.toContain('Photos')

  const expanded = await openPlayground('./App.tsx', { component: 'floating', expanded: true })
  expect(expanded.texts()).toContain('Photos')
  await expanded.press('id:subject-photos')
  await expanded.waitFor('text:onChange photos')
})

test('a disabled action takes no press', async () => {
  const app = await openPlayground('./App.tsx', { component: 'floating', expanded: true, disabled: true })
  expect(app.enabled('id:subject-share')).toBe(false)
  expect(app.enabled('id:subject-photos')).toBe(true)
})

test('the five floating-only examples exercise the floating toolbar', async () => {
  for (const [view, example] of [
    ['expanded', 'on'],
    ['direction', 'vertical'],
    ['items', 'many'],
    ['fab', 'on'],
    ['disabled', 'on'],
  ]) {
    const app = await openPlayground('./App.tsx', { view })
    expect(app.shows(`id:subject-${example}-group`)).toBe(true)
  }
})
