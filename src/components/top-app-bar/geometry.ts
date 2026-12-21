/**
 * The top app bar's pure value math: the collapse trigger, the enterAlways offset floor and bar
 * height, the title's fit-clamped bottom padding, the title reserve and the adaptive-actions count.
 * Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import { TITLE_HORIZONTAL_PADDING, TITLE_INSET } from './layout'

/** The collapse trigger: past `expandedHeight − chromeHeight` the flexible set drops to the small one. */
export function appBarCollapsed(
  scrollY: number,
  expandedHeight: number,
  chromeHeight: number,
): boolean {
  return scrollY >= expandedHeight - chromeHeight
}

/** The collapse travel: the expanded flexible row above the pinned chrome row. */
export function appBarCollapseRange(
  expandedHeight: number,
  chromeHeight: number,
): number {
  return Math.max(0, expandedHeight - chromeHeight)
}

/**
 * The continuous collapse fraction for `exitUntilCollapsed` (AppBar.kt ~1970-1978,
 * ~2787-2930): 0 at rest, 1 once the scroll has covered the expanded row, clamped
 * at both ends so extra scrolling stays pinned at the chrome height.
 */
export function appBarCollapsedFraction(
  scrollY: number,
  expandedHeight: number,
  chromeHeight: number,
): number {
  const range = appBarCollapseRange(expandedHeight, chromeHeight)
  if (range <= 0 || !(scrollY > 0))
    return 0
  return Math.min(1, scrollY / range)
}

/** The flexible bar height at a collapse fraction, clamped between chrome and expanded. */
export function appBarCollapsedHeight(
  expandedHeight: number,
  chromeHeight: number,
  fraction: number,
): number {
  const clamped = Math.min(1, Math.max(0, fraction))
  return Math.max(
    chromeHeight,
    expandedHeight - appBarCollapseRange(expandedHeight, chromeHeight) * clamped,
  )
}

function cubicBezierCoordinate(t: number, p1: number, p2: number): number {
  const inv = 1 - t
  return 3 * inv * inv * t * p1 + 3 * inv * t * t * p2 + t * t * t
}

/** Evaluate a CSS cubic-bezier at x (the y output) by bisecting its x parameter. */
function cubicBezierAt(x: number, x1: number, y1: number, x2: number, y2: number): number {
  if (x <= 0)
    return 0
  if (x >= 1)
    return 1
  let low = 0
  let high = 1
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2
    if (cubicBezierCoordinate(mid, x1, x2) < x)
      low = mid
    else
      high = mid
  }
  return cubicBezierCoordinate((low + high) / 2, y1, y2)
}

/**
 * The expanded-row title/subtitle alpha easing (androidx TopTitleAlphaEasing:
 * cubic-bezier(.8, 0, .8, .15)). The chrome row's small title/subtitle fade IN with it.
 */
export function appBarTopTitleAlpha(collapsedFraction: number): number {
  return cubicBezierAt(Math.min(1, Math.max(0, collapsedFraction)), 0.8, 0, 0.8, 0.15)
}

/** The expanded row's title/subtitle alpha: `1 − collapsedFraction`. */
export function appBarBottomTitleAlpha(collapsedFraction: number): number {
  return 1 - Math.min(1, Math.max(0, collapsedFraction))
}

/**
 * The enterAlways offset's negative floor: the 64dp chrome row never leaves a single-row
 * medium/large bar; a two-row bar and the small bar collapse the whole way (AppBar.kt ~2915).
 */
export function appBarOffsetFloor(input: {
  /** The expanded height plus the second row. */
  expanded: number
  chrome: number
  keepsChromeRow: boolean
}): number {
  return input.keepsChromeRow
    ? -(input.expanded - input.chrome)
    : -input.expanded
}

/** androidx lays out `placeable.height + heightOffset` with a floor (AppBar.kt ~3417-3431). */
export function appBarBarHeight(input: {
  base: number
  secondRow: number
  chrome: number
  heightOffset: number
  /** `scrollBehavior: 'enterAlways'` with a `scrollOffset` supplying the height. */
  enterAlways: boolean
  keepsChromeRow: boolean
}): number {
  const total = input.base + input.secondRow
  if (!input.enterAlways)
    return total
  return Math.max(input.keepsChromeRow
    ? input.chrome
    : 0, total + input.heightOffset)
}

/** androidx measures from the baseline; nsh projects onto the line boxes, so clamp. */
export function appBarTitleBottomPadding(input: {
  /** `TITLE_BOTTOM_PADDING[size]`, or 0 for the small set. */
  token: number
  /** `expandedHeight − chromeHeight`: the flexible row's own height. */
  row: number
  titleLineHeight: number
  /** 0 without a subtitle. */
  subtitleLineHeight: number
}): number {
  return Math.max(0, Math.min(
    input.token,
    input.row - input.titleLineHeight - input.subtitleLineHeight,
  ))
}

/**
 * Where a center-aligned single-row title sits inside the leading↔actions span, as an offset from
 * that span's start boundary. androidx placeTopAppBar centers the title on the ENTIRE bar width and
 * only then clamps it against the navigation icon and the actions; the title is capped to the span.
 */
export function appBarCenterTitleOffset(input: {
  barWidth: number
  titleWidth: number
  leadingWidth: number
  actionWidth: number
  leadingSpace: number
  trailingSpace: number
}): number {
  if (input.barWidth <= 0 || input.titleWidth <= 0)
    return 0
  const start = input.leadingSpace + Math.max(TITLE_INSET, input.leadingWidth)
  const end = input.barWidth - input.trailingSpace - input.actionWidth
  const available = Math.max(0, end - start)
  const width = Math.min(input.titleWidth, available)
  const centeredLeft = (input.barWidth - width) / 2
  return Math.max(0, Math.min(centeredLeft - start, available - width))
}

/**
 * The width the adaptive actions must leave the title: its measured width plus its paddings.
 * Capped so the overflow indicator can still show when the title is wider than the bar.
 */
export function appBarTitleReserve(input: {
  /** The probe's measured title width; 0 until it has laid out. */
  measured: number
  hasLeading: boolean
  barWidth: number
  leadingWidth: number
  leadingSpace: number
  trailingSpace: number
  /** The overflow indicator's width. */
  reserved: number
}): number {
  const { measured, hasLeading, barWidth, leadingWidth, leadingSpace, trailingSpace, reserved } = input
  if (measured <= 0)
    return 0
  const pads = (hasLeading
    ? TITLE_HORIZONTAL_PADDING
    : TITLE_INSET + TITLE_HORIZONTAL_PADDING) + TITLE_HORIZONTAL_PADDING
  const wanted = measured + pads
  const ceiling = barWidth
    - leadingWidth
    - leadingSpace
    - trailingSpace
    - reserved
  return Math.max(0, Math.min(wanted, ceiling))
}

/**
 * androidx AppBarRow's measure loop: how many actions stay in the row before the overflow. The last
 * action also counts while it still fits next to the overflow's own space.
 */
export function appBarVisibleActionCount(input: {
  /** The action count (`actions` length). */
  count: number
  /** Each action's measured width; an unmeasured slot falls back to `estimate`. */
  widths: number[]
  /** `barWidth − leadingWidth − leadingSpace − trailingSpace − titleReserve()`. */
  available: number
  /** `maxVisibleActions`, `Infinity` when unset. */
  maxVisible: number
  /** The overflow indicator's width, kept out of the loop's budget. */
  reserved: number
  /** An unmeasured action's width estimate. */
  estimate: number
}): number {
  const { count, widths, available, maxVisible, reserved, estimate } = input
  let remaining = available - reserved
  let visible = 0
  for (let i = 0; i < count; i++) {
    const isLast = i === count - 1
    if (!isLast && i === maxVisible - 1)
      break
    const width = widths[i] ?? estimate
    const fits = width <= remaining || (isLast && width <= remaining + reserved)
    if (!fits)
      break
    visible += 1
    remaining -= width
  }
  return visible
}
