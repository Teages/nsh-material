/**
 * The Carousel's measurement-table constants and its arrangement search: AndroidX `Arrangement.kt`'s
 * fit / cost / lowest-cost search, plus the clamp, modulo and lerp used by the keyline math.
 *
 * Ported from AndroidX Material3 `Arrangement.kt` (Apache-2.0; Copyright The
 * Android Open Source Project). See `THIRD_PARTY_NOTICES.md`.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import { elevationBleed, shadowBleedGrid } from '../../foundation/style'

/** The provider defaults (also the defaults of the exported pure helpers). */
export const CAROUSEL_DEFAULTS = {
  /** 8dp between items (16dp in the full-screen table). */
  itemSpacing: 8,
  fullScreenItemSpacing: 16,
  leadingPadding: 16,
  trailingPadding: 16,
  /** Level1 hover shadow bottom bleed, on the 4dp grid. */
  verticalPadding: shadowBleedGrid(elevationBleed('level1').bottom),
  /** Small items clamp to 40–56dp (specs.md / guidelines.md). */
  minSmallItemWidth: 40,
  maxSmallItemWidth: 56,
  /** androidx `CarouselDefaults.AnchorSize`: off-arrangement fillers, floored at `minSmallItemWidth`. */
  anchorSize: 10,
  mediumLargeItemDiffThreshold: 0.85,
  /** Neither source defaults the large size: 60% of the inner width. */
  preferredLargeRatio: 0.6,
  /** Neither source defaults the uncontained width: 75% of it. */
  uncontainedItemRatio: 0.75,
  /** The hub fixes no item height; 180dp lets the demos render unconfigured. */
  itemHeight: 180,
  /** Item widths range 9:16 … 16:9. */
  minAspectRatio: 9 / 16,
  maxAspectRatio: 16 / 9,
  /** The Show all button's 4dp padding. */
  showAllPadding: 4,
} as const

/** A resolved large/medium/small arrangement (Arrangement.kt). */
export interface CarouselArrangement {
  priority: number
  smallSize: number
  smallCount: number
  mediumSize: number
  mediumCount: number
  largeSize: number
  largeCount: number
}

export interface CarouselArrangementSearch {
  availableSpace: number
  itemSpacing: number
  targetSmallSize: number
  minSmallSize: number
  maxSmallSize: number
  smallCounts: readonly number[]
  targetMediumSize: number
  mediumCounts: readonly number[]
  targetLargeSize: number
  largeCounts: readonly number[]
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Kotlin's `%` for positive moduli (always non-negative). */
export function modulo(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus
}

export function lerp(from: number, to: number, fraction: number): number {
  return from + (to - from) * fraction
}

/**
 * Arrangement.kt `fit`: fits the arrangement into the available space — small items within their clamp,
 * then the large size with media at `(large + small) / 2`, then the ±10% medium flex.
 */
function fitArrangement(
  priority: number,
  search: CarouselArrangementSearch,
  smallCount: number,
  mediumCount: number,
  largeCount: number,
): CarouselArrangement {
  const totalItemCount = largeCount + mediumCount + smallCount
  const availableSpaceWithoutSpacing
    = search.availableSpace - Math.max(0, totalItemCount - 1) * search.itemSpacing
  let arrangedSmallSize = clamp(search.targetSmallSize, search.minSmallSize, search.maxSmallSize)
  let arrangedMediumSize = search.targetMediumSize
  let arrangedLargeSize = search.targetLargeSize

  const totalSpaceTaken
    = arrangedLargeSize * largeCount
      + arrangedMediumSize * mediumCount
      + arrangedSmallSize * smallCount
  const delta = availableSpaceWithoutSpacing - totalSpaceTaken

  if (smallCount > 0 && delta > 0) {
    arrangedSmallSize += Math.min(
      delta / smallCount,
      search.maxSmallSize - arrangedSmallSize,
    )
  }
  else if (smallCount > 0 && delta < 0) {
    arrangedSmallSize += Math.max(
      delta / smallCount,
      search.minSmallSize - arrangedSmallSize,
    )
  }
  if (smallCount === 0)
    arrangedSmallSize = 0

  // Solve availableSpace = large*largeCount + ((large+small)/2)*mediumCount + small*smallCount for large.
  arrangedLargeSize
    = (availableSpaceWithoutSpacing
      - (smallCount + mediumCount / 2) * arrangedSmallSize)
    / (largeCount + mediumCount / 2)
  arrangedMediumSize = (arrangedLargeSize + arrangedSmallSize) / 2

  // Counter a large-size adjustment with the medium item's ±10% flex.
  if (mediumCount > 0 && arrangedLargeSize !== search.targetLargeSize) {
    const targetAdjustment = (search.targetLargeSize - arrangedLargeSize) * largeCount
    const availableMediumFlex = arrangedMediumSize * 0.1 * mediumCount
    const distribute = Math.min(Math.abs(targetAdjustment), availableMediumFlex)
    if (targetAdjustment > 0) {
      arrangedMediumSize -= distribute / mediumCount
      arrangedLargeSize += distribute / largeCount
    }
    else {
      arrangedMediumSize += distribute / mediumCount
      arrangedLargeSize -= distribute / largeCount
    }
  }

  return {
    priority,
    smallSize: arrangedSmallSize,
    smallCount,
    mediumSize: arrangedMediumSize,
    mediumCount,
    largeSize: arrangedLargeSize,
    largeCount,
  }
}

function arrangementCost(
  arrangement: CarouselArrangement,
  targetLargeSize: number,
): number {
  const valid
    = arrangement.largeCount > 0
      && arrangement.smallCount > 0
      && arrangement.mediumCount > 0
      ? arrangement.largeSize > arrangement.mediumSize
      && arrangement.mediumSize > arrangement.smallSize
      : arrangement.largeCount > 0 && arrangement.smallCount > 0
        ? arrangement.largeSize > arrangement.smallSize
        : true
  if (!valid)
    return Number.MAX_VALUE
  return Math.abs(targetLargeSize - arrangement.largeSize) * arrangement.priority
}

/**
 * Arrangement.kt `findLowestCostArrangement`: every permutation of the counts, fitted, keeping the
 * lowest cost (closest to the target large size); earlier priorities win ties.
 */
export function findLowestCostArrangement(
  search: CarouselArrangementSearch,
): CarouselArrangement | null {
  let lowest: CarouselArrangement | null = null
  let priority = 1
  for (const largeCount of search.largeCounts) {
    for (const mediumCount of search.mediumCounts) {
      for (const smallCount of search.smallCounts) {
        const arrangement = fitArrangement(priority, search, smallCount, mediumCount, largeCount)
        if (
          lowest === null
          || arrangementCost(arrangement, search.targetLargeSize)
          < arrangementCost(lowest, search.targetLargeSize)
        ) {
          lowest = arrangement
          if (arrangementCost(arrangement, search.targetLargeSize) === 0)
            return lowest
        }
        priority++
      }
    }
  }
  return lowest
}
