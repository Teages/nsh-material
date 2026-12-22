/**
 * The list family's colour resolvers: a row's state-neutral paint set, the expand group's chip
 * rows and the focus indicator ring, each read from the component token tree.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ListTokens,ReorderListTokens}.kt
 */

import type { ViewStyle } from 'nsh'
import type { PressedLayer } from '../../foundation/ripple'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ListTokenContract } from './tokens'

import { blend, withAlpha } from '../../foundation/style'

/** The resolved colors of a row for a state, read from the component token tree (md.comp.list.*). */
export function listItemColors(
  state: {
    selected?: boolean
    disabled?: boolean
    /** The interaction row to resolve (`rest` when omitted). */
    interaction?: 'rest' | 'hover' | 'focus' | 'pressed'
    /** The caller's drag state; disabled rows still win first. */
    dragged?: boolean
    /** The baseline set: its dragged rows blend the hub rows instead of reading ReorderListTokens. */
    baseline?: boolean
  },
  tokens: ComponentTokenTree<ListTokenContract>,
): {
  container: string
  headline: AnimatedColor
  supporting: AnimatedColor
  overline: AnimatedColor
  leadingIcon: string
  trailingIcon: string
  trailingText: AnimatedColor
  /** The press feedback's one layer: the pressed state-layer row. */
  pressed: PressedLayer
  hoverBackground: string
  focusBackground: string
} {
  const selected = state.selected ?? false
  const item = tokens.listItem
  if (state.disabled) {
    const selectedDisabled = item.selected.disabled
    const content = (pair: { color: () => string, opacity: () => number }) =>
      withAlpha(pair.color(), pair.opacity())
    const container = selected
      ? content(selectedDisabled.container)
      : item.container.color()
    // The unselected disabled set has no trailing-supporting row; its content channel is the
    // same disabled pair the other text rows use.
    const trailingText = selected
      ? content(selectedDisabled.trailingSupportingText)
      : content(item.disabled.supportingText)
    const disabledRow = selected ? selectedDisabled : item.disabled
    const disabledLayer = disabledRow.stateLayer.color()
    // Interaction styles are unreachable while disabled (the engine skips hover/focus/active),
    // so these composites are reported for completeness only.
    return {
      container,
      headline: content(disabledRow.labelText),
      supporting: content(disabledRow.supportingText),
      overline: content(disabledRow.overline),
      leadingIcon: content(disabledRow.leadingIcon),
      trailingIcon: content(disabledRow.trailingIcon),
      trailingText,
      pressed: {
        color: disabledLayer,
        opacity: disabledRow.stateLayer.opacity(),
      },
      hoverBackground: blend(container, item.hover.stateLayer.color(), item.hover.stateLayer.opacity()),
      focusBackground: blend(container, item.focus.stateLayer.color(), item.focus.stateLayer.opacity()),
    }
  }
  const interaction = state.interaction ?? 'rest'
  const selectedRow = item.selected
  const dragged = state.dragged === true
  if (dragged && state.baseline !== true) {
    // Expressive/segmented rows take the ReorderListTokens set (androidx defaultListItemColors /
    // defaultSegmentedListItemColors): the dragged row wins over selection, while the state-layer
    // rows keep their own hover/focus/pressed rows over the dragged fill.
    const reorder = tokens.reorder.item
    const container = reorder.container.color()
    const hoverRow = selected ? selectedRow.hover.stateLayer : item.hover.stateLayer
    const focusRow = selected ? selectedRow.focus.stateLayer : item.focus.stateLayer
    const pressedRow = selected ? selectedRow.pressed.stateLayer : item.pressed.stateLayer
    return {
      container,
      headline: reorder.labelText.color(),
      supporting: reorder.supportingText.color(),
      overline: reorder.overline.color(),
      leadingIcon: reorder.leadingIcon.color(),
      trailingIcon: reorder.trailingIcon.color(),
      trailingText: reorder.trailingSupportingText.color(),
      pressed: {
        color: pressedRow.color(),
        opacity: pressedRow.opacity(),
      },
      hoverBackground: blend(container, hoverRow.color(), hoverRow.opacity()),
      focusBackground: blend(container, focusRow.color(), focusRow.opacity()),
    }
  }
  // The baseline dragged row replaces the container fill with the rest fill + the dragged state
  // layer; its supporting/overline/trailing-text rows have no dragged counterpart, so they stay at
  // rest.
  const draggedRow = selected ? selectedRow.dragged : item.dragged
  const restContainer = selected
    ? selectedRow.container.color()
    : item.container.color()
  const container = dragged
    ? blend(restContainer, draggedRow.stateLayer.color(), draggedRow.stateLayer.opacity())
    : restContainer
  const supporting = selected
    ? selectedRow.supportingText.color()
    : item.supportingText.color()
  const overline = selected
    ? selectedRow.overline.color()
    : item.overline.color()
  const trailingText = selected
    ? selectedRow.trailingSupportingText.color()
    : item.trailingSupportingText.color()
  // The hub's selected groups spell `leading-icon.color`, the unselected ones `leading-icon.icon.color`.
  let headline: AnimatedColor
  let leadingIcon: string
  let trailingIcon: string
  if (dragged) {
    // The dragged group wins over the selection/interaction rows (androidx checks `dragged`
    // before `selected`). Token nodes are proxies with no `has` trap, so `'icon' in node` is
    // always false — the hub's two spellings are known from `selected` instead.
    headline = draggedRow.labelText.color()
    if (selected) {
      leadingIcon = selectedRow.dragged.leadingIcon.color()
      trailingIcon = selectedRow.dragged.trailingIcon.color()
    }
    else {
      leadingIcon = item.dragged.leadingIcon.icon.color()
      trailingIcon = item.dragged.trailingIcon.icon.color()
    }
  }
  else if (selected) {
    const row = interaction === 'hover'
      ? selectedRow.hover
      : interaction === 'focus'
        ? selectedRow.focus
        : interaction === 'pressed'
          ? selectedRow.pressed
          : null
    headline = row
      ? row.labelText.color()
      : selectedRow.labelText.color()
    leadingIcon = row
      ? row.leadingIcon.color()
      : selectedRow.leadingIcon.color()
    trailingIcon = row
      ? row.trailingIcon.color()
      : selectedRow.trailingIcon.color()
  }
  else {
    const row = interaction === 'hover'
      ? item.hover
      : interaction === 'focus'
        ? item.focus
        : interaction === 'pressed'
          ? item.pressed
          : null
    headline = row
      ? row.labelText.color()
      : item.labelText.color()
    leadingIcon = row
      ? row.leadingIcon.icon.color()
      : item.leadingIcon.color()
    trailingIcon = row
      ? row.trailingIcon.icon.color()
      : item.trailingIcon.color()
  }
  const hoverRow = selected ? selectedRow.hover.stateLayer : item.hover.stateLayer
  const focusRow = selected ? selectedRow.focus.stateLayer : item.focus.stateLayer
  const pressedRow = selected ? selectedRow.pressed.stateLayer : item.pressed.stateLayer
  return {
    container,
    headline,
    supporting,
    overline,
    leadingIcon,
    trailingIcon,
    trailingText,
    pressed: {
      color: pressedRow.color(),
      opacity: pressedRow.opacity(),
    },
    hoverBackground: blend(container, hoverRow.color(), hoverRow.opacity()),
    focusBackground: blend(container, focusRow.color(), focusRow.opacity()),
  }
}

/** The resolved colors of the expand group (md.comp.list.expand.*). Pure data. */
export function listExpandColors(
  state: { expanded?: boolean },
  tokens: ComponentTokenTree<ListTokenContract>,
): {
  chipContainer: AnimatedColor
  chipIcon: string
  itemContainer: AnimatedColor
} {
  const expanded = state.expanded ?? false
  const collapsed = tokens.expand.collapsed.listItem.trailingIcon
  const expandedRow = tokens.expand.expanded.listItem
  return {
    chipContainer: expanded
      ? expandedRow.trailingIcon.container.color()
      : collapsed.container.color(),
    chipIcon: expanded
      ? expandedRow.trailingIcon.icon.color()
      : collapsed.icon.color(),
    // The set publishes only the EXPANDED item container row; a collapsed group paints the
    // standard list-item container.
    itemContainer: expandedRow.container.color(),
  }
}

/**
 * `md.comp.list.focus.indicator.*` as an nsh OUTLINE — the native channel for a
 * focus ring (a `borderWidth` would replace the row's own frame). A `null` row
 * returns `{}`.
 */
export function listFocusIndicator(tokens: ComponentTokenTree<ListTokenContract>): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
