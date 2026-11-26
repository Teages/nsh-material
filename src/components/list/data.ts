/**
 * The list family's derivations: a row's line count and min height, and the row's colour/shape
 * transition projected from the reading scope's motion rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SpringToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ListTokenContract } from './tokens'

import { reduceMotion } from 'nsh'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { springTransition } from '../../foundation/style'
import { bezierFrom, springFrom } from '../../foundation/token/read'

/** androidx ListItem.kt:1504 — the shape/color morph spring (no hub motion row). */
const PRESS_SPRING: SpringToken = 'fastSpatial'

/** The row's color/shape transition, projected from the reading scope's spring row. */
export function shapeTransition(md: BaseTheme, reduced: boolean = reduceMotion()): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
> {
  return {
    transitionProperty: 'backgroundColor, borderRadius',
    ...springTransition(springFrom(md, PRESS_SPRING), bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(reduced),
  }
}

/** The line count of a row configuration (androidx's ListItemType derivation). */
export function listItemLines(props: { supporting?: string, overline?: string }): 1 | 2 | 3 {
  if (props.overline != null && props.supporting != null)
    return 3
  if (props.overline != null || props.supporting != null)
    return 2
  return 1
}

/** The min container height for a line count (56/72/88), from the caller's tree. */
export function listItemHeight(
  lines: 1 | 2 | 3,
  tokens: ComponentTokenTree<ListTokenContract>,
): number {
  return lines === 3
    ? tokens.listItem.threeLine.container.height()
    : lines === 2
      ? tokens.listItem.twoLine.container.height()
      : tokens.listItem.oneLine.container.height()
}
