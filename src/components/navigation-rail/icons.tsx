/**
 * The navigation rail's icon slot: a name becomes a sized + colored `Icon`, a caller-built element
 * passes through untouched.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import type { JSX } from 'nsh'
import type { NavigationRailIcon } from './types'

import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'

/** An icon slot: a name becomes a sized + colored Icon, an element is left untouched. */
export function navigationRailIconSlot(spec: NavigationRailIcon, size: number, color: string): JSX.Element {
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}
