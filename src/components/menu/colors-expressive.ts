/**
 * The Expressive vertical menu's row colors (standard/vibrant), read from its own
 * `md.comp.menus.*` set.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { PressedLayer } from '../../foundation/ripple'
import type {
  AnimatedColor,
  ComponentTokenTree,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { MenusTokenContract } from './tokens'
import type { MenuColor, MenuItemInteraction } from './types'

import { blend, withAlpha } from '../../foundation/style'

/** The Expressive vertical menu's row colors (standard/vibrant). */
export function expressiveMenuItemColors(
  color: MenuColor,
  state: {
    selected?: boolean
    disabled?: boolean
    interaction?: MenuItemInteraction
  },
  menus: ComponentTokenTree<MenusTokenContract>,
): {
  label: AnimatedColor
  leadingIcon: StaticColor
  trailingIcon: StaticColor
  trailingText: AnimatedColor
  supporting: StaticColor
  container: string | null
  /** The press feedback's one layer: the pressed row's state layer. */
  pressed: PressedLayer
  hoverBackground: string
  focusBackground: string
} {
  const set = menus[color]
  const item = set.item
  const selected = state.selected ?? false
  const interaction = state.interaction ?? 'rest'
  const disabledOpacity = menus.disabledOpacity()
  const selectedContainer = selected
    ? item.selectedContainer()
    : null
  // The selected row's state layer is its own content color: the set's selected
  // state-layer rows are on-tertiary-container (standard) / on-tertiary (vibrant).
  const layerColor = selected
    ? item.selectedLabelText()
    : item.stateLayer()
  const opacity = interaction === 'pressed'
    ? menus.pressedOpacity()
    : interaction === 'focus'
      ? menus.focusOpacity()
      : menus.hoverOpacity()
  const composite = selectedContainer === null
    ? withAlpha(layerColor, opacity)
    : blend(selectedContainer, layerColor, opacity)
  const label = selected
    ? item.selectedLabelText()
    : item.labelText()
  const supporting = selected
    ? item.selectedLabelText()
    : item.supportingText()
  const leadingIcon = selected
    ? item.selectedLabelText()
    : item.leadingIcon()
  const trailingIcon = selected
    ? item.selectedLabelText()
    : item.trailingIcon()
  // The disabled projection: the set's disabled.* rows, at the 0.38 disabled opacity.
  const disabledLabel = selected
    ? item.selectedLabelText()
    : item.disabledLabelText()
  const disabledSupporting = selected
    ? item.selectedLabelText()
    : item.disabledSupportingText()
  const base = {
    label: state.disabled
      ? withAlpha(disabledLabel, disabledOpacity)
      : label,
    leadingIcon: state.disabled
      ? withAlpha(disabledLabel, disabledOpacity)
      : leadingIcon,
    trailingIcon: state.disabled
      ? withAlpha(disabledLabel, disabledOpacity)
      : trailingIcon,
    trailingText: state.disabled
      ? withAlpha(disabledLabel, disabledOpacity)
      : label,
    supporting: state.disabled
      ? withAlpha(disabledSupporting, disabledOpacity)
      : supporting,
    // A disabled SELECTED row keeps its selection fill, dimmed (the set's
    // selected.disabled.container.color + .container.opacity rows).
    container: state.disabled
      ? (selectedContainer === null
          ? null
          : withAlpha(selectedContainer, disabledOpacity))
      : selectedContainer,
    pressed: {
      color: layerColor,
      opacity: menus.pressedOpacity(),
    },
    hoverBackground: composite,
    focusBackground: composite,
  }
  return base
}
