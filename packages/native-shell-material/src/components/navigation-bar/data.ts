/**
 * The navigation bar's derivations: the icon and stroke a destination paints, and the item colour
 * set for a state in either token set.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { IconSource } from '../../foundation/icon'
import type {
  AnimatedColor,
  ComponentTokenTree,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { NavigationBarBaselineTokenContract } from './baseline-tokens'
import type { NavigationBarTokenContract } from './tokens'

import { iconName } from '../../foundation/icon'
import { blend, withAlpha } from '../../foundation/style'

/**
 * NOTE: the page asks for **semibold** weight but publishes no number
 * (guidelines.md §Icons:113-117), so 2.5 is a house step above the 2-grid build
 * stroke — the same step the button family's toggle uses.
 */
export const SELECTED_ICON_STROKE_WIDTH = 2.5

/** The icon a destination paints, and the weight its Canvas glyph takes. */
export interface NavigationBarIconState {
  readonly icon: IconSource
  /** A Canvas-only weight approximation; `undefined` leaves the icon unchanged. */
  readonly strokeWidth: number | undefined
}

/** The icon to paint and the stroke it takes: `activeIcon` wins, else a built-in name is reweighted. */
export function navigationBarIconState(state: {
  icon: IconSource
  activeIcon?: IconSource
  selected?: boolean
}): NavigationBarIconState {
  const selected = state.selected === true
  const icon = selected
    ? (state.activeIcon ?? state.icon)
    : state.icon
  const strokeWidth = selected
    && state.activeIcon === undefined
    && iconName(icon) !== undefined
    ? SELECTED_ICON_STROKE_WIDTH
    : undefined
  return { icon, strokeWidth }
}

/** The colors of one `md.comp.navBar.*` item for a state; call it inside JSX/computed to stay reactive. */
export function navigationBarItemColors(
  state: {
    selected?: boolean
    disabled?: boolean
  },
  tokens: ComponentTokenTree<NavigationBarTokenContract>,
): {
  indicator: AnimatedColor
  icon: StaticColor
  /** One label row serves both item positions; the disabled dim is a string. */
  label: AnimatedColor
  stateLayer: StaticColor
  /** `stateLayer` at the pressed alpha (native ripple / ported ink). */
  ripple: string
  /** The state layers pre-blended over the bar fill (theme stateLayerBackground semantics). */
  hoverBackground: string
  focusBackground: string
  /** The same state layers as their own alpha, painted ON the indicator. */
  hoverOverlay: string
  focusOverlay: string
} {
  const selected = state.selected ?? false
  const container = tokens.container.color()
  const rows = selected ? tokens.item.active : tokens.item.inactive
  const hovered = rows.hovered.stateLayer()
  const focused = rows.focused.stateLayer()
  const pressed = rows.pressed.stateLayer()
  const hoverBackground = blend(container, hovered.color, hovered.opacity)
  const focusBackground = blend(container, focused.color, focused.opacity)
  // Translucent, so a selected pill shows through; an opaque blend would hide it.
  const hoverOverlay = withAlpha(hovered.color, hovered.opacity)
  const focusOverlay = withAlpha(focused.color, focused.opacity)
  const ripple = withAlpha(pressed.color, pressed.opacity)
  if (state.disabled) {
    // androidx dims the unselected content colors to 0.38; the indicator stays undimmed.
    return {
      indicator: tokens.item.active.indicator.color(),
      icon: tokens.item.disabled.icon.color(),
      label: tokens.item.disabled.labelText.color(),
      stateLayer: pressed.color,
      ripple,
      hoverBackground,
      focusBackground,
      hoverOverlay,
      focusOverlay,
    }
  }
  return {
    indicator: tokens.item.active.indicator.color(),
    icon: selected
      ? tokens.item.active.icon.color()
      : tokens.item.inactive.icon.color(),
    label: selected
      ? tokens.item.active.labelText.color()
      : tokens.item.inactive.labelText.color(),
    stateLayer: pressed.color,
    ripple,
    hoverBackground,
    focusBackground,
    hoverOverlay,
    focusOverlay,
  }
}

/** The BASELINE bar's item colors, in the same shape as `navigationBarItemColors` (the cell reads one shape). */
export function baselineItemColors(
  state: { selected?: boolean, disabled?: boolean },
  tokens: ComponentTokenTree<NavigationBarBaselineTokenContract>,
): ReturnType<typeof navigationBarItemColors> {
  const selected = state.selected ?? false
  const container = tokens.container.color()
  const rows = selected ? tokens.active : tokens.inactive
  const hovered = {
    color: rows.hover.stateLayer.color(),
    opacity: tokens.hover.stateLayer.opacity(),
  }
  const focused = {
    color: rows.focus.stateLayer.color(),
    opacity: tokens.focus.stateLayer.opacity(),
  }
  const pressed = {
    color: rows.pressed.stateLayer.color(),
    opacity: tokens.pressed.stateLayer.opacity(),
  }
  const hoverBackground = blend(container, hovered.color, hovered.opacity)
  const focusBackground = blend(container, focused.color, focused.opacity)
  const hoverOverlay = withAlpha(hovered.color, hovered.opacity)
  const focusOverlay = withAlpha(focused.color, focused.opacity)
  const ripple = withAlpha(pressed.color, pressed.opacity)
  if (state.disabled) {
    return {
      indicator: tokens.activeIndicator.color(),
      icon: tokens.disabled.icon.color(),
      label: tokens.disabled.labelText.color(),
      stateLayer: pressed.color,
      ripple,
      hoverBackground,
      focusBackground,
      hoverOverlay,
      focusOverlay,
    }
  }
  return {
    indicator: tokens.activeIndicator.color(),
    icon: selected
      ? tokens.active.icon.color()
      : tokens.inactive.icon.color(),
    label: selected
      ? tokens.active.labelText.color()
      : tokens.inactive.labelText.color(),
    stateLayer: pressed.color,
    ripple,
    hoverBackground,
    focusBackground,
    hoverOverlay,
    focusOverlay,
  }
}
