/**
 * The navigation drawer's icon slot: a name becomes a sized + colored `Icon`, a caller-built element
 * passes through untouched, and a row without an icon renders nothing.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { JSX } from 'nsh'
import type { NavigationDrawerIcon } from './types'

import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'

/** An icon slot: a name becomes a sized + colored Icon, an element is left untouched. */
export function navigationDrawerIconSlot(
  spec: NavigationDrawerIcon | undefined,
  size: number,
  color: string,
  strokeWidth?: number,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? (
        <Icon
          name={iconName(spec)}
          icon={iconData(spec)}
          size={size}
          color={color}
          {...(strokeWidth === undefined
            ? {}
            : { strokeWidth })}
        />
      )
    : spec
}
