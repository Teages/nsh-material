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

/** The flexible title stack's box: the 4dp sides and the fit-clamped bottom padding. */
export function flexibleTitlePadding(bottom: number): {
  paddingLeft: number
  paddingRight: number
  paddingBottom: number
} {
  return {
    paddingLeft: TITLE_HORIZONTAL_PADDING,
    paddingRight: TITLE_HORIZONTAL_PADDING,
    paddingBottom: bottom,
  }
}
