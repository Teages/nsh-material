/**
 * Pull to refresh playground tests: the wiring of its `render` — the subject's
 * test id, the refresh a drag reports to the strip and the in-flight state it
 * starts, the indicator slot and the disabled gate. The refresh host's own
 * gesture, geometry and tokens are the library's suite.
 */

import type { App, LayoutTreeNode } from 'nsh/test'
import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

/** Whether `testID` is attached, including a view clipped above its strip at rest. */
function hasView(app: App, testID: string): boolean {
  const find = (nodes: LayoutTreeNode[]): boolean =>
    nodes.some(node => node.testID === testID || find(node.children))
  return find(app.layoutTree())
}

test('pulling past the top reports a refresh and leaves the area in flight', async () => {
  const app = await openPlayground('./App.tsx')
  expect(app.shows('id:subject')).toBe(true)
  await app.drag('id:subject-scroll', { y: 400 })
  await app.waitFor('text:onRefresh')
  expect(app.accessibility('id:subject-scroll')?.busy).toBe(true)
})

test('the refreshing knob opens in the in-flight state', async () => {
  const app = await openPlayground('./App.tsx', { refreshing: true })
  expect(app.accessibility('id:subject-scroll')?.busy).toBe(true)
  expect(app.shows('id:subject-default-indicator-content')).toBe(true)
})

test('the indicator knob swaps the Material chrome for the baseline opt-in or the caller-drawn slot', async () => {
  const baseline = await openPlayground('./App.tsx', { indicator: 'baseline' })
  // The default chrome is clipped above its strip until a pull; 0.12's drawn
  // selectors skip it at rest, so check the mounted structure.
  expect(hasView(baseline, 'subject-default-indicator-content')).toBe(true)
  const custom = await openPlayground('./App.tsx', { indicator: 'custom' })
  expect(custom.shows('id:subject-default-indicator')).toBe(false)
  expect(custom.shows('id:subject-indicator')).toBe(true)
})

test('a disabled area reports no refresh', async () => {
  const app = await openPlayground('./App.tsx', { disabled: true })
  await app.drag('id:subject-scroll', { y: 400 })
  expect(app.texts()).not.toContain('onRefresh')
})
