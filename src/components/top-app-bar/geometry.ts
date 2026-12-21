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
