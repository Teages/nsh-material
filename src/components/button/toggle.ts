/**
 * The toggle glyph state: which icon a selected button shows and how it is weighted (a built-in
 * closed shape fills, any other built-in gains the selected stroke).
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines}.md
 * - .agents/skills/material-design/references/components/icon-buttons/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/{IconButton,ToggleButton}.kt
 */

import type { IconName } from '../../foundation/icon'
import type { ButtonIcon } from './types'
import { iconName } from '../../foundation/icon'

/**
 * NOTE: the page says "increase the weight" but publishes no number; 2.5 is one
 * step above the 2-grid build stroke and matches CircularProgress's.
 */
export const TOGGLE_SELECTED_STROKE_WIDTH = 2.5

/**
 * NOTE: the shared icon set only strokes, and the guidelines want a closed shape
 * filled on a default icon button and on a selected toggle.
 */
const FILLED_BUILTIN_ICONS: ReadonlySet<IconName> = new Set(['favorite', 'star'])

export interface ToggleIconState {
  readonly icon: ButtonIcon | undefined
  /** A Canvas-only weight approximation; undefined leaves the icon unchanged. */
  readonly strokeWidth: number | undefined
  readonly filled: boolean
}

export function toggleIconState(state: {
  icon?: ButtonIcon
  selectedIcon?: ButtonIcon
  selected?: boolean
  /** Default (non-toggle) icon buttons paint a filled glyph. */
  preferFilled?: boolean
}): ToggleIconState {
  const selected = state.selected === true
  const icon = selected
    ? state.selectedIcon ?? state.icon
    : state.icon
  const name = iconName(icon)
  const supplied = selected && state.selectedIcon !== undefined
  const filled = !supplied
    && name !== undefined
    && FILLED_BUILTIN_ICONS.has(name)
    && (selected || state.preferFilled === true)
  const strokeWidth = selected
    && !supplied
    && name !== undefined
    && !filled
    ? TOGGLE_SELECTED_STROKE_WIDTH
    : undefined
  return { icon, strokeWidth, filled }
}

/**
 * The icon button's toggle glyph state: a default button fills its built-in shape, a passed
 * `selected` (true or false) makes it a toggle.
 */
export function iconButtonToggleIcon(input: {
  icon?: ButtonIcon
  selectedIcon?: ButtonIcon
  selected?: boolean
}): ToggleIconState {
  return toggleIconState({
    icon: input.icon,
    selectedIcon: input.selectedIcon,
    selected: input.selected === true,
    preferFilled: input.selected === undefined,
  })
}
