/**
 * Navigation rail's reactive read model: the presentation state a presenter hands down, the
 * destinations' roving focus and node bookkeeping, and the reads over props and tokens the surface
 * layers combine. Every member is a closure over the SAME props object — the component body runs
 * once, so a style expression is where a read becomes a dependency. Placement math stays out: each
 * render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { ViewRef } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationRailContainerState } from './data'
import type { NavigationRailTokenContract } from './tokens'
import type {
  NavigationRailAlignment,
  NavigationRailOrientation,
  NavigationRailSurfaceProps,
} from './types'

import { effect, LayoutAnimation, setAccessibilityFocus, signal } from 'nsh'
import { focusSilently } from '../../foundation/focus'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { rovingFocus } from '../../foundation/roving-focus'
import {
  navigationRailCollapsedWidth,
  navigationRailContainerColor,
  navigationRailContainerElevation,
  navigationRailContainerRadius,
  navigationRailItemColors,
  navigationRailTopSpace,
} from './data'
import { railWidthLayout } from './motion'

export function createNavigationRailModel(
  props: NavigationRailSurfaceProps,
  tokens: ComponentTokenTree<NavigationRailTokenContract>,
  md: BaseTheme,
) {
  // nsh looks a context up once: the caller binds `tokens`/`md` in the component body, so the
  // model takes them as arguments rather than looking anything up itself.
  const rail = props.rail
  const variant = () => props.variant
  const orientation = (): NavigationRailOrientation =>
    props.orientation ?? (variant() === 'expanded'
      ? 'horizontal'
      : 'vertical')
  const horizontalItems = () => orientation() === 'horizontal'
  // The horizontal item set needs the expanded container's 220–360dp box.
  const expandedContainer = () => variant() === 'expanded' || horizontalItems()
  const width = rail.width ?? 'narrow'
  const modal = () => props.modalSurface === true || (expandedContainer() && (rail.modal ?? false))
  const alignment: NavigationRailAlignment = rail.alignment ?? 'top'
  const alwaysShowLabel = rail.alwaysShowLabel ?? true
  /** The caller's header; a function gets the rail's effective expansion (`{ expanded }`). */
  const headerNode = () =>
    typeof rail.header === 'function'
      ? rail.header({ expanded: variant() === 'expanded' })
      : rail.header

  // A layout-animation command leads the batch it lands in: announce before the commit.
  let prevVariant = props.variant
  effect(() => {
    const next = props.variant
    if (next === prevVariant)
      return
    prevVariant = next
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(railWidthLayout(md))
  })

  // The destinations are ONE Tab stop (foundation/roving-focus): the arrows move
  // the focus, Enter/Space press the focused row, disabled rows are skipped.
  const keyboardStop = signal(-1)
  const roving = rovingFocus({
    count: () => rail.items.length,
    orientation: 'vertical',
    disabled: index => rail.items[index]?.disabled === true,
    initial: () => keyboardStop(),
  })
  /** Item nodes by index, so a dropped focus() can be retried once the stop exists. */
  const itemNodes: (ViewRef | undefined)[] = []
  const firstEnabledId = () => {
    const index = roving.active()
    return index >= 0
      ? rail.items[index]?.id
      : undefined
  }
  // Initial focus (accessibility.md §Initial focus): the built-in menu, else the
  // caller's `headerRef`, else the first enabled destination. Silent: the open pass is the
  // library's act, not a Tab, so a tooltip on the node reveals nothing for it.
  let menuNode: ViewRef | undefined
  let firstItem: ViewRef | undefined
  let focusedInitial = false
  const headerRefNode = () =>
    typeof rail.headerRef === 'function'
      ? rail.headerRef()
      : rail.headerRef
  effect(() => {
    if (!props.overlay || focusedInitial)
      return
    const node = menuNode ?? headerRefNode() ?? firstItem
    if (node === undefined)
      return
    focusedInitial = true
    setAccessibilityFocus(node)
    focusSilently(node)
  })
  /** The header menu's node (the initial focus order starts there). */
  const rememberMenu = (node: ViewRef) => {
    menuNode = node
  }
  /** The first enabled destination's node (the initial focus order's last fallback). */
  const rememberFirstItem = (node: ViewRef) => {
    firstItem = node
  }

  const container = (): NavigationRailContainerState => ({
    expanded: expandedContainer(),
    modal: modal(),
    width,
  })
  const containerColor = (): AnimatedColor => navigationRailContainerColor(container(), tokens)
  const containerElevation = () => navigationRailContainerElevation(container(), tokens)
  const containerRadius = () => navigationRailContainerRadius(container(), md, tokens)
  const collapsedWidth = () => navigationRailCollapsedWidth(width, tokens)
  const topSpace = () => navigationRailTopSpace(expandedContainer(), tokens)
  const expandedWidth = () => ({
    minimum: tokens.expanded.container.width.minimum(),
    maximum: tokens.expanded.container.width.maximum(),
  })
  const itemGap = () => expandedContainer()
    ? tokens.expanded.betweenItemSpace()
    : tokens.collapsed.item.verticalSpace()
  const itemColors = (selected: boolean) => navigationRailItemColors(
    {
      selected,
      orientation: horizontalItems()
        ? 'horizontal'
        : 'vertical',
    },
    tokens,
  )

  return {
    rail,
    tokens,
    md,
    variant,
    horizontalItems,
    expandedContainer,
    alignment,
    alwaysShowLabel,
    headerNode,
    keyboardStop,
    roving,
    itemNodes,
    firstEnabledId,
    rememberMenu,
    rememberFirstItem,
    containerColor,
    containerElevation,
    containerRadius,
    collapsedWidth,
    topSpace,
    expandedWidth,
    itemGap,
    itemColors,
  }
}

export type NavigationRailModel = ReturnType<typeof createNavigationRailModel>
