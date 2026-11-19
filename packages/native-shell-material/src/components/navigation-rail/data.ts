/**
 * The navigation rail's resolvers over its component tokens: a destination's per-state colours and
 * the container rows a presentation state selects (fill, elevation, corner radius, width, top space).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationRailTokenContract } from './tokens'
import type { NavigationRailOrientation, NavigationRailWidth } from './types'

import { withAlpha } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'

/**
 * The colors of a rail item for a selection state and orientation, read from the
 * `md.comp.navRail.*` tree. Pure data: call it inside JSX/computed when it must
 * be reactive; `tokens` is the tree the caller bound in its body.
 */
export function navigationRailItemColors(
  options: {
    selected: boolean
    orientation?: NavigationRailOrientation
  },
  tokens: ComponentTokenTree<NavigationRailTokenContract>,
): {
  /** The item icon's color (the static `Icon` paint). */
  icon: StaticColor
  /**
   * The label's Text color. The horizontal active label composes
   * `item.active.icon.color` — the hub publishes no horizontal label row.
   */
  label: AnimatedColor
  /** The pill fill — static: composited through `withAlpha(…, 0)` while unselected. */
  indicator: StaticColor
  /** The pressed row's color — the state-layer/ink base, the same in both selections. */
  stateLayer: StaticColor
  /** The hovered row's color at its own opacity row. */
  hoverBackground: string
  /** The focused row's color at its own opacity row. */
  focusBackground: string
  /** The pressed row's color at the pressed opacity row (native ripple / ported ink). */
  ripple: string
} {
  const horizontal = options.orientation === 'horizontal'
  const active = tokens.item.active
  const inactive = tokens.item.inactive
  const row = options.selected ? active : inactive
  const hovered = row.hovered.stateLayer.color()
  const focused = row.focused.stateLayer.color()
  const pressed = row.pressed.stateLayer.color()
  return {
    icon: options.selected
      ? active.icon.color()
      : inactive.icon.color(),
    label: options.selected
      ? horizontal
        ? active.icon.color()
        : active.labelText.color()
      : inactive.labelText.color(),
    indicator: active.indicator.color(),
    stateLayer: pressed,
    hoverBackground: withAlpha(hovered, active.hovered.stateLayer.opacity()),
    focusBackground: withAlpha(focused, active.focused.stateLayer.opacity()),
    ripple: withAlpha(pressed, active.pressed.stateLayer.opacity()),
  }
}

/** The container rows a presentation reads: the expanded (optionally modal) set or the collapsed one. */
export interface NavigationRailContainerState {
  /** The expanded container box (220–360dp). */
  expanded: boolean
  /** The expanded modal rows (surface-container, level 2, corner large). */
  modal: boolean
  /** The collapsed width set. */
  width: NavigationRailWidth
}

/** The rail surface's fill: the modal, expanded or collapsed container row. */
export function navigationRailContainerColor(
  state: NavigationRailContainerState,
  tokens: ComponentTokenTree<NavigationRailTokenContract>,
): AnimatedColor {
  if (state.expanded && state.modal)
    return tokens.expanded.modal.container.color()
  if (state.expanded)
    return tokens.expanded.container.color()
  return tokens.collapsed.container.color()
}

/** The rail surface's box shadow: the modal, expanded or collapsed elevation row. */
export function navigationRailContainerElevation(
  state: NavigationRailContainerState,
  tokens: ComponentTokenTree<NavigationRailTokenContract>,
): string | null {
  if (state.expanded && state.modal)
    return tokens.expanded.modal.container.elevation().boxShadow
  if (state.expanded)
    return tokens.expanded.container.elevation().boxShadow
  return tokens.collapsed.container.elevation().boxShadow
}

/** The rail surface's corner radius, referenced against the container width its shape row sees. */
export function navigationRailContainerRadius(
  state: NavigationRailContainerState,
  md: BaseTheme,
  tokens: ComponentTokenTree<NavigationRailTokenContract>,
): number {
  if (state.expanded && state.modal) {
    return cornerRadiusFrom(
      md,
      tokens.expanded.modal.container.shape(),
      tokens.expanded.container.width.minimum(),
    )
  }
  if (state.expanded) {
    return cornerRadiusFrom(
      md,
      tokens.expanded.container.shape(),
      tokens.expanded.container.width.minimum(),
    )
  }
  return cornerRadiusFrom(
    md,
    tokens.collapsed.container.shape(),
    navigationRailCollapsedWidth(state.width, tokens),
  )
}

/** The collapsed rail's width row: "narrow" 80dp or "wide" 96dp. */
export function navigationRailCollapsedWidth(
  width: NavigationRailWidth,
  tokens: ComponentTokenTree<NavigationRailTokenContract>,
): number {
  return width === 'wide'
    ? tokens.collapsed.container.width()
    : tokens.collapsed.narrow.container.width()
}

/** The rail's top padding: each container set publishes its own top-space row. */
export function navigationRailTopSpace(
  expanded: boolean,
  tokens: ComponentTokenTree<NavigationRailTokenContract>,
): number {
  return expanded
    ? tokens.expanded.topSpace()
    : tokens.collapsed.topSpace()
}
