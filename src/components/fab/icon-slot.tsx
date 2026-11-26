/**
 * The FAB's icon slot: a name becomes a sized, colored Icon, a caller element passes through.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/guidelines.md
 * - .agents/skills/material-design/references/components/extended-fab/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 */

import type { JSX } from 'nsh'
import type { FabIcon } from './types'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'

/** A name becomes a sized, colored Icon; an element passes through; absent renders nothing. */
export function renderIconSlot(spec: FabIcon | undefined, size: number, color: string): JSX.Element | null {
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
