/**
 * Tabs — what renders and what a press does.
 *
 * The label/icon colors, the per-state rows, the state-layer opacities, the
 * row heights and the typescale columns are DECLARED in `./tokens.ts` and
 * resolve through the token core (`tests/foundation/component-tokens.test.tsx`,
 * `material-theme.test.tsx`, `token-node.test.tsx`); the row ADDRESSES are
 * guarded once, globally, by `tests/foundation/token-naming.test.tsx`, which
 * already walks both `comp.primaryNavigationTab.*` and
 * `comp.secondaryNavigationTab.*`. So nothing here replays
 * `comp.*NavigationTab.* → md.sys.* → #hex` through fixture probes. What is
 * left is what a declaration cannot answer and a playground cannot hold: the
 * badge slots' spoken-name composition and their caller elements, the tablist's
 * keyboard walk, the icon-only row, an off-screen selected tab scrolled into
 * view, a constrained long label, the indicator-length math and the
 * focus-outline channel. The prop combinations (the selection each item set
 * reports, the per-item disabled gate, the scrollable row, the leading-icon
 * composition, the custom-indicator slot and the fixed row's `align`) are
 * `./tabs-playground.test.tsx`'s. Painted pixels are `tools/screenshots/`'s to show,
 * not asserted.
 */

import type { TabsTokenTrees } from '../../../src/components/tabs'

import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { primaryIndicatorLength, tabRowHeight, tabsFocusIndicator } from '../../../src/components/tabs'
import {
  PRIMARY_NAVIGATION_TAB_TOKENS,
  SECONDARY_NAVIGATION_TAB_TOKENS,
  TABS_TOKEN_NAMES,
} from '../../../src/components/tabs/tokens'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'
import { testIcon } from '../../icon-helper'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/**
 * Token trees with NO scope: enough for the literal leaves and the sys rows
 * the focus resolver reads.
 */
function bareTrees(): TabsTokenTrees {
  return {
    primary: componentTokenTree(
      PRIMARY_NAVIGATION_TAB_TOKENS,
      BASE,
      TABS_TOKEN_NAMES.primary,
    ) as TabsTokenTrees['primary'],
    secondary: componentTokenTree(
      SECONDARY_NAVIGATION_TAB_TOKENS,
      BASE,
      TABS_TOKEN_NAMES.secondary,
    ) as TabsTokenTrees['secondary'],
  }
}

test('helpers: the primary indicator length is the tab width minus the 2dp inset per side, floored at 24', () => {
  // The one number the component DERIVES at layout time; the row heights it
  // also derives are the declared height rows (./tokens.ts), read verbatim.
  expect(primaryIndicatorLength(90)).toBe(86)
  expect(primaryIndicatorLength(30)).toBe(26)
  expect(primaryIndicatorLength(24)).toBe(24)
  expect(primaryIndicatorLength(20)).toBe(24)
})

test('row height rule: any stacked icon-and-label tab takes the 64dp icon-and-label row; label-only, leading and icon-only stay 48', () => {
  const trees = bareTrees()
  const stacked = [
    {
      id: 'home',
      label: 'Home',
      icon: testIcon('home'),
    },
  ]
  const leading = [
    {
      id: 'home',
      label: 'Home',
      icon: testIcon('home'),
      iconPosition: 'leading' as const,
    },
  ]
  const text = [
    { id: 'home', label: 'Home' },
  ]
  const iconOnly = [
    {
      id: 'home',
      accessibilityLabel: 'Home',
      icon: testIcon('home'),
    },
  ]
  expect(tabRowHeight('primary', stacked, trees)).toBe(64)
  expect(tabRowHeight('secondary', stacked, trees)).toBe(64)
  expect(tabRowHeight('primary', leading, trees)).toBe(48)
  expect(tabRowHeight('secondary', leading, trees)).toBe(48)
  expect(tabRowHeight('primary', text, trees)).toBe(48)
  expect(tabRowHeight('secondary', text, trees)).toBe(48)
  expect(tabRowHeight('primary', iconOnly, trees)).toBe(48)
  expect(tabRowHeight('secondary', iconOnly, trees)).toBe(48)
})

test('focus indicator: both sets resolve the hub\'s 3dp secondary ring 3dp inside the tab; a null row draws none', () => {
  const trees = bareTrees()
  // Both sets read the same sys rows (3dp thick) through their own
  // `focus.indicator.*` rows; those name `focus-indicator.inner-offset`, so
  // the ring sits inside the tab.
  const ring = {
    outlineWidth: 3,
    outlineOffset: -3,
    outlineStyle: 'solid' as const,
  }
  expect(tabsFocusIndicator('primary', trees)).toEqual({
    ...ring,
    outlineColor: trees.primary.focus.indicator.color(),
  })
  expect(tabsFocusIndicator('secondary', trees)).toEqual({
    ...ring,
    outlineColor: trees.secondary.focus.indicator.color(),
  })

  // A null row draws no ring (the theme's off switch).
  const noRing = (thickness: number | null, offset: number | null) => ({
    focus: {
      indicator: {
        thickness: () => thickness,
        outline: {
          offset: () => offset,
        },
        color: () => '#625b71',
      },
    },
  })
  const primary = noRing(null, -3) as TabsTokenTrees['primary']
  expect(tabsFocusIndicator('primary', { ...trees, primary })).toEqual({})
  const secondary = noRing(3, null) as TabsTokenTrees['secondary']
  expect(tabsFocusIndicator('secondary', { ...trees, secondary })).toEqual({})
})

test('reduced motion: selection still moves and the indicator bar still resolves', async () => {
  // The indicator jumps instead of springing and the pre-measure fallback
  // skips its LayoutAnimation; the selection contract is unchanged.
  const app = await open('../../fixtures/tabs.tsx', { clock: {}, reducedMotion: true })
  expect(app.texts()).toContain('icon: home')
  await app.press('id:tb-favorites')
  await app.waitFor('text:icon: favorites')
  expect(app.shows('id:tb')).toBe(true)
})

test('badge slots: the caller\'s badge elements render and press', async () => {
  const app = await open('../../fixtures/tabs.tsx', { clock: {} })
  // The badges are caller elements: their counts are real spans.
  expect(app.texts()).toContain('3')
  expect(app.texts()).toContain('2')
  await app.press('id:tb2-alerts')
  expect(app.texts()).toContain('badge: alerts')
})

test('a11y: a badge is composed into the tab\'s ONE label, after the destination label', async () => {
  const app = await open('../../fixtures/tabs.tsx', { clock: {} })
  // badges/accessibility.md §Labeling elements: the badge label is read
  // after its navigation destination; a count reads as its number, a dot
  // as "New notification". A count-0 badge draws nothing, so it adds
  // nothing (the tab stays just "Drafts").
  expect(app.shows('role:tab[Mail, 3]')).toBe(true)
  expect(app.shows('role:tab[Alerts, New notification]')).toBe(true)
  expect(app.shows('role:tab[Inbox, 2]')).toBe(true)
  expect(app.shows('role:tab[Drafts]')).toBe(true)
  expect(app.shows('role:tab[Drafts, ]')).toBe(false)
})

test('a11y: every enabled tab is a Tab stop (the tablist is a container); Space selects, arrows move focus+selection skipping disabled', async () => {
  const app = await open('../../fixtures/tabs-focus.tsx', { platform: 'macos', clock: {} })
  expect(app.shows('role:tablist')).toBe(true)
  expect(app.enabled('role:tab[Locked]')).toBe(false)
  // The tablist itself is not a stop: the first Tab lands on Home (the
  // initial selection is Favorites) and Space selects the FOCUSED tab.
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:selected: home')
  // Tab moves on to the next tab; the disabled Locked is skipped.
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:selected: favorites')
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:selected: profile')
  // The arrows move the real focus AND the selection from the focused tab,
  // skipping the disabled one; Home/End go to the first/last enabled.
  await app.keyboard.press('left')
  await app.waitFor('text:selected: favorites')
  await app.keyboard.press('right')
  await app.waitFor('text:selected: profile')
  await app.keyboard.press('home')
  await app.waitFor('text:selected: home')
  await app.keyboard.press('end')
  await app.waitFor('text:selected: profile')
})

test('icon-only: accessibilityLabel names the tab, no visible label, press and arrows select', async () => {
  const app = await open('../../fixtures/tabs-icon.tsx', { platform: 'macos', clock: {} })
  expect(app.texts()).toEqual(['selected: home'])
  expect(app.shows('role:tab[Home tab]')).toBe(true)
  expect(app.shows('role:tab[Search tab]')).toBe(true)
  await app.press('role:tab[Search tab]')
  await app.waitFor('text:selected: search')

  // The keyboard path uses the same names: first Tab, then Right selects.
  const arrows = await open('../../fixtures/tabs-icon.tsx', { platform: 'macos', clock: {} })
  await arrows.keyboard.press('tab')
  await arrows.keyboard.press('right')
  await arrows.waitFor('text:selected: search')
})

test('scrollable: an off-screen selected tab is scrolled into view through ScrollRef', async () => {
  const app = await open('../../fixtures/tabs-scroll.tsx', { platform: 'macos', clock: {} })
  expect(app.texts()).toContain('selected: overview scroll: 0')
  // The only pressables are the tabs: focus the first, then End selects the
  // last (Billing), which starts beyond the 390pt viewport.
  await app.keyboard.press('tab')
  await app.keyboard.press('end')
  await app.waitUntil(() => {
    const caption = app.texts().find(t => t.startsWith('selected: billing scroll:'))
    return caption !== undefined && Number(caption.slice('selected: billing scroll: '.length)) > 0
  })
})

test('label truncation: a constrained long label stays one line', async () => {
  const app = await open('../../fixtures/tabs-layout.tsx', { clock: {}, height: 2000 })
  await app.waitFor('id:tlong-status')
  await app.waitUntil(() => {
    const caption = app.texts().find(t => t.startsWith('label height: '))
    return caption !== undefined && Number(caption.slice('label height: '.length)) > 0
  })
  const height = Number(app.texts().find(t => t.startsWith('label height:'))?.slice('label height: '.length))
  expect(height).toBeGreaterThan(0)
  expect(height).toBeLessThan(30)
})
