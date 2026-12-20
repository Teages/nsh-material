/**
 * MD3 Expressive navigation rail: the collapsed/expanded (and wide) destination
 * rail, vertical or horizontal items, with an optional dismissible modal.
 *
 * The family is split by layer: `types` (props + unions), `data` (resolvers over the token tree),
 * `layout` (pure placement math), `model`/`item-model` (signals + the reads they combine with),
 * `motion` (the width's layout animation and the overlay panel timeline), `keys` (the
 * focus-independent Escape binding) and one file per rendered layer (`rail`, `surface`, `overlay`,
 * `header`, `menu`, `item`, `item-horizontal`,
 * `item-vertical`, `indicator`, `badge`, `icons`). This file preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 *
 * UNIMPLEMENTED(behavior, framework): predictive-back PROGRESS for the modal
 * rail (guidelines "Predictive back only applies to the modal expanded
 * navigation rail") — nsh's Dialog and BackHandler expose the back press only.
 */

export { navigationRailItemColors } from './data'
export { navigationRailJustifyContent } from './layout'
export { NavigationRail } from './rail'
export * from './tokens'
export type {
  NavigationRailAlignment,
  NavigationRailIcon,
  NavigationRailItem,
  NavigationRailOrientation,
  NavigationRailProps,
  NavigationRailVariant,
  NavigationRailWidth,
} from './types'
