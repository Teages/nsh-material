/**
 * Navigation drawer's per-destination read model: the selection and interaction state, the resolved
 * colours, the icon slot's heavier stroke, the accessible name and the press report, resolved once
 * per row. Placement math stays out: the row's layers call `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { PressedLayer } from '../../foundation/ripple'
import type { NavigationDrawerModel } from './model'
import type {
  NavigationDrawerEntry,
  NavigationDrawerIcon,
  NavigationDrawerItem,
} from './types'

import { Keyboard, platform, signal } from 'nsh'
import { iconName } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { navigationDrawerItemColors } from './data'

/**
 * NOTE: accessibility.md wants a non-outline selected icon, but the built-in set is
 * stroke-only, so a selected name without `activeIcon` takes one heavier stroke.
 */
const SELECTED_ICON_STROKE_WIDTH = 2.5

export function createNavigationDrawerDestinationModel(
  entry: () => NavigationDrawerEntry,
  model: NavigationDrawerModel,
) {
  const tokens = model.tokens
  const md = model.md
  // Rows are keyed by id, so the ripple lives for the row's lifetime.
  const ripple = createRipple()
  const item = () => entry() as NavigationDrawerItem
  /** This destination's index among the item entries. */
  const itemIndex = () => model.itemIndex(item())
  const rovingItem = model.itemProps(itemIndex())
  const selected = () => model.props.value === item().id
  const disabled = () => item().disabled === true
  /** The row is ONE element, so the badge's text joins its name AFTER the destination. */
  const accessibilityName = () => {
    const name = item().accessibilityLabel ?? item().label
    const badge = item().badge !== undefined
      ? (item().badgeLabel ?? '')
      : ''
    return badge === ''
      ? name
      : `${name}, ${badge}`
  }
  // The per-state CONTENT rows reach the Icon and Text: pressed > focus > hover.
  const interaction = signal({ hover: false, focus: false, pressed: false })
  const setInteraction = (patch: Partial<{ hover: boolean, focus: boolean, pressed: boolean }>) =>
    interaction.update(s => ({
      ...s,
      ...patch,
    }))
  const state = (): 'hover' | 'focus' | 'pressed' | undefined => {
    const s = interaction()
    return s.pressed
      ? 'pressed'
      : s.focus
        ? 'focus'
        : s.hover ? 'hover' : undefined
  }
  const colors = () =>
    navigationDrawerItemColors({
      selected: selected(),
      state: state(),
    }, tokens)
  /** The press feedback's one layer: the pressed row, in both selection states. */
  const inkLayer = (): PressedLayer => ({
    color: colors().pressed,
    opacity: tokens.pressed.stateLayer.opacity(),
  })
  const testID = () => model.props.testID
    ? `${model.props.testID}-item-${item().id}`
    : `item-${item().id}`
  const press = () => {
    // On web, dismissing the keyboard also blurs the selected destination.
    if (platform.os !== 'web')
      Keyboard.dismiss()
    model.props.onChange?.(item().id)
  }

  const label = () => item().label
  const badge = () => item().badge
  const labelType = () => tokens.labelText.type()
  const activeLabelWeight = () => tokens.active.labelText.weight()
  const icon = (): NavigationDrawerIcon | undefined => selected()
    ? (item().activeIcon ?? item().icon)
    : item().icon
  const iconSize = () => tokens.icon.size()
  const iconStrokeWidth = () => {
    const spec = item().icon
    return selected()
      && item().activeIcon === undefined
      && spec !== undefined
      && iconName(spec) !== undefined
      ? SELECTED_ICON_STROKE_WIDTH
      : undefined
  }

  const rowMinHeight = () => tokens.activeIndicator.height()
  const rowRadius = () =>
    cornerRadiusFrom(md, tokens.activeIndicator.shape(), tokens.activeIndicator.height())

  return {
    model,
    ripple,
    rovingItem,
    itemIndex,
    selected,
    disabled,
    accessibilityName,
    setInteraction,
    colors,
    inkLayer,
    testID,
    press,
    label,
    badge,
    labelType,
    activeLabelWeight,
    icon,
    iconSize,
    iconStrokeWidth,
    rowMinHeight,
    rowRadius,
  }
}

export type NavigationDrawerDestinationModel = ReturnType<typeof createNavigationDrawerDestinationModel>
