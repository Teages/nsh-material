/**
 * The Carousel's pure placement math: the item's slot margin, the viewport and item-row boxes and the
 * content-padding clip, along either scroll axis. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { ViewStyle } from 'nsh'
import type { CarouselGeometry } from './geometry-model'
import type { CarouselOrientation } from './types'

/** The margin that centres an item's frame in its layout slot (a no-op when the frame fills it). */
export function carouselSlotMargin(slotWidth: number, width: number): number {
  return Math.max(0, (slotWidth - width) / 2)
}

/** The viewport box: the item's cross/main size plus the cross-axis padding. */
export function carouselViewportStyle(
  itemHeight: number,
  verticalPadding: number,
  orientation: CarouselOrientation = 'horizontal',
): ViewStyle {
  if (orientation === 'vertical') {
    // Vertical layouts size their viewport along the scroll axis; the caller can override the height.
    return {
      width: '100%',
      height: itemHeight,
    }
  }
  return {
    width: '100%',
    height: itemHeight + 2 * verticalPadding,
  }
}

/**
 * Contained layouts clip at the content padding (only the uncontained one bleeds over it), so no filler
 * shows at rest and no item renders inside the content inset.
 */
export function carouselClipStyle(geometry: CarouselGeometry, clipped: boolean): ViewStyle {
  const vertical = geometry.orientation === 'vertical'
  return {
    width: '100%',
    height: '100%',
    ...(vertical
      ? {
          paddingTop: clipped
            ? geometry.leadingPadding
            : 0,
          paddingBottom: clipped
            ? geometry.trailingPadding
            : 0,
        }
      : {
          paddingLeft: clipped
            ? geometry.leadingPadding
            : 0,
          paddingRight: clipped
            ? geometry.trailingPadding
            : 0,
        }),
  }
}

/** The item row's box: the content padding sits on the row when the viewport does not clip it. */
export function carouselRowStyle(input: {
  geometry: CarouselGeometry
  clipped: boolean
  verticalPadding: number
}): ViewStyle {
  const { geometry, clipped, verticalPadding } = input
  if (geometry.orientation === 'vertical') {
    return {
      flexDirection: 'column',
      alignItems: 'center',
      width: '100%',
      // The row spans the pager content plus the end-shift room, so the last item can pin.
      height: geometry.contentWidth,
      paddingTop: clipped
        ? 0
        : geometry.leadingPadding,
      paddingBottom: clipped
        ? 0
        : geometry.trailingPadding,
      paddingLeft: verticalPadding,
      paddingRight: verticalPadding,
      gap: geometry.itemSpacing,
    }
  }
  return {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    // The row spans the pager content plus the end-shift room, so the last item can pin.
    width: geometry.contentWidth,
    paddingLeft: clipped
      ? 0
      : geometry.leadingPadding,
    paddingRight: clipped
      ? 0
      : geometry.trailingPadding,
    paddingTop: verticalPadding,
    paddingBottom: verticalPadding,
    gap: geometry.itemSpacing,
  }
}
