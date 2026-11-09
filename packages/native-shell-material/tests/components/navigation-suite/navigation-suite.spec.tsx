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
  const app = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 390, height: 800 })
  expect(app.texts()).toContain('Presentation: bar')
  expect(app.shows('id:demo-nav-suite-bar')).toBe(true)
  expect(app.shows('id:demo-nav-suite-rail')).toBe(false)
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(false)
  // Section labels/dividers are drawer-only entries; the bar filters them.
  expect(app.texts()).not.toContain('Workspace')

  // Positive control: the bar item is real and its press updates selection.
  await app.press('id:demo-nav-suite-bar-search')
  await app.waitFor('text:Selected: Search')

  // The content echo's own destination row selects through the same state.
  await app.press('id:demo-nav-suite-saved')
  await app.waitFor('text:Selected: Saved')
})

test('medium (700): the rail is the only chrome and presses select', async () => {
  const app = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 700, height: 800 })
  expect(app.texts()).toContain('Presentation: rail')
  expect(app.shows('id:demo-nav-suite-rail')).toBe(true)
  expect(app.shows('id:demo-nav-suite-bar')).toBe(false)
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(false)

  await app.press('id:demo-nav-suite-rail-settings')
  await app.waitFor('text:Selected: Settings')
})

test('expanded (900): the permanent drawer is the only chrome and presses select', async () => {
  const app = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 900, height: 900 })
  expect(app.texts()).toContain('Presentation: drawer')
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(true)
  expect(app.shows('id:demo-nav-suite-bar')).toBe(false)
  expect(app.shows('id:demo-nav-suite-rail')).toBe(false)
  // The drawer's own headline and grouping entries are forwarded.
  expect(app.texts()).toContain('Navigation suite')
  expect(app.texts()).toContain('Workspace')
  expect(app.shows('id:demo-nav-suite-drawer-divider')).toBe(true)

  await app.press('id:demo-nav-suite-drawer-item-saved')
  await app.waitFor('text:Selected: Saved')
})

test('explicit layout override pins the bar even at an expanded width', async () => {
  const app = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 900, height: 900 })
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
  const app = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 390, height: 800 })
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

test('a11y: each presentation keeps its audited chrome role/name; the suite root adds no landmark', async () => {
  // The suite delegates rendering: the bar/rail are tablists with tab items,
  // the expanded standard drawer is the drawer's audited navigation landmark
  // (default name "Navigation menu"), and the suite's own root is a
  // layout-only View (no role of its own to duplicate or mislabel).
  const compact = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 390, height: 800 })
  expect(compact.count('role:tablist')).toBe(1)
  expect(compact.count('role:tab[Home]')).toBe(1)
  expect(compact.count('role:navigation')).toBe(0)

  const medium = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 700, height: 800 })
  expect(medium.count('role:tablist')).toBe(1)
  expect(medium.count('role:tab[Home]')).toBe(1)
  expect(medium.count('role:navigation')).toBe(0)

  const expanded = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 900, height: 900 })
  expect(expanded.count('role:navigation[Navigation menu]')).toBe(1)
  expect(expanded.count('role:tablist')).toBe(0)
  expect(expanded.count('role:tab[Home]')).toBe(1)
})

test('a11y: the item badge renders on every presentation (bar, rail, drawer)', async () => {
  // The suite forwards its shared item to the audited chrome. All three
  // presentations now render the badge element: the rail grew its own slot
  // (navigation-rail#1), which retired navigation-suite#3's "the rail
  // presentation drops the item badge". The spoken composition (`badgeLabel`
  // on the suite item) is still open as navigation-suite#1.
  const compact = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 390, height: 800 })
  expect(compact.texts()).toContain('7')
  expect(compact.count('id:demo-nav-suite-bar-search >> text:7')).toBe(1)

  const medium = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 700, height: 800 })
  expect(medium.texts()).toContain('7')
  expect(medium.count('id:demo-nav-suite-rail-search >> text:7')).toBe(1)

  const expanded = await open('./tests/fixtures/navigation-suite.tsx', { clock: {}, width: 900, height: 900 })
  expect(expanded.texts()).toContain('7')
  expect(expanded.count('id:demo-nav-suite-drawer-item-search >> text:7')).toBe(1)
})

test('focus order: compact content then the bottom bar; medium rail and expanded drawer before the content', async () => {
  // The suite adds no stop of its own; the chrome items are the audited
  // components' stops and the fixture's content contributes five (four
  // destination rows + the pin). At compact the fifth Tab is the pin, so
  // Enter pins the bar; at medium/expanded the chrome's four items come
  // first; the drawer's destination group is now ONE Tab stop, so the
  // remaining Tabs land in the content and Enter still does not reach the pin.
  const compact = await open('./tests/fixtures/navigation-suite.tsx', {
    clock: {},
    platform: 'macos',
    width: 390,
    height: 800,
  })
  for (let i = 0; i < 5; i++) await compact.keyboard.press('tab')
  await compact.keyboard.press('enter')
  expect(compact.texts()).toContain('Presentation: bar (pinned)')

  const medium = await open('./tests/fixtures/navigation-suite.tsx', {
    clock: {},
    platform: 'macos',
    width: 700,
    height: 800,
  })
  for (let i = 0; i < 5; i++) await medium.keyboard.press('tab')
  await medium.keyboard.press('enter')
  expect(medium.texts()).toContain('Presentation: rail')
  expect(medium.texts()).not.toContain('Presentation: bar (pinned)')

  const expanded = await open('./tests/fixtures/navigation-suite.tsx', {
    clock: {},
    platform: 'macos',
    width: 900,
    height: 900,
  })
  for (let i = 0; i < 5; i++) await expanded.keyboard.press('tab')
  await expanded.keyboard.press('enter')
  expect(expanded.texts()).toContain('Presentation: drawer')
  expect(expanded.texts()).not.toContain('Presentation: bar (pinned)')
})

test('shared item channels: label, badgeLabel and disabled reach every chrome (bar/rail/drawer)', async () => {
  const compact = await open('./tests/fixtures/navigation-suite-channels.tsx', { clock: {}, width: 390, height: 800 })
  expect(compact.shows('role:tab[Home screen]')).toBe(true)
  expect(compact.shows('role:tab[Search, 7]')).toBe(true)
  expect(compact.enabled('role:tab[Settings]')).toBe(false)
  expect(compact.count('role:tab[Home screen]')).toBe(1)

  const medium = await open('./tests/fixtures/navigation-suite-channels.tsx', { clock: {}, width: 700, height: 800 })
  expect(medium.shows('role:tab[Home screen]')).toBe(true)
  expect(medium.shows('role:tab[Search, 7]')).toBe(true)
  expect(medium.enabled('role:tab[Settings]')).toBe(false)
  expect(medium.count('role:tab[Home screen]')).toBe(1)

  const expanded = await open('./tests/fixtures/navigation-suite-channels.tsx', { clock: {}, width: 900, height: 900 })
  // The drawer item type now consumes the same shared channels: the
  // accessibilityLabel names it, badgeLabel joins the row's ONE name, and
  // disabled rejects presses (and drops it from the roving).
  expect(expanded.shows('role:tab[Home screen]')).toBe(true)
  expect(expanded.shows('role:tab[Search, 7]')).toBe(true)
  expect(expanded.shows('role:tab[Search]')).toBe(false)
  expect(expanded.enabled('role:tab[Settings]')).toBe(false)
  expect(expanded.texts()).toContain('7')
})

test('adaptive rail: compact/medium/expanded modal expanded rail dismisses back to content; standard expanded rail stays inline', async () => {
  const compact = await open('./tests/fixtures/navigation-suite-adaptive.tsx', { clock: {}, width: 390, height: 800 })
  expect(compact.shows('id:adaptive-rail')).toBe(true)
  expect(compact.texts()).toContain('modal:true rail-open:true selected:home presses:0')
  await compact.keyboard.press('escape')
  await compact.waitFor('text:modal:true rail-open:false selected:home presses:0')
  await compact.press('id:adaptive-content')
  await compact.waitFor('text:modal:true rail-open:false selected:home presses:1')

  const medium = await open('./tests/fixtures/navigation-suite-adaptive.tsx', { clock: {}, width: 700, height: 800 })
  expect(medium.shows('id:adaptive-rail')).toBe(true)
  expect(medium.texts()).toContain('modal:true rail-open:true selected:home presses:0')
  // Content is mounted behind the modal layer; Escape dismisses the rail
  // through the rail's native modal path and the content becomes usable.
  await medium.keyboard.press('escape')
  await medium.waitFor('text:modal:true rail-open:false selected:home presses:0')
  await medium.press('id:adaptive-content')
  await medium.waitFor('text:modal:true rail-open:false selected:home presses:1')
  // Switching off the modal makes the expanded rail an inline standard rail.
  await medium.press('id:adaptive-modal-toggle')
  await medium.waitUntil(() => medium.texts().some(t => t.startsWith('modal:false rail-open:false')))
  await medium.waitFor('id:adaptive-rail')
  expect(medium.shows('id:adaptive-rail')).toBe(true)
  await medium.press('id:adaptive-content')
  await medium.waitFor('text:modal:false rail-open:false selected:home presses:2')

  const expanded = await open('./tests/fixtures/navigation-suite-adaptive.tsx', { clock: {}, width: 900, height: 900 })
  expect(expanded.shows('id:adaptive-rail')).toBe(true)
  expect(expanded.texts()).toContain('modal:true rail-open:true selected:home presses:0')
  await expanded.keyboard.press('escape')
  await expanded.waitFor('text:modal:true rail-open:false selected:home presses:0')
  await expanded.press('id:adaptive-content')
  await expanded.waitFor('text:modal:true rail-open:false selected:home presses:1')
  await expanded.press('id:adaptive-modal-toggle')
  await expanded.waitUntil(() => expanded.texts().some(t => t.startsWith('modal:false rail-open:false')))
  await expanded.waitFor('id:adaptive-rail')
  await expanded.press('id:adaptive-content')
  await expanded.waitFor('text:modal:false rail-open:false selected:home presses:2')
})
