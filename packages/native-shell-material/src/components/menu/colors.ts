/**
 * Menu's row colors and keyboard focus ring: the baseline row's per-state rows read from
 * the List family's live `comp.list.listItem.*` tree.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Menu.kt
 * - .agents/skills/material-3/references/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/MenuTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentTokenTree,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { ListTokenContract } from '../list/tokens'
import type { MenuTokenContract } from './tokens'
import type { MenuItemInteraction } from './types'

import { blend, withAlpha } from '../../foundation/style'

/**
 * specs.md Menu focus indicator: 3dp, secondary, inner offset -3dp. The pinned
 * `md.sys.state.focusIndicator` rows are null, so the ring falls back to these.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3

/**
 * The colors of a menu item for one state, read from the List family's live
 * `comp.list.listItem.*` tree (the hub deprecates the nested menu rows).
 */
export function menuItemColors(
  state: {
    selected?: boolean
    disabled?: boolean
    /** The interaction row to resolve (`rest` when omitted). */
    interaction?: MenuItemInteraction
  },
  tokens: ComponentTokenTree<ListTokenContract>,
  menuTokens?: ComponentTokenTree<MenuTokenContract>,
): {
  /** ANIMATED: the label Text's `color` (its only consumer). */
  label: AnimatedColor
  /** STATIC: the leading icon slot's Icon Canvas paint. */
  leadingIcon: StaticColor
  /**
   * STATIC: the trailing icon slot's Icon Canvas paint (also the selected
   * row's trailing check).
   */
  trailingIcon: StaticColor
  /** ANIMATED: the trailing Text's `color` (its only consumer). */
  trailingText: AnimatedColor
  /** The supporting text's color (Expressive vertical menu). */
  supporting: AnimatedColor
  /** The selection fill; null = transparent. STATIC: also the hover/focus blend base. */
  container: string | null
  /** The interaction's state-layer color. STATIC: the ported ink reads it. */
  stateLayer: string
  /** The native ripple / ported ink color: the PRESSED row's layer at its own opacity. */
  ripple: string
  /** The flat hover background (the layer over the rest fill). */
  hoverBackground: string
  /** The flat focus background (the layer over the rest fill). */
  focusBackground: string
} {
  const I = tokens.listItem
  const selected = state.selected ?? false
  const interaction = state.interaction ?? 'rest'
  // The rest fill: the selected row's own container row, else transparent (the
  // standalone list's surface fill would cover the menu panel).
  const container = selected
    ? I.selected.container.color()
    : null
  const layerOf = (kind: 'hover' | 'focus' | 'pressed'): {
    color: StaticColor
    opacity: number
  } => {
    const row = selected ? I.selected[kind].stateLayer : I[kind].stateLayer
    return {
      color: row.color(),
      opacity: row.opacity(),
    }
  }
  const composite = (layer: { color: string, opacity: number }): string =>
    container === null
      ? withAlpha(layer.color, layer.opacity)
      : blend(container, layer.color, layer.opacity)
  const pressed = layerOf('pressed')
  const hoverBackground = composite(layerOf('hover'))
  const focusBackground = composite(layerOf('focus'))
  const ripple = withAlpha(pressed.color, pressed.opacity)

  if (state.disabled) {
    const dim = (pair: { color: () => StaticColor, opacity: () => number }) =>
      withAlpha(pair.color(), pair.opacity())
    const disabledRow = selected ? I.selected.disabled : I.disabled
    const label = dim(disabledRow.labelText)
    // A disabled SELECTED row keeps its selection fill, dimmed: androidx's containerColor
    // ignores `enabled` (ListItemDefaults.kt), and the list's selected.disabled row
    // carries the 0.38 projection.
    const disabledContainer = selected
      ? dim(I.selected.disabled.container)
      : null
    const over = (layer: { color: string, opacity: number }): string =>
      disabledContainer === null
        ? withAlpha(layer.color, layer.opacity)
        : blend(disabledContainer, layer.color, layer.opacity)
    return {
      label,
      leadingIcon: dim(disabledRow.leadingIcon),
      trailingIcon: dim(disabledRow.trailingIcon),
      // The baseline publishes no trailing-text row; the disabled content
      // projection is the same one the label carries.
      trailingText: label,
      supporting: label,
      container: disabledContainer,
      // Unreachable while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: pressed.color,
      ripple,
      hoverBackground: over(layerOf('hover')),
      focusBackground: over(layerOf('focus')),
    }
  }

  const kind = interaction === 'rest'
    ? null
    : interaction
  const selectedRow = kind ? I.selected[kind] : null
  const plainRow = kind ? I[kind] : null
  const label: AnimatedColor = selected
    ? selectedRow
      ? selectedRow.labelText.color()
      : I.selected.labelText.color()
    : plainRow
      ? plainRow.labelText.color()
      : I.labelText.color()
  const leadingIcon = selected
    ? selectedRow
      ? selectedRow.leadingIcon.color()
      : I.selected.leadingIcon.color()
    : plainRow
      ? plainRow.leadingIcon.icon.color()
      : I.leadingIcon.color()
  const trailingIcon = selected
    ? selectedRow
      ? selectedRow.trailingIcon.color()
      : I.selected.trailingIcon.color()
    : plainRow
      ? plainRow.trailingIcon.icon.color()
      : I.trailingIcon.color()
  const layerRow = selectedRow
    ? selectedRow.stateLayer
    : plainRow
      ? plainRow.stateLayer
      : selected
        ? I.selected.pressed.stateLayer
        : I.pressed.stateLayer
  return {
    label,
    leadingIcon,
    trailingIcon,
    // The selected row reuses its selected content color for the trailing text (the set
    // publishes no selected trailing-text row).
    trailingText: selected
      ? I.selected.labelText.color()
      : menuTokens
        ? menuTokens.trailingText.color()
        : I.trailingSupportingText.color(),
    supporting: selected
      ? I.selected.labelText.color()
      : I.labelText.color(),
    container,
    stateLayer: layerRow.color(),
    ripple,
    hoverBackground,
    focusBackground,
  }
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE; the pinned sys rows are null, so it
 * falls back to specs.md's 3dp / -3dp. `focusVisibleStyle` only: the hub names it the
 * KEYBOARD focus indicator, and the engine shows `focus-visible` for a keyboard-moved focus.
 */
export function menuFocusIndicator(
  tokens: ComponentTokenTree<MenuTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = tokens.focus.indicator.outline.offset() ?? FOCUS_RING_OFFSET
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
