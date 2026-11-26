/**
 * Tabs' pure value math: the primary indicator's length and target track, the fixed row's shared
 * tab width, the scroll-into-view target and the arrow walk's index arithmetic. Numbers in,
 * numbers out.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { Bounds } from 'nsh'
import type { TabsVariant } from './types'

/** The hub's §Measurements values and androidx's constants that are not token rows. */
export const INDICATOR_INSET = 2
/** androidx clamps the indicator at the same 24dp floor. */
export const INDICATOR_MIN_LENGTH = 24

/** The primary indicator's length for a tab slot: the tab width minus 2dp per side, at least 24dp. */
export function primaryIndicatorLength(tabWidth: number): number {
  return Math.max(
    tabWidth - 2 * INDICATOR_INSET,
    INDICATOR_MIN_LENGTH,
  )
}

/** The sliding bar's target track: the selected tab's origin plus the variant's inset and length. */
export function indicatorTrack(
  variant: TabsVariant,
  bounds: Bounds,
): { x: number, width: number } {
  return {
    x: variant === 'secondary'
      ? bounds.origin.x
      : bounds.origin.x + INDICATOR_INSET,
    width: variant === 'secondary'
      ? bounds.size.width
      : primaryIndicatorLength(bounds.size.width),
  }
}

/** Fixed-row tab width: the widest intrinsic tab, capped by the row slot. */
export function fixedTabWidth(input: {
  ids: readonly string[]
  /** The first (natural) width of each fixed tab. */
  intrinsicWidths: Record<string, number>
  rowWidth: number
}): number {
  const { ids, intrinsicWidths, rowWidth } = input
  if (rowWidth <= 0 || ids.length === 0)
    return 0
  let widest = 0
  for (const id of ids) {
    const intrinsic = intrinsicWidths[id]
    if (intrinsic === undefined)
      return 0
    widest = Math.max(widest, intrinsic)
  }
  return Math.min(widest, rowWidth / ids.length)
}

/**
 * The scroll offset that brings a tab's frame into the viewport's visible range; only moves when
 * the frame is outside it (centering is deliberately not attempted).
 */
export function scrollIntoViewTarget(input: {
  /** The tab frame's left and right edges in the scroll content. */
  left: number
  right: number
  /** The scroll's current offset and viewport width. */
  current: number
  viewport: number
}): number {
  const { left, right, current, viewport } = input
  if (left < current)
    return left
  if (right > current + viewport)
    return right - viewport
  return current
}

/** The next ENABLED index from `from` in `delta` steps; movement clamps at the ends (no wrap). */
export function stepIndex(disabled: readonly boolean[], from: number, delta: number): number {
  let i = from
  while (i + delta >= 0 && i + delta < disabled.length) {
    i += delta
    if (!disabled[i])
      return i
  }
  return from
}

/** The first enabled index (Home), or -1 when every tab is disabled. */
export function firstEnabledIndex(disabled: readonly boolean[]): number {
  return disabled.indexOf(false)
}

/** The last enabled index (End), or -1 when every tab is disabled. */
export function lastEnabledIndex(disabled: readonly boolean[]): number {
  for (let i = disabled.length - 1; i >= 0; i--) {
    if (!disabled[i])
      return i
  }
  return -1
}

/** The selection's index in `ids`, floored at 0 (the custom indicator's state). */
export function selectedIndex(ids: readonly string[], id: string): number {
  return Math.max(0, ids.indexOf(id))
}
