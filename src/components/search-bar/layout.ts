/**
 * The search bar's pure placement math: the pill's width budget inside the measuring slot.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { SearchBarAlignment, SearchBarWidthMode } from './types'

/** The bounded clamp (androidx SearchBarMinWidth / SearchBarMaxWidth). */
export const SEARCH_BAR_MIN_WIDTH = 360
export const SEARCH_BAR_MAX_WIDTH = 720
/** Adaptive sizing: up to the breakpoint fill, then hold it, then half the space. */
export const SEARCH_BAR_ADAPTIVE_BREAKPOINT = 312
export const SEARCH_BAR_ADAPTIVE_FRACTION = 0.5

/** The pill's box inside the measuring slot: its width and the margin left beside it. */
export interface SearchBarWidthBudget {
  width: number | '100%'
  margin: number
}

/** The pill's width and margin for a slot width and the variant's own margin. */
export function searchBarWidthBudget(
  slot: number,
  margin: number,
): SearchBarWidthBudget {
  if (!(slot > 0))
    return { width: '100%', margin }
  const inner = slot - margin * 2
  if (inner >= SEARCH_BAR_MIN_WIDTH) {
    return {
      width: Math.min(SEARCH_BAR_MAX_WIDTH, inner),
      margin,
    }
  }
  // NOTE: Preserving the spec minimum after margins reach zero can overflow a narrow host.
  return {
    width: SEARCH_BAR_MIN_WIDTH,
    margin: Math.max(0, Math.min(margin, (slot - SEARCH_BAR_MIN_WIDTH) / 2)),
  }
}

/**
 * The bounded app-bar width: fills the available span up to 720dp, and never exceeds a
 * narrower host (androidx widthIn(360, 720) is constrained by its parent).
 */
export function searchBarBoundedWidth(available: number): number {
  if (!(available > 0))
    return 0
  return Math.min(SEARCH_BAR_MAX_WIDTH, available)
}

/**
 * The adaptive app-bar width (androidx SearchBarWidth.adaptive, SearchBar.kt ~3180):
 * up to 312dp fills the span; between 312 and 624dp stays 312dp; above 624dp takes
 * half the span. A maxWidth cap applies afterwards and the result stays in the span.
 */
export function searchBarAdaptiveWidth(
  available: number,
  maxWidth?: number,
): number {
  if (maxWidth !== undefined && !(maxWidth > 0))
    throw new RangeError('searchBarMaxWidth must be greater than 0')
  if (!(available > 0))
    return 0
  const target = available <= SEARCH_BAR_ADAPTIVE_BREAKPOINT
    ? available
    : Math.max(
        SEARCH_BAR_ADAPTIVE_BREAKPOINT,
        Math.round(available * SEARCH_BAR_ADAPTIVE_FRACTION),
      )
  return Math.min(available, maxWidth === undefined
    ? target
    : Math.min(target, maxWidth))
}

/** The app-bar search bar's width for a policy and available span. */
export function searchBarAppBarWidth(input: {
  available: number
  mode?: SearchBarWidthMode
  maxWidth?: number
}): number {
  return (input.mode ?? 'bounded') === 'adaptive'
    ? searchBarAdaptiveWidth(input.available, input.maxWidth)
    : searchBarBoundedWidth(input.available)
}

/** The flex justification of a search bar aligned inside its available span. */
export function searchBarAlignmentJustify(
  alignment: SearchBarAlignment = 'center',
): 'flex-start' | 'center' | 'flex-end' {
  return alignment === 'start'
    ? 'flex-start'
    : alignment === 'end'
      ? 'flex-end'
      : 'center'
}
