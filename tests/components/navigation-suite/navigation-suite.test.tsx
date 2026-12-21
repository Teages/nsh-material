/**
 * NavigationSuite — the breakpoint resolvers, the expanded rail's default and
 * the explicit drawer opt-in's entry forwarding, the keyboard order and the
 * caller-owned adaptive rail.
 *
 * The suite is a COMPOSITION (it owns no token set): the bar/rail/drawer
 * colors seen here are those components' declared sets, resolved and
 * overridden by the token core
 * (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`,
 * `material-theme.test.tsx`), so nothing in this file reads a color or a
 * token path. What is left is the suite's own composition: the drawer
 * opt-in's forwarding of the caller's entries (grouping labels, dividers,
 * headline), the
 * focus order the chrome contributes, the shared item's channels
 * (`accessibilityLabel`, `badgeLabel`, `disabled`) on every presentation, and
 * the adaptive modal rail's caller-owned open flag. The presentation switch —
 * which chrome a width or an explicit `layout` selects, that a press selects
 * through it, the dropped grouping entries, the delegated chrome roles and the
 * item badge — is `./navigation-suite-playground.test.tsx`'s. Painted pixels
 * are `tools/screenshots/`'s to show, not asserted.
 */

import { expect, open, test } from 'nsh/test'

import {
  navigationSuitePresentation,
  navigationSuiteRailVariant,
} from '../../../src/components/navigation-suite/index'

test('resolver: the hub breakpoints select bar / rail and the explicit drawer opts in', () => {
  expect(navigationSuitePresentation(390)).toBe('bar')
  expect(navigationSuitePresentation(599)).toBe('bar')
  expect(navigationSuitePresentation(600)).toBe('rail')
  expect(navigationSuitePresentation(839)).toBe('rail')
  expect(navigationSuitePresentation(840)).toBe('rail')
  expect(navigationSuitePresentation(900)).toBe('rail')
  // Explicit layouts override the width.
  expect(navigationSuitePresentation(900, 'bar')).toBe('bar')
  expect(navigationSuitePresentation(390, 'rail')).toBe('rail')
  expect(navigationSuitePresentation(390, 'drawer')).toBe('drawer')
  expect(navigationSuitePresentation(900, 'drawer')).toBe('drawer')
})

test('rail variant resolver: auto expands at ≥840 only for a rail, explicit variant wins', () => {
  expect(navigationSuiteRailVariant(390)).toBe('collapsed')
  expect(navigationSuiteRailVariant(700)).toBe('collapsed')
  expect(navigationSuiteRailVariant(839)).toBe('collapsed')
  expect(navigationSuiteRailVariant(840)).toBe('expanded')
  expect(navigationSuiteRailVariant(900)).toBe('expanded')
  // Explicit variants override the breakpoint.
  expect(navigationSuiteRailVariant(900, 'auto', 'collapsed')).toBe('collapsed')
  expect(navigationSuiteRailVariant(700, 'auto', 'expanded')).toBe('expanded')
  // A pinned rail follows the same width rule; a drawer never mounts a rail.
  expect(navigationSuiteRailVariant(900, 'rail')).toBe('expanded')
  expect(navigationSuiteRailVariant(390, 'rail')).toBe('collapsed')
  expect(navigationSuiteRailVariant(900, 'drawer')).toBe('collapsed')
})

test('the expanded presentation defaults to the rail; pinning drawer forwards the headline and grouped entries', async () => {
  const app = await open('../../fixtures/navigation-suite.tsx', { clock: {}, width: 900, height: 900 })
  // Auto at expanded widths mounts the expanded rail, which drops the grouping
  // entries; the drawer is an explicit opt-in through the pin.
  expect(app.shows('id:demo-nav-suite-rail')).toBe(true)
  expect(app.shows('id:demo-nav-suite-drawer')).toBe(false)
  expect(app.texts()).not.toContain('Workspace')
  await app.press('id:demo-nav-suite-pin-drawer')
  await app.waitFor('id:demo-nav-suite-drawer')
  expect(app.shows('id:demo-nav-suite-rail')).toBe(false)
  expect(app.texts()).toContain('Navigation suite')
  expect(app.texts()).toContain('Workspace')
  expect(app.shows('id:demo-nav-suite-drawer-divider')).toBe(true)
})

test('focus order: compact content then the bottom bar; medium collapsed and expanded rail before the content', async () => {
  // The suite adds no stop of its own; the chrome items are the audited
  // components' stops and the fixture's content contributes six (four
  // destination rows + the bar and drawer pins). At compact the fifth Tab is
  // the bar pin, so Enter pins the bar; at medium/expanded the chrome's four
  // items come first; the rail's destination group is ONE Tab stop, so the
  // remaining Tabs land in the content and Enter still does not reach the pin.
  const compact = await open('../../fixtures/navigation-suite.tsx', {
    clock: {},
    platform: 'macos',
    width: 390,
    height: 800,
  })
  for (let i = 0; i < 5; i++) await compact.keyboard.press('tab')
  await compact.keyboard.press('enter')
  expect(compact.texts()).toContain('Presentation: bar (pinned)')

  const medium = await open('../../fixtures/navigation-suite.tsx', {
    clock: {},
    platform: 'macos',
    width: 700,
    height: 800,
  })
  await medium.waitUntil(() => (medium.layout('id:demo-nav-suite-rail')?.width ?? 0) > 0)
  const collapsedWidth = medium.layout('id:demo-nav-suite-rail')!.width
  for (let i = 0; i < 5; i++) await medium.keyboard.press('tab')
  await medium.keyboard.press('enter')
  expect(medium.texts()).toContain('Presentation: rail')
  expect(medium.texts()).not.toContain('Presentation: bar (pinned)')

  const expanded = await open('../../fixtures/navigation-suite.tsx', {
    clock: {},
    platform: 'macos',
    width: 900,
    height: 900,
  })
  await expanded.waitUntil(() => (expanded.layout('id:demo-nav-suite-rail')?.width ?? 0) > 0)
  expect(expanded.layout('id:demo-nav-suite-rail')!.width).toBeGreaterThan(collapsedWidth)
  for (let i = 0; i < 5; i++) await expanded.keyboard.press('tab')
  await expanded.keyboard.press('enter')
  expect(expanded.texts()).toContain('Presentation: rail')
  expect(expanded.texts()).not.toContain('Presentation: bar (pinned)')
})

test('shared item channels: label, badgeLabel and disabled reach every chrome (bar/rail)', async () => {
  const compact = await open('../../fixtures/navigation-suite-channels.tsx', { clock: {}, width: 390, height: 800 })
  expect(compact.shows('role:tab[Home screen]')).toBe(true)
  expect(compact.shows('role:tab[Search, 7]')).toBe(true)
  expect(compact.enabled('role:tab[Settings]')).toBe(false)
  expect(compact.count('role:tab[Home screen]')).toBe(1)

  const medium = await open('../../fixtures/navigation-suite-channels.tsx', { clock: {}, width: 700, height: 800 })
  expect(medium.shows('role:tab[Home screen]')).toBe(true)
  expect(medium.shows('role:tab[Search, 7]')).toBe(true)
  expect(medium.enabled('role:tab[Settings]')).toBe(false)
  expect(medium.count('role:tab[Home screen]')).toBe(1)

  const expanded = await open('../../fixtures/navigation-suite-channels.tsx', { clock: {}, width: 900, height: 900 })
  // The expanded rail consumes the same shared channels: the accessibilityLabel
  // names it, badgeLabel joins the row's ONE name, and disabled rejects
  // presses (and drops it from the roving).
  expect(expanded.shows('role:tab[Home screen]')).toBe(true)
  expect(expanded.shows('role:tab[Search, 7]')).toBe(true)
  expect(expanded.shows('role:tab[Search]')).toBe(false)
  expect(expanded.enabled('role:tab[Settings]')).toBe(false)
  expect(expanded.texts()).toContain('7')
})

test('adaptive rail: compact/medium/expanded modal expanded rail dismisses back to content; standard expanded rail stays inline', async () => {
  const compact = await open('../../fixtures/navigation-suite-adaptive.tsx', { clock: {}, width: 390, height: 800 })
  expect(compact.shows('id:adaptive-rail')).toBe(true)
  expect(compact.texts()).toContain('modal:true rail-open:true selected:home presses:0')
  await compact.keyboard.press('escape')
  await compact.waitFor('text:modal:true rail-open:false selected:home presses:0')
  await compact.press('id:adaptive-content')
  await compact.waitFor('text:modal:true rail-open:false selected:home presses:1')

  const medium = await open('../../fixtures/navigation-suite-adaptive.tsx', { clock: {}, width: 700, height: 800 })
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

  const expanded = await open('../../fixtures/navigation-suite-adaptive.tsx', { clock: {}, width: 900, height: 900 })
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
