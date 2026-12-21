/**
 * NavigationSuite — the breakpoint resolver, the expanded drawer's entry
 * forwarding, the keyboard order and the caller-owned adaptive rail.
 *
 * The suite is a COMPOSITION (it owns no token set): the bar/rail/drawer
 * colors seen here are those components' declared sets, resolved and
 * overridden by the token core
 * (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`,
 * `material-theme.test.tsx`), so nothing in this file reads a color or a
 * token path. What is left is the suite's own composition: the drawer's
 * forwarding of the caller's entries (grouping labels, dividers, headline), the
 * focus order the chrome contributes, the shared item's channels
 * (`accessibilityLabel`, `badgeLabel`, `disabled`) on every presentation, and
 * the adaptive modal rail's caller-owned open flag. The presentation switch —
 * which chrome a width or an explicit `layout` selects, that a press selects
 * through it, the dropped grouping entries, the delegated chrome roles and the
 * item badge — is `./navigation-suite-playground.test.tsx`'s. Painted pixels
 * are `tools/screenshots/`'s to show, not asserted.
 */

import { expect, open, test } from 'nsh/test'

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

test('the expanded drawer forwards the headline and the grouped entries', async () => {
  const app = await open('../../fixtures/navigation-suite.tsx', { clock: {}, width: 900, height: 900 })
  // The drawer's own headline and grouping entries are forwarded; the bar and
  // the rail drop the grouping entries (the playground file sweeps that).
  expect(app.texts()).toContain('Navigation suite')
  expect(app.texts()).toContain('Workspace')
  expect(app.shows('id:demo-nav-suite-drawer-divider')).toBe(true)
})

test('focus order: compact content then the bottom bar; medium rail and expanded drawer before the content', async () => {
  // The suite adds no stop of its own; the chrome items are the audited
  // components' stops and the fixture's content contributes five (four
  // destination rows + the pin). At compact the fifth Tab is the pin, so
  // Enter pins the bar; at medium/expanded the chrome's four items come
  // first; the drawer's destination group is now ONE Tab stop, so the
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
  for (let i = 0; i < 5; i++) await expanded.keyboard.press('tab')
  await expanded.keyboard.press('enter')
  expect(expanded.texts()).toContain('Presentation: drawer')
  expect(expanded.texts()).not.toContain('Presentation: bar (pinned)')
})

test('shared item channels: label, badgeLabel and disabled reach every chrome (bar/rail/drawer)', async () => {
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
