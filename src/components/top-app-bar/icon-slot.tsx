/**
 * The icon slot renderer the leading and action slots share: a name becomes a sized, coloured Icon;
 * a caller element renders as it is.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { TopAppBarIcon } from './types'

import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'

export function renderAppBarIcon(
  spec: TopAppBarIcon | undefined,
  color: string,
  iconSize: number,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={iconSize} color={color} />
      )
    : (
        spec
      )
}
