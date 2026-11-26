/**
 * The Carousel's full-screen layout: one edge-to-edge focal item per viewport, no content padding,
 * 16dp between items (AndroidX exposes no full-screen keyline provider).
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { CarouselKeyline } from './keyline-list'

import { CAROUSEL_DEFAULTS } from './keyline-arrangement'
import { keylineListOf } from './keyline-list'

/**
 * The full-screen layout: one edge-to-edge focal item per viewport, no content padding, 16dp between
 * items (specs.md). AndroidX exposes no full-screen keyline provider, so this is the table through the
 * same pivot math.
 */
export function fullScreenKeylineList(options: {
  carouselMainAxisSize: number
  itemSpacing: number
}): CarouselKeyline[] {
  const size = options.carouselMainAxisSize
  if (size === 0)
    return []
  const anchorSize = CAROUSEL_DEFAULTS.anchorSize
  return keylineListOf(
    [
      { size: anchorSize, isAnchor: true },
      { size, isAnchor: false },
      { size: anchorSize, isAnchor: true },
    ],
    size,
    options.itemSpacing,
    'start',
  )
}
