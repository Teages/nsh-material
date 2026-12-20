/**
 * The navigation rail's pure placement math: the container's corner split, the destination row and
 * its pill boxes, the collapsed indicator's frame and scale, and the header's boxes. Numbers in,
 * style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { AnimatedNode, ViewStyle } from 'nsh'
import type { NavigationRailAlignment } from './types'

/** The absolute fill a rail overlay layer sits in. */
const ABSOLUTE_FILL = {
  position: 'absolute',
  left: 0,
  top: 0,
  right: 0,
  bottom: 0,
} as const

/** Destination-group justification for an alignment; the header stays OUTSIDE this group. */
export function navigationRailJustifyContent(
  alignment: NavigationRailAlignment = 'top',
): 'flex-start' | 'center' | 'flex-end' {
  return alignment === 'bottom'
    ? 'flex-end'
    : alignment === 'center'
      ? 'center'
      : 'flex-start'
}

/**
 * The modal docks on the start edge: the content-facing corners take the shape
 * row, the leading ones stay square so the scrim does not show through the
 * window corner. LTR assumed — RTL mirroring is a framework gap.
 */
export function navigationRailContainerShape(radius: number, overlay: boolean): ViewStyle {
  if (!overlay)
    return { borderRadius: radius }
  return {
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    borderTopRightRadius: radius,
    borderBottomRightRadius: radius,
  }
}

/** One destination row: the full-width target, its padding and its own corner. */
export function navigationRailItemBox(input: {
  /** The horizontal item set (side-by-side icon and label). */
  horizontal: boolean
  /** `container.height`, or the horizontal set's `short.container.height`. */
  minHeight: number
  /** The container shape row over that height. */
  radius: number
  /** `container.verticalSpace` (vertical rows only). */
  verticalSpace: number
  /** `item.vertical.iconLabelSpace` (vertical rows only). */
  iconLabelSpace: number
  /** `horizontal.fullWidth.leadingSpace` / `trailingSpace` (horizontal rows only). */
  leadingSpace: number
  trailingSpace: number
}): ViewStyle {
  if (input.horizontal) {
    return {
      // The full-width row (target-area rule); the 56dp pill hugs the content.
      width: '100%',
      minHeight: input.minHeight,
      paddingLeft: input.leadingSpace,
      paddingRight: input.trailingSpace,
      alignItems: 'center',
      borderRadius: input.radius,
      overflow: 'hidden',
    }
  }
  return {
    width: '100%',
    minHeight: input.minHeight,
    paddingTop: input.verticalSpace,
    paddingBottom: input.verticalSpace,
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: input.iconLabelSpace,
    borderRadius: input.radius,
    overflow: 'hidden',
  }
}

/** The expanded row's 56dp pill: icon and label side-by-side, hugging the content. */
export function navigationRailHorizontalPillBox(input: {
  height: number
  iconLabelSpace: number
  /** `activeIndicator.leadingSpace` / `trailingSpace` — the pill's internal icon spaces. */
  leadingSpace: number
  trailingSpace: number
  /** The active-indicator shape row over the pill height. */
  radius: number
}): ViewStyle {
  return {
    alignSelf: 'flex-start',
    height: input.height,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: input.iconLabelSpace,
    paddingLeft: input.leadingSpace,
    paddingRight: input.trailingSpace,
    borderRadius: input.radius,
  }
}

/** The collapsed row's 56×32 pill area: the icon centers in it, the indicator fills it behind. */
export function navigationRailVerticalPillBox(input: {
  width: number
  height: number
  /** `item.vertical.leadingSpace` / `trailingSpace` — the pill's internal icon spaces. */
  leadingSpace: number
  trailingSpace: number
}): ViewStyle {
  return {
    width: input.width,
    height: input.height,
    paddingLeft: input.leadingSpace,
    paddingRight: input.trailingSpace,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** The resting scale of the collapsed indicator: the icon's width inside the 56dp pill area. */
export function navigationRailIndicatorScale(iconSize: number, pillWidth: number): number {
  return iconSize / pillWidth
}

/** The collapsed indicator's frame: an absolute fill scaling about its center. */
export function navigationRailIndicatorFrame(radius: number, scaleX: number): ViewStyle {
  return {
    ...ABSOLUTE_FILL,
    pointerEvents: 'none',
    borderRadius: radius,
    transform: [
      {
        scaleX,
      },
    ],
  }
}

/** The collapsed indicator's fill inside that frame. */
export function navigationRailIndicatorFill(radius: number, backgroundColor: string): ViewStyle {
  return {
    ...ABSOLUTE_FILL,
    borderRadius: radius,
    backgroundColor,
  }
}

/** The header block: one header-space gap above the destinations, top-aligned in the rail. */
export function navigationRailHeaderBox(input: {
  /** The expanded variant (the caller's header moves to the start edge). */
  expanded: boolean
  /** `horizontal.fullWidth.leadingSpace` — the expanded header's inset. */
  leadingSpace: number
  /** `item.headerSpaceMinimum` — the menu→header and header→destinations gap. */
  gap: number
}): ViewStyle {
  return {
    alignSelf: 'stretch',
    alignItems: input.expanded
      ? 'flex-start'
      : 'center',
    paddingLeft: input.expanded
      ? input.leadingSpace
      : 0,
    rowGap: input.gap,
    marginBottom: input.gap,
  }
}

/** The caller's header row: centered on the icon column while collapsed. */
export function navigationRailHeaderSlotBox(expanded: boolean): ViewStyle {
  return {
    alignSelf: expanded
      ? 'flex-start'
      : 'stretch',
    flexDirection: 'row',
    justifyContent: expanded
      ? 'flex-start'
      : 'center',
  }
}

/**
 * The overlay panel's content column: the header over the scrolling destinations, counter-scaled
 * to the surface's overshoot stretch (the surface grows from its trailing edge; this shrinks by
 * the exact reciprocal, so the rows keep their width). It takes the place the Scroll had as the
 * root's own flex child: `flex: 1` with `minHeight: 0` lets the list shrink.
 */
export function navigationRailOverlayContentBox(counterScale: AnimatedNode | number): ViewStyle {
  return {
    alignSelf: 'stretch',
    flex: 1,
    minHeight: 0,
    alignItems: 'center',
    transformOrigin: 'right',
    transform: [
      { scaleX: counterScale },
    ],
  }
}
