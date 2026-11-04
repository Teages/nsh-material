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
  const app = await open('./packages/native-shell-material/tests/fixtures/tabs.tsx', { clock: {} })
  expect(app.texts()).toContain('icon: home')
  await app.press('id:tb-favorites')
  expect(app.texts()).toContain('icon: favorites')
  await app.press('id:tb-home')
  expect(app.texts()).toContain('icon: home')
})

test('disabled: the positive control reports first, the disabled tab rejects presses', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tabs.tsx', { clock: {} })
  // positive control: an enabled tab of the SAME row reports
  await app.press('id:tg-enabled-tab')
  expect(app.texts()).toContain('gate: enabled-tab')
  // the disabled tab is inert
  expect(app.enabled('id:tg-locked')).toBe(false)
  await expect(() => app.press('id:tg-locked')).rejects.toThrow()
  expect(app.texts()).toContain('gate: enabled-tab')
})

test('scrollable: every tab renders and selection reports through the Scroll', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tabs.tsx', { clock: {} })
  expect(app.texts()).toContain('Chocolate')
  expect(app.texts()).toContain('Pistachio')
  expect(app.texts()).toContain('scroll: chocolate')
  await app.press('id:tsc-vanilla')
  expect(app.texts()).toContain('scroll: vanilla')
})

test('leading composition and badge slots render and stay pressable', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tabs.tsx', { clock: {} })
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

test('focus indicator: the unresolved sys rows draw no ring, so the native outline channel stays empty', () => {
  const trees = bareTrees()
  // Both sets read the same sys rows, whose numeric values are absent from the
  // pinned snapshots (the sys `focusIndicator` note): the resolver produces no
  // outline and the focus state layer stays the cue. A theme assignment at
  // those rows is consumed — the stub mapping is `tests/components/list`'s and
  // `switch`'s (same channel, same three rows).
  expect(tabsFocusIndicator('primary', trees)).toEqual({})
  expect(tabsFocusIndicator('secondary', trees)).toEqual({})
})

test('custom indicator: the slot replaces the default bar and follows the selection', async () => {
  // Driven through the catalog app (the fixtures sit outside this task's
  // file budget; playground/tests/navigation.spec.tsx is the pattern). Headless
  // engines lay out (onLayout fires — the inline fallback never mounts
  // here), so the DEFAULT rows show the sliding bar while the slot's
  // measured branch is what runs.
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press('id:entry-tabs')
  await app.waitFor('id:detail-page')
  // A default row mounts its sliding bar…
  expect(app.shows('id:demo-tabs-primary-text-default-indicator')).toBe(true)
  // …the custom slot suppresses it and mounts the caller's MEASURED pill
  // (tabPositions populated — the pre-layout fallback branch stays off).
  expect(app.shows('id:demo-tabs-custom-default-indicator')).toBe(false)
  expect(app.shows('id:demo-tabs-custom-indicator')).toBe(true)
  expect(app.shows('id:demo-tabs-custom-indicator-fallback')).toBe(false)
  // The slot's state tracks the selection: pressing the custom row's tab
  // updates the demo caption through the same onChange contract.
  await app.press('id:demo-tabs-custom-favorites')
  await app.waitFor('text:Selected: Favorites')
  // The pill is still the caller's element after the selection moved.
  expect(app.shows('id:demo-tabs-custom-indicator')).toBe(true)
})

test('reduced motion: selection still moves and the indicator bar still resolves', async () => {
  // The indicator jumps instead of springing and the pre-measure fallback
  // skips its LayoutAnimation; the selection contract is unchanged.
  const app = await open('./packages/native-shell-material/tests/fixtures/tabs.tsx', { clock: {}, reducedMotion: true })
  expect(app.texts()).toContain('icon: home')
  await app.press('id:tb-favorites')
  await app.waitFor('text:icon: favorites')
  expect(app.shows('id:tb')).toBe(true)
})
