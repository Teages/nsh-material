/**
 * The MD3 window size classes: the widths the five classes change at, the class a width falls
 * in, and the reactive read of the window's own class.
 *
 * References:
 * - .agents/skills/material-design/references/foundations/layout/breakpoints/overview.md
 *   (the table: compact under 600dp, medium 600–839dp, expanded 840–1199dp, large 1200–1599dp,
 *   extra-large 1600dp+)
 *
 * NOT nsh's `horizontalSizeClass` / `verticalSizeClass`: those are UIKit's two classes
 * (compact or regular, by width or by height). These are Material's five, by width alone — the
 * hub publishes no height classes for the web, and the library's adaptive chrome
 * (`NavigationSuite`) follows the width.
 */

import { computed, windowSize } from 'nsh'

/** The width each of the four wider classes starts at, in points (the last is open-ended). */
export const WINDOW_SIZE_BREAKPOINTS = {
  medium: 600,
  expanded: 840,
  large: 1200,
  extraLarge: 1600,
} as const

/** Material's five window size classes, narrowest first. */
export type WindowSizeClass = 'compact' | 'medium' | 'expanded' | 'large' | 'extraLarge'

/**
 * The class `width` falls in: under 600 compact, under 840 medium, under 1200 expanded, under
 * 1600 large, and extra-large from 1600. A width that compares with nothing (`NaN`) has no
 * class of its own and takes the one that fits anywhere, compact.
 */
export function windowSizeClass(width: number): WindowSizeClass {
  if (width >= WINDOW_SIZE_BREAKPOINTS.extraLarge)
    return 'extraLarge'
  if (width >= WINDOW_SIZE_BREAKPOINTS.large)
    return 'large'
  if (width >= WINDOW_SIZE_BREAKPOINTS.expanded)
    return 'expanded'
  if (width >= WINDOW_SIZE_BREAKPOINTS.medium)
    return 'medium'
  return 'compact'
}

/**
 * The window's own class, following its width (a resize, a rotation, a fold). Call it in a
 * component body; the accessor it returns is reactive.
 */
export function useWindowSizeClass(): () => WindowSizeClass {
  return computed(() => windowSizeClass(windowSize().width))
}
