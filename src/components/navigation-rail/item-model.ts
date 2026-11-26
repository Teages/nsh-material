/**
 * Navigation rail's per-destination read model: the reads a row, a press and the group's roving
 * focus combine, resolved once per row. Every member is a closure over the SAME item/index
 * accessors — placement math stays out, the row's layers call `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { NavigationRailModel } from './model'
import type { NavigationRailItem } from './types'

import { createRipple } from '../../foundation/ripple'
import { springTransition, withAlpha } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { navigationRailIndicatorScale } from './layout'

export function createNavigationRailItemModel(
  item: () => NavigationRailItem,
  index: () => number,
  model: NavigationRailModel,
) {
  const rail = model.rail
  const tokens = model.tokens
  const md = model.md
  const ripple = createRipple()
  const rovingItem = model.roving.itemProps(index())

  const selected = () => rail.value === item().id
  const disabled = () => item().disabled === true
  const horizontal = () => model.horizontalItems()
  const colors = () => model.itemColors(selected())
  /** The item is ONE element: the badge's spoken text joins its name AFTER the destination. */
  const accessibilityName = () => {
    const name = item().accessibilityLabel ?? item().label
    const badge = item().badge !== undefined
      ? (item().badgeLabel ?? '')
      : ''
    return badge === ''
      ? name
      : `${name}, ${badge}`
  }
  const testID = () => rail.testID
    ? `${rail.testID}-${item().id}`
    : item().id
  const press = () => {
    if (!disabled())
      rail.onChange?.(item().id)
  }
  /** The initial-focus fallback: the first enabled destination's node. */
  const firstEnabled = () => item().id === model.firstEnabledId()

  const label = () => item().label
  const badge = () => item().badge
  const icon = () => selected()
    ? (item().activeIcon ?? item().icon)
    : item().icon
  const iconSize = () => tokens.item.icon.size()

  /** The row's own box: `container.height`, or the horizontal set's short row. */
  const rowHeight = () => horizontal()
    ? tokens.item.short.container.height()
    : tokens.item.container.height()
  const rowRadius = () => cornerRadiusFrom(md, tokens.item.container.shape(), rowHeight())
  const rowVerticalSpace = () => tokens.item.container.verticalSpace()
  const fullWidthLeading = () => tokens.item.horizontal.fullWidth.leadingSpace()
  const fullWidthTrailing = () => tokens.item.horizontal.fullWidth.trailingSpace()
  const iconLabelSpace = () => horizontal()
    ? tokens.item.horizontal.iconLabelSpace()
    : tokens.item.vertical.iconLabelSpace()

  const horizontalPillHeight = () => tokens.item.horizontal.activeIndicator.height()
  const horizontalPillRadius = () => cornerRadiusFrom(
    md,
    tokens.item.activeIndicator.shape(),
    horizontalPillHeight(),
  )
  const horizontalPillLeading = () => tokens.item.activeIndicator.leadingSpace()
  const horizontalPillTrailing = () => tokens.item.activeIndicator.trailingSpace()
  const horizontalLabelType = () => tokens.item.horizontal.labelText.type()

  const verticalPillWidth = () => tokens.item.vertical.activeIndicator.width()
  const verticalPillHeight = () => tokens.item.vertical.activeIndicator.height()
  // The pill's internal icon spaces: 24 + 16 + 16 = the published 56dp width.
  const verticalPillLeading = () => tokens.item.vertical.leadingSpace()
  const verticalPillTrailing = () => tokens.item.vertical.trailingSpace()
  const indicatorRadius = () => cornerRadiusFrom(
    md,
    tokens.item.activeIndicator.shape(),
    verticalPillHeight(),
  )
  const indicatorScale = () => selected()
    ? 1
    : navigationRailIndicatorScale(iconSize(), verticalPillWidth())
  /** The fill while unselected: the active row composited to zero alpha (it still fades). */
  const indicatorFill = () => selected()
    ? colors().indicator
    : withAlpha(colors().indicator, 0)
  const verticalLabelType = () => tokens.item.vertical.labelText.type()
  const labelShown = () => model.alwaysShowLabel || selected()

  /** The effects spring over the standard curve (colour and opacity transitions). */
  const effectsSpring = () => springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard'))
  /** The fast-spatial spring over the standard curve (the collapsed indicator's scale). */
  const spatialSpring = () => springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard'))

  return {
    model,
    ripple,
    rovingItem,
    selected,
    disabled,
    horizontal,
    colors,
    accessibilityName,
    testID,
    press,
    firstEnabled,
    label,
    badge,
    icon,
    iconSize,
    rowHeight,
    rowRadius,
    rowVerticalSpace,
    fullWidthLeading,
    fullWidthTrailing,
    iconLabelSpace,
    horizontalPillHeight,
    horizontalPillRadius,
    horizontalPillLeading,
    horizontalPillTrailing,
    horizontalLabelType,
    verticalPillWidth,
    verticalPillHeight,
    verticalPillLeading,
    verticalPillTrailing,
    indicatorRadius,
    indicatorScale,
    indicatorFill,
    verticalLabelType,
    labelShown,
    effectsSpring,
    spatialSpring,
  }
}

export type NavigationRailItemModel = ReturnType<typeof createNavigationRailItemModel>
