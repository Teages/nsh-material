/**
 * The top app bar family's placement constants and its title-cell paddings: the androidx
 * TopAppBarLayout measurements that are not token rows. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

/** androidx TopAppBarLayout measurements that are not token rows. */
export const TITLE_HORIZONTAL_PADDING = 4
export const TITLE_INSET = 12
export const FLEXIBLE_TITLE_LINES = 2
/** The hub's 48dp interactive target: every icon button, and the width bases below. */
export const TOUCH_TARGET = 48
/** The overflow indicator's width and an unmeasured action's estimate. */
export const OVERFLOW_INDICATOR_WIDTH = TOUCH_TARGET
export const ACTION_WIDTH_ESTIMATE = TOUCH_TARGET
/** The expanded flexible sets' bottom padding, per size (androidx TopAppBarLayout). */
export const TITLE_BOTTOM_PADDING: Readonly<Record<'medium' | 'large', number>> = {
  medium: 24,
  large: 28,
}

/** The single row's title cell: 4dp, plus the 12dp inset when no leading icon fills it (TopAppBarTitleInset). */
export function singleRowTitlePadding(hasLeading: boolean): {
  paddingLeft: number
  paddingRight: number
} {
  return {
    paddingLeft: hasLeading
      ? TITLE_HORIZONTAL_PADDING
      : TITLE_INSET + TITLE_HORIZONTAL_PADDING,
    paddingRight: TITLE_HORIZONTAL_PADDING,
  }
}

/** The extra start inset a narrow or absent leading slot leaves before the title cell. */
export function singleRowTitleStartInset(leadingWidth: number): number {
  return Math.max(0, TITLE_INSET - leadingWidth)
}

/**
 * A center-aligned single-row title's box: shrink-wrapped to its content and capped to the
 * leading↔actions span, with `offset` measured from that span's start boundary. The cell keeps
 * its own 4dp horizontal padding; the 12dp start inset rides the row's leading spacer so it
 * follows the leading slot's measured width.
 */
export function centerAlignedTitleBox(input: {
  /** The free span width; undefined until the bar has measured. */
  available: number | undefined
  /** The left offset from the start boundary; 0 until the title has measured. */
  offset: number
}): {
  flexGrow: number
  flexShrink: number
  maxWidth: number | undefined
  marginLeft: number
  flexDirection: 'column'
  justifyContent: 'center'
  alignItems: 'center'
  paddingLeft: number
  paddingRight: number
} {
  return {
    flexGrow: 0,
    flexShrink: 0,
    maxWidth: input.available,
    marginLeft: input.offset,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: TITLE_HORIZONTAL_PADDING,
    paddingRight: TITLE_HORIZONTAL_PADDING,
  }
}

/**
 * The flexible title stack's box: the androidx title box. The expanded row carries no navigation
 * icon, so the title starts at `TopAppBarTitleInset` (12dp) plus the title's own 4dp padding — 16dp
 * from the bar's edge (AppBar.kt TopAppBarLayout: `start = max(TopAppBarTitleInset, navWidth)`
 * and `.padding(horizontal = TopAppBarHorizontalPadding)`); a 4dp end. A center-aligned title
 * keeps the inset on BOTH sides, so the stack stays centered on the bar while never coming
 * closer than 16dp to either edge (androidx centers on the full width, then clamps to `start`).
 */
export function flexibleTitlePadding(
  bottom: number,
  centerAligned = false,
): {
  paddingLeft: number
  paddingRight: number
  paddingBottom: number
} {
  return {
    paddingLeft: TITLE_INSET + TITLE_HORIZONTAL_PADDING,
    paddingRight: centerAligned
      ? TITLE_INSET + TITLE_HORIZONTAL_PADDING
      : TITLE_HORIZONTAL_PADDING,
    paddingBottom: bottom,
  }
}
