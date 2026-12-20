/**
 * MD3 Expressive navigation drawer: the modal / standard / dismissible sheet of
 * destinations, with headline, sections, an active-indicator pill and badges.
 *
 * The family is split by layer: `types` (props + entry types), `data` (resolvers over the token
 * tree), `layout` (pure placement math), `model`/`destination-model` (signals + the reads they
 * combine with), `gesture` (the pan-to-dismiss input), `keys` (the focus-independent Escape
 * binding; back and the sheet swipe are the native modal layer's, `foundation/modal-surface`),
 * `focus` (the modal's open pass), `motion`
 * (the dismissible dock's layout animation and the modal scrim/panel timeline) and one file per
 * rendered layer (`content`, `dock`, `overlay`, `destination`, `destination-content`,
 * `section-label`, `icon-slot`). This file preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

export { navigationDrawerItemColors } from './data'
export { NavigationDrawer } from './drawer'
export * from './tokens'
export type {
  NavigationDrawerDivider,
  NavigationDrawerEntry,
  NavigationDrawerIcon,
  NavigationDrawerItem,
  NavigationDrawerProps,
  NavigationDrawerSectionLabel,
  NavigationDrawerVariant,
} from './types'
