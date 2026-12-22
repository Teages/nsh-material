/**
 * The toggle glyph state: which icon a selected button shows and the weight hint it takes (a
 * selected icon with no `selectedIcon` of its own gains the selected stroke).
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines}.md
 * - .agents/skills/material-design/references/components/icon-buttons/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/{IconButton,ToggleButton}.kt
 */

import type { ButtonIcon } from './types'

/**
 * NOTE: the page says "increase the weight" but publishes no number; 2.5 is one
 * step above the 2-grid build stroke and matches CircularProgress's.
 */
export const TOGGLE_SELECTED_STROKE_WIDTH = 2.5

export interface ToggleIconState {
  readonly icon: ButtonIcon | undefined
  /**
   * The weight hint a stroked icon constructor receives (in 24-grid units);
   * `undefined` leaves the icon unchanged. An element ignores it.
   */
  readonly strokeWidth: number | undefined
}

export function toggleIconState(state: {
  icon?: ButtonIcon
  selectedIcon?: ButtonIcon
  selected?: boolean
}): ToggleIconState {
  const selected = state.selected === true
  const icon = selected
    ? state.selectedIcon ?? state.icon
    : state.icon
  const supplied = selected && state.selectedIcon !== undefined
  const strokeWidth = selected && !supplied && icon !== undefined
    ? TOGGLE_SELECTED_STROKE_WIDTH
    : undefined
  return { icon, strokeWidth }
}

/**
 * The icon button's toggle glyph state: a passed `selected` (true or false)
 * makes it a toggle.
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
  })
}
