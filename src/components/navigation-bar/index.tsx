/**
 * MD3 navigation bar: the Expressive flexible (short) bar — vertical items with
 * an active indicator, plus the horizontal item and the centered arrangement —
 * and the BASELINE bar (`variant="baseline"`, tokens in ./baseline-tokens.ts).
 *
 * The family is split by layer: `types` (props + the badge value), `data`/`badge-state` (the
 * icon/stroke, colour and badge derivations), `layout` (pure placement math), `model`/`item-model`
 * (signals + the reads they combine with) and one file per rendered layer (`bar`, `cell`,
 * `indicator`, `pill`, `state-layer`, `icon-box`, `label`). This file preserves the family's public
 * surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

export { NavigationBar } from './bar'
export {
  navigationBarIconState,
  navigationBarItemColors,
  SELECTED_ICON_STROKE_WIDTH,
} from './data'
export type { NavigationBarIconState } from './data'
export { FloatingNavigationBar } from './floating-bar'
export { FloatingNavigationBarItem } from './floating-cell'
export * from './floating-tokens'
export { navigationBarCenteredArrangement } from './layout'
export * from './tokens'
export * from './transitions'
export type {
  FloatingNavigationBarItemProps,
  FloatingNavigationBarProps,
  NavigationBarItem,
  NavigationBarProps,
} from './types'
