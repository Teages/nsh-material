/**
 * The navigation bar's pure placement math: the centered arrangement split, the indicator pill and
 * its state-layer frames, the icon box with the badge's anchor, and the focus ring.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { ViewStyle } from 'nsh'

/**
 * NOTE: a percentage `bottom`/`left` pin does not land on the icon's corner in
 * this host, so the badge is placed with these lengths (badges specs §Measurements:
 * the pill overlaps 14×12dp, the dot is inset 6dp).
 */
const BADGE_DOT_INSET = 6
const BADGE_LARGE_HORIZONTAL_INSET = 12
const BADGE_LARGE_VERTICAL_OVERLAP = 14
const BADGE_LARGE_SIZE = 16

/** The centered split (androidx calculateCenteredContentHorizontalPadding): 10·(count+3)% of the width, ends even. */
export function navigationBarCenteredArrangement(itemCount: number): {
  group: number
  side: number
} {
  const group = itemCount > 6
    ? 100
    : Math.min(10 * (itemCount + 3), 100)
  return { group, side: (100 - group) / 2 }
}

/** The vertical item's indicator slot: the pill's own box, with the icon centered in it. */
export function navigationBarIndicatorSlotStyle(input: {
  width: number
  height: number
}): ViewStyle {
  return {
    position: 'relative',
    width: input.width,
    height: input.height,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** The resident pill: an absolute fill of its slot, rounded by the indicator's corner. */
export function navigationBarPillStyle(input: { radius: number }): ViewStyle {
  return {
    pointerEvents: 'none',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: input.radius,
  }
}

/** The state layer's own frame: the full pill, or the reduced capsule on an unselected item. */
export interface NavigationBarStateLayerFrame {
  top: number
  left?: number
  right?: number
  bottom?: number
  width?: number
  height?: number
  borderRadius: number
}

/** The horizontal item's state layer: the pill's whole box. */
export function navigationBarHorizontalStateLayerFrame(radius: number): NavigationBarStateLayerFrame {
  return {
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius,
  }
}

/**
 * The vertical item's state layer: the full pill when active, else the states figure's reduced
 * capsule — a circle the indicator's height, centered in the pill's slot (the page publishes no
 * width).
 */
export function navigationBarVerticalStateLayerFrame(input: {
  active: boolean
  pillWidth: number
  pillHeight: number
  radius: number
}): NavigationBarStateLayerFrame {
  const { active, pillWidth, pillHeight, radius } = input
  return active
    ? {
        top: 0,
        left: 0,
        width: pillWidth,
        height: pillHeight,
        borderRadius: radius,
      }
    : {
        top: 0,
        left: (pillWidth - pillHeight) / 2,
        width: pillHeight,
        height: pillHeight,
        borderRadius: radius,
      }
}

/** The horizontal pill's content row: its leading/trailing spaces and the derived vertical padding. */
export function navigationBarHorizontalPillContentStyle(input: {
  /** `activeIndicator.iconLabelSpace`. */
  gap: number
  leading: number
  trailing: number
  /** The pill's derived vertical padding. */
  vertical: number
}): ViewStyle {
  const { gap, leading, trailing, vertical } = input
  return {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: gap,
    // LEADING/TRAILING rows must stay logical: nsh mirrors start/end with
    // the layout direction, so physical left/right breaks RTL.
    paddingStart: leading,
    paddingEnd: trailing,
    paddingTop: vertical,
    paddingBottom: vertical,
  }
}

/** The icon's relative box, the badge's anchor. */
export function navigationBarIconBoxStyle(size: number): ViewStyle {
  return {
    position: 'relative',
    width: size,
    height: size,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/**
 * The badge's corner: a dot or a counting pill at the icon's top-trailing corner, placed with
 * lengths (see BADGE_*).
 */
export function navigationBarBadgeStyle(input: {
  /** `item.icon.size`: the icon box the badge hangs off. */
  size: number
  /** A dot badge (or a value with no count) is inset 6dp; a counting pill overlaps the icon's corner. */
  dot: boolean
}): ViewStyle {
  const { size, dot } = input
  return {
    pointerEvents: 'none',
    position: 'absolute',
    ...(dot
      ? {
          top: 0,
          start: size - BADGE_DOT_INSET,
        }
      : {
          top: BADGE_LARGE_VERTICAL_OVERLAP - BADGE_LARGE_SIZE,
          start: size - BADGE_LARGE_HORIZONTAL_INSET,
        }),
  }
}

/**
 * The indicator's focus ring: the set's thickness, colour and offset as an outline.
 *
 * NOTE: no `outlineStyle` here. The indicator overlay is no focus stop, so the ring follows the
 * item cell's `focus-visible` through the `group-focus-visible/md-nav-bar-item:` class, and its
 * resting `outline-none` is the one switch: the inline width, colour and offset paint only while
 * a class says the outline is solid.
 */
export function navigationBarFocusRing(input: {
  thickness: number
  color: string
  offset: number
}): ViewStyle {
  return {
    outlineWidth: input.thickness,
    outlineColor: input.color,
    outlineOffset: input.offset,
  }
}
