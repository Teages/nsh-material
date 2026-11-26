/**
 * The navigation drawer's component tokens (`comp.navigationDrawer.*`): the public surface over the
 * contract, values and resolver modules.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

export { NAVIGATION_DRAWER_TOKEN_NAME } from './tokens-contract'
export type {
  NavigationDrawerContainerSetTokenContract,
  NavigationDrawerFocusIndicatorTokenContract,
  NavigationDrawerInteractionRowTokenContract,
  NavigationDrawerInteractionTokenContract,
  NavigationDrawerLabelTextTokenContract,
  NavigationDrawerStateLayerColorTokenContract,
  NavigationDrawerStateLayerTokenContract,
  NavigationDrawerTokenContract,
} from './tokens-contract'
export { drawerFocusIndicator } from './tokens-resolve'
export { NAVIGATION_DRAWER_TOKENS } from './tokens-values'
