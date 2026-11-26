/**
 * The dialog's icon slot: a name becomes a sized, coloured Icon; a caller element renders as it is.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DialogTokens.kt
 */

import type { JSX } from 'nsh'
import type { DialogIcon } from './types'

import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'

export function renderIconSlot(spec: DialogIcon, color: string, size: number): JSX.Element {
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      )
    : (
        spec
      )
}
