/**
 * Tabs — what renders and what a press does.
 *
 * The label/icon colors, the per-state rows, the state-layer opacities, the
 * row heights and the typescale columns are DECLARED in `./tokens.ts` and
 * resolve through the token core (`tests/foundation/component-tokens.spec.tsx`,
 * `material-theme.spec.tsx`, `token-node.spec.tsx`); the row ADDRESSES are
 * guarded once, globally, by `tests/foundation/token-naming.spec.tsx`, which
 * already walks both `comp.primaryNavigationTab.*` and
 * `comp.secondaryNavigationTab.*`. So nothing here replays
 * `comp.*NavigationTab.* → md.sys.* → #hex` through fixture probes. What is
 * left is this family's own behavior: selection reporting with an ENABLED
 * positive control before any disabled assertion (false-pass guard), the
 * disabled rejection, the scrollable/leading/badge compositions, the
 * indicator-length math, the focus-outline channel and the custom-indicator
 * slot. Painted pixels stay with `tools/catalog-visual.mts`.
 */

import type { TabsTokenTrees } from '../../../src/components/tabs'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { primaryIndicatorLength, tabsFocusIndicator } from '../../../src/components/tabs'
import {
  PRIMARY_NAVIGATION_TAB_TOKENS,
  SECONDARY_NAVIGATION_TAB_TOKENS,
  TABS_TOKEN_NAMES,
} from '../../../src/components/tabs/tokens'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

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

test('selection: an ENABLED tab reports through onPress before any disabled test (false-pass guard)', async () => {
  const app = await open('./tests/fixtures/tabs.tsx', { clock: {} })
  expect(app.texts()).toContain('icon: home')
  await app.press('id:tb-favorites')
  expect(app.texts()).toContain('icon: favorites')
  await app.press('id:tb-home')
  expect(app.texts()).toContain('icon: home')
})

test('disabled: the positive control reports first, the disabled tab rejects presses', async () => {
  const app = await open('./tests/fixtures/tabs.tsx', { clock: {} })
  // positive control: an enabled tab of the SAME row reports
  await app.press('id:tg-enabled-tab')
  expect(app.texts()).toContain('gate: enabled-tab')
  // the disabled tab is inert
  expect(app.enabled('id:tg-locked')).toBe(false)
  await expect(() => app.press('id:tg-locked')).rejects.toThrow()
  expect(app.texts()).toContain('gate: enabled-tab')
})

test('scrollable: every tab renders and selection reports through the Scroll', async () => {
  const app = await open('./tests/fixtures/tabs.tsx', { clock: {} })
  expect(app.texts()).toContain('Chocolate')
  expect(app.texts()).toContain('Pistachio')
  expect(app.texts()).toContain('scroll: chocolate')
  await app.press('id:tsc-vanilla')
  expect(app.texts()).toContain('scroll: vanilla')
})

test('leading composition and badge slots render and stay pressable', async () => {
  const app = await open('./tests/fixtures/tabs.tsx', { clock: {} })
  // the LeadingIconTab rows press and report like stacked ones
  expect(app.texts()).toContain('leading: map')
  await app.press('id:tl-list')
  expect(app.texts()).toContain('leading: list')
  // the badges are caller elements: their counts are real spans
  expect(app.texts()).toContain('3')
  expect(app.texts()).toContain('2')
  await app.press('id:tb2-alerts')
  expect(app.texts()).toContain('badge: alerts')
})

test('helpers: the primary indicator length is the tab width minus the 2dp inset per side, floored at 24', () => {
  // The one number the component DERIVES at layout time; the row heights it
  // also derives are the declared height rows (./tokens.ts), read verbatim.
  expect(primaryIndicatorLength(90)).toBe(86)
  expect(primaryIndicatorLength(30)).toBe(26)
  expect(primaryIndicatorLength(24)).toBe(24)
  expect(primaryIndicatorLength(20)).toBe(24)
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

test('custom indicator: the slot replaces the default bar and follows the selection', async () => {
  // Headless engines lay out (onLayout fires — the inline fallback never
  // mounts here), so the DEFAULT rows show the sliding bar while the slot's
  // measured branch is what runs.
  const app = await open('./tests/fixtures/tabs.tsx', { clock: {} })
  // A default row mounts its sliding bar…
  expect(app.shows('id:tt-default-indicator')).toBe(true)
  // …the custom slot suppresses it and mounts the caller's MEASURED pill
  // (tabPositions populated — the pre-layout fallback branch stays off).
  expect(app.shows('id:tc-default-indicator')).toBe(false)
  expect(app.shows('id:tc-indicator')).toBe(true)
  // The slot's state tracks the selection: pressing the custom row's tab
  // updates the caption through the same onChange contract.
  await app.press('id:tc-music')
  await app.waitFor('text:custom: music')
  // The pill is still the caller's element after the selection moved.
  expect(app.shows('id:tc-indicator')).toBe(true)
})

test('reduced motion: selection still moves and the indicator bar still resolves', async () => {
  // The indicator jumps instead of springing and the pre-measure fallback
  // skips its LayoutAnimation; the selection contract is unchanged.
  const app = await open('./tests/fixtures/tabs.tsx', { clock: {}, reducedMotion: true })
  expect(app.texts()).toContain('icon: home')
  await app.press('id:tb-favorites')
  await app.waitFor('text:icon: favorites')
  expect(app.shows('id:tb')).toBe(true)
})

test('a11y: a badge is composed into the tab\'s ONE label, after the destination label', async () => {
  const app = await open('./tests/fixtures/tabs.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/tabs-focus.tsx', { platform: 'macos', clock: {} })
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
  const app = await open('./tests/fixtures/tabs-icon.tsx', { platform: 'macos', clock: {} })
  expect(app.texts()).toEqual(['selected: home'])
  expect(app.shows('role:tab[Home tab]')).toBe(true)
  expect(app.shows('role:tab[Search tab]')).toBe(true)
  await app.press('role:tab[Search tab]')
  await app.waitFor('text:selected: search')

  // The keyboard path uses the same names: first Tab, then Right selects.
  const arrows = await open('./tests/fixtures/tabs-icon.tsx', { platform: 'macos', clock: {} })
  await arrows.keyboard.press('tab')
  await arrows.keyboard.press('right')
  await arrows.waitFor('text:selected: search')
})

test('scrollable: an off-screen selected tab is scrolled into view through ScrollRef', async () => {
  const app = await open('./tests/fixtures/tabs-scroll.tsx', { platform: 'macos', clock: {} })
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
  const app = await open('./tests/fixtures/tabs-layout.tsx', { clock: {}, height: 2000 })
  await app.waitFor('id:tlong-status')
  await app.waitUntil(() => {
    const caption = app.texts().find(t => t.startsWith('label height: '))
    return caption !== undefined && Number(caption.slice('label height: '.length)) > 0
  })
  const height = Number(app.texts().find(t => t.startsWith('label height:'))?.slice('label height: '.length))
  expect(height).toBeGreaterThan(0)
  expect(height).toBeLessThan(30)
})

test('fixed row: every tab uses the widest width; align start and center place the group', async () => {
  interface Position { id: string, x: number, width: number }
  const parse = (text: string | undefined, tag: string): Position[] => {
    const prefix = `${tag}:`
    if (text === undefined || !text.startsWith(prefix))
      return []
    return text.slice(prefix.length).split(',').map((part) => {
      const [id, rest] = part.split('@')
      const [x, width] = (rest ?? '').split('+')
      return {
        id,
        x: Number(x),
        width: Number(width),
      }
    })
  }
  const app = await open('./tests/fixtures/tabs-layout.tsx', { clock: {}, height: 2000 })
  await app.waitUntil(() => {
    const start = parse(app.texts().find(t => t.startsWith('start:')), 'start')
    const center = parse(app.texts().find(t => t.startsWith('center:')), 'center')
    return start.length === 3 && center.length === 3 && start.every(p => p.width > 0)
  })
  const start = parse(app.texts().find(t => t.startsWith('start:')), 'start')
  const center = parse(app.texts().find(t => t.startsWith('center:')), 'center')
  // The widest intrinsic tab sizes the row; no tab exceeds it.
  const widest = Math.max(...start.map(p => p.width))
  expect(start.every(p => p.width === widest)).toBe(true)
  expect(start[0].x).toBe(0)
  // The centered group leaves a fluid leading margin.
  expect(center[0].x).toBeGreaterThan(start[0].x)
})
