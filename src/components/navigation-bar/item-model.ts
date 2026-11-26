/**
 * A destination cell's reactive read model: the focus/hover signals, the selection indicator's
 * animated pair and every read over props and tokens they are combined with. Every member is a
 * closure over the SAME props object — the cell body runs once, so a style expression is where a
 * read becomes a dependency. Placement math stays out: each render layer calls `./layout` with
 * these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationBarBaselineTokenContract } from './baseline-tokens'
import type { NavigationBarTokenContract } from './tokens'
import type { NavigationBarItem } from './types'

import { computed, createAnimatedValue, effect, signal } from 'nsh'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { navigationBarBadgeState } from './badge-state'
import { baselineItemColors, navigationBarIconState, navigationBarItemColors } from './data'

/** The cell's own props: the destination, the bar's selection and the press sink. */
export interface NavigationBarItemCellProps {
  item: () => NavigationBarItem
  value: () => string
  onChange?: (id: string) => void
  testID?: string
  variant?: 'expressive' | 'baseline'
}

export function createNavigationBarItemModel(
  props: NavigationBarItemCellProps,
  deps: {
    tokens: ComponentTokenTree<NavigationBarTokenContract>
    /** The BASELINE set, read only when `variant === 'baseline'`. */
    baselineTokens: ComponentTokenTree<NavigationBarBaselineTokenContract>
    md: BaseTheme
  },
) {
  // nsh looks a context up once: the caller binds `tokens`/`baselineTokens`/`md` in the cell body,
  // so the model takes them as arguments rather than looking anything up itself.
  const { tokens, baselineTokens, md } = deps
  const item = props.item
  const ripple = createRipple()
  const focused = signal(false)
  const hovered = signal(false)

  const baseline = () => props.variant === 'baseline'
  const active = () => props.value() === item().id
  const disabled = () => item().disabled === true
  // The horizontal (start-icon) item; the baseline set has no horizontal rows.
  const horizontal = () => !baseline() && item().iconPosition === 'start'
  const colors = computed(() =>
    baseline()
      ? baselineItemColors(
          {
            selected: active(),
            disabled: disabled(),
          },
          baselineTokens,
        )
      : navigationBarItemColors(
          {
            selected: active(),
            disabled: disabled(),
          },
          tokens,
        ),
  )
  // NOTE: the ShortNavigationBarItem contract has no alwaysShowLabel switch (ShortNavigationBar.kt:222-223).
  const showLabel = () => horizontal() || item().alwaysShowLabel !== false || active()
  /** The badge's drawn/spoken state and its placement, classified once for both layers. */
  const badge = () => navigationBarBadgeState(item(), active())
  /** The item is ONE element, so the badge's text joins its name AFTER the destination. */
  const accessibilityName = () => {
    const name = item().accessibilityLabel ?? item().label
    const text = badge().text
    return text === ''
      ? name
      : `${name}, ${text}`
  }

  // androidx's size/alpha pair: scaleX on fast-spatial plus a fast-effects fade; a
  // mount starts at its target, so it never animates in.
  const expand = createAnimatedValue(active()
    ? 1
    : 0)
  const appear = createAnimatedValue(active()
    ? 1
    : 0)
  effect(() => {
    const on = active()
    void springTo(expand, on ? 1 : 0, springPresetFrom(md, 'fastSpatial'))
    appear.spring(on ? 1 : 0, springPresetFrom(md, 'fastEffects'))
  })

  const iconSize = () => baseline()
    ? baselineTokens.icon.size()
    : tokens.item.icon.size()
  /** The icon to paint and the stroke it takes (a built-in name is reweighted while selected). */
  const iconState = () => navigationBarIconState({
    icon: item().icon,
    activeIcon: item().activeIcon,
    selected: active(),
  })
  const pill = () => baseline()
    ? baselineTokens.activeIndicator()
    : tokens.item.vertical.activeIndicator()
  const horizontalPill = () => tokens.item.horizontal.activeIndicator()
  const pillShape = () => baseline()
    ? baselineTokens.activeIndicator.shape()
    : tokens.item.activeIndicator.shape()
  const pillRadius = () => cornerRadiusFrom(md, pillShape(), pill().height)
  const horizontalPillRadius = () => cornerRadiusFrom(md, pillShape(), horizontalPill().height)
  /** androidx StartIconIndicatorVerticalPadding = (height − icon)/2: no token row exists. */
  const horizontalPillPadding = () => (horizontalPill().height - iconSize()) / 2
  // The baseline centers its content in the 80dp bar instead (no hub between-space row).
  const verticalPadding = () => baseline()
    ? 0
    : tokens.item.vertical.container.betweenSpace()
  /** The baseline's active label rides its own weight-700 `type`; every other cell uses the item row. */
  const labelType = () => baseline()
    ? (active()
        ? baselineTokens.active.labelText.type()
        : baselineTokens.labelText.type())
    : (horizontal()
        ? tokens.item.horizontal.labelText.type()
        : tokens.item.vertical.labelText.type())
  /** The state layer's own alpha, drawn ON the indicator (specs §States): focus wins over hover. */
  const overlayColor = () => {
    if (disabled() || (!hovered() && !focused()))
      return 'transparent'
    const paint = colors()
    return focused()
      ? paint.focusOverlay
      : paint.hoverOverlay
  }
  /**
   * NOTE: the flexible set publishes no `focus.indicator` row, so its ring reads the sys rows
   * outside the indicator; the baseline set reads its own inset row.
   */
  const ring = (): { thickness: number, color: string, offset: number } | null => {
    const ownRows = baseline()
    const thickness = ownRows
      ? baselineTokens.focus.indicator.thickness()
      : md.sys.state.focusIndicator.thickness()
    const offset = ownRows
      ? baselineTokens.focus.indicator.outlineOffset()
      : md.sys.state.focusIndicator.outerOffset()
    if (thickness === null || offset === null)
      return null
    return {
      thickness,
      color: ownRows
        ? baselineTokens.focus.indicator.color()
        : md.sys.color.secondary(),
      offset,
    }
  }

  return {
    props,
    item,
    ripple,
    focused,
    hovered,
    expand,
    appear,
    active,
    disabled,
    horizontal,
    colors,
    showLabel,
    badge,
    accessibilityName,
    iconSize,
    iconState,
    pill,
    horizontalPill,
    pillRadius,
    horizontalPillRadius,
    horizontalPillPadding,
    verticalPadding,
    labelType,
    overlayColor,
    ring,
  }
}

export type NavigationBarItemModel = ReturnType<typeof createNavigationBarItemModel>
