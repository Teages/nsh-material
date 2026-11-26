/**
 * The Tabs family's component tokens: the hub's two navigation-tab sets, each its own
 * namespace and override address (`comp.primaryNavigationTab.*` /
 * `comp.secondaryNavigationTab.*`, see TABS_TOKEN_NAMES).
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 *
 * The primary set's inactive PRESSED layer is primary while hover/focus are on-surface
 * (androidx instead colors the ripple with the selected color). `activeIndicator.shape`
 * is the hub's "3, 3, 0, 0" (top corners only), where androidx rounds all four. The
 * secondary set's `container.shadow-color` stays unpublished: a level-0 tab draws no
 * shadow. Neither set has disabled rows (the projection lives in ./data.ts).
 */

import { PRIMARY_NAVIGATION_TAB_TOKENS } from './tokens-primary'
import { SECONDARY_NAVIGATION_TAB_TOKENS } from './tokens-secondary'

export * from './tokens-contract'
export * from './tokens-primary'
export * from './tokens-secondary'

/** The hub's two navigation-tab namespaces; the registration key IS the override address. */
export const TABS_TOKEN_NAMES = {
  primary: 'primaryNavigationTab',
  secondary: 'secondaryNavigationTab',
} as const

/** Both definitions under one handle — the two registration names stay the override addresses. */
export const TABS_TOKENS = {
  primary: PRIMARY_NAVIGATION_TAB_TOKENS,
  secondary: SECONDARY_NAVIGATION_TAB_TOKENS,
} as const
