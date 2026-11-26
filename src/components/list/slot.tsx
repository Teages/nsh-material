/**
 * The slot renderer every list layer shares: an icon name draws a sized, colored Icon; a caller
 * element renders untouched.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { JSX } from 'nsh'
import type { ListItemSlot } from './types'

import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'

/** Renders a slot per the icon contract (name → sized + colored Icon; element → untouched). */
export function renderSlot(
  spec: ListItemSlot | undefined,
  color: string,
  size: number,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      )
    : (
        spec
      )
}
