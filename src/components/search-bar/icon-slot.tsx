/**
 * The search bar's icon slot: a built-in icon name sized and coloured by the slot, or the caller's
 * own element passed through untouched.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { JSX } from 'nsh'
import type { SearchBarIcon } from './types'

import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'

export function renderIconSlot(
  spec: SearchBarIcon,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === null || spec === undefined)
    return null
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}
