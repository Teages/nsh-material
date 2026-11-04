/**
 * NavigationSuite — the breakpoint resolver and the chrome each window-size
 * class picks, driven through a real viewport resize.
 *
 * The suite is a COMPOSITION (it owns no token set): the bar/rail/drawer
 * colors seen here are those components' declared sets, resolved and
 * overridden by the token core
 * (`tests/foundation/component-tokens.spec.tsx`, `comp-tokens-direct.spec.tsx`,
 * `material-theme.spec.tsx`), so nothing in this file reads a color or a
 * token path. What is left is the suite's own behavior: which presentation a
 * width selects (and when an explicit `layout` overrides it), that presses
 * select through the mounted chrome, and that a resize swaps the presentation
 * live. Painted pixels stay with `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { navigationSuitePresentation } from '../../../src/components/navigation-suite/index'

test('resolver: the hub breakpoints select bar / rail / drawer', () => {
  expect(navigationSuitePresentation(390)).toBe('bar')
  expect(navigationSuitePresentation(599)).toBe('bar')
  expect(navigationSuitePresentation(600)).toBe('rail')
  expect(navigationSuitePresentation(839)).toBe('rail')
  expect(navigationSuitePresentation(840)).toBe('drawer')
  expect(navigationSuitePresentation(900)).toBe('drawer')
  // Explicit layouts override the width.
  expect(navigationSuitePresentation(900, 'bar')).toBe('bar')
  expect(navigationSuitePresentation(390, 'rail')).toBe('rail')
  expect(navigationSuitePresentation(390, 'drawer')).toBe('drawer')
})

test('compact (390): the bottom bar is the only chrome and presses select', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/navigation-suite.tsx', { clock: {}, width: 390, height: 800 })
  expect(app.texts()).toContain('Presentation: bar')
  expect(app.shows('id:demo-nav-suite-bar')).toBe(true)
  expect(app.shows('id:demo-nav-suite-rail')).toBe(false)
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(false)

  // Positive control: the bar item is real and its press updates selection.
  await app.press('id:demo-nav-suite-bar-search')
  await app.waitFor('text:Selected: Search')

  // The content echo's own destination row selects through the same state.
  await app.press('id:demo-nav-suite-saved')
  await app.waitFor('text:Selected: Saved')
})

test('medium (700): the rail is the only chrome and presses select', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/navigation-suite.tsx', { clock: {}, width: 700, height: 800 })
  expect(app.texts()).toContain('Presentation: rail')
  expect(app.shows('id:demo-nav-suite-rail')).toBe(true)
  expect(app.shows('id:demo-nav-suite-bar')).toBe(false)
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(false)

  await app.press('id:demo-nav-suite-rail-settings')
  await app.waitFor('text:Selected: Settings')
})

test('expanded (900): the permanent drawer is the only chrome and presses select', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/navigation-suite.tsx', { clock: {}, width: 900, height: 900 })
  expect(app.texts()).toContain('Presentation: drawer')
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(true)
  expect(app.shows('id:demo-nav-suite-bar')).toBe(false)
  expect(app.shows('id:demo-nav-suite-rail')).toBe(false)

  await app.press('id:demo-nav-suite-drawer-item-saved')
  await app.waitFor('text:Selected: Saved')
})

test('explicit layout override pins the bar even at an expanded width', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/navigation-suite.tsx', { clock: {}, width: 900, height: 900 })
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(true)

  await app.press('id:demo-nav-suite-pin')
  await app.waitFor('text:Presentation: bar (pinned)')
  expect(app.shows('id:demo-nav-suite-bar')).toBe(true)
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(false)
  await app.press('id:demo-nav-suite-bar-home')
  await app.waitFor('text:Selected: Home')

  await app.press('id:demo-nav-suite-pin')
  await app.waitFor('text:Presentation: drawer')
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(true)
  expect(app.shows('id:demo-nav-suite-bar')).toBe(false)
})

test('a real viewport resize swaps the presentation through all three breakpoints', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/navigation-suite.tsx', { clock: {}, width: 390, height: 800 })
  expect(app.texts()).toContain('Presentation: bar')

  await app.setViewport(700, 800)
  await app.waitUntil(() => app.texts().includes('Presentation: rail'))
  expect(app.shows('id:demo-nav-suite-rail')).toBe(true)
  expect(app.shows('id:demo-nav-suite-bar')).toBe(false)

  await app.setViewport(900, 900)
  await app.waitUntil(() => app.texts().includes('Presentation: drawer'))
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(true)
  expect(app.shows('id:demo-nav-suite-rail')).toBe(false)

  await app.setViewport(390, 800)
  await app.waitUntil(() => app.texts().includes('Presentation: bar'))
  expect(app.shows('id:demo-nav-suite-bar')).toBe(true)
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(false)
})
