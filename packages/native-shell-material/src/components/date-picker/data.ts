/**
 * DatePicker's pure day-color resolver plus the engineering layout constants the hub publishes no rows
 * for (the grid inset, the docked menu-button pill, the modal header paddings and navigation row).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-3/references/androidx-material3/{DatePicker,DatePickerDialog}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/{DatePickerModal,DateInputModal}Tokens.kt
 */

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

import type { DatePickerDateTokenContract } from './tokens'
import { platform } from 'nsh'

/** DatePickerHorizontalPadding: the grid's side inset inside both containers. */
export const GRID_HORIZONTAL_PADDING = 12
/** md.comp.date-picker.docked.menu-button.container.{height,shape}. */
export const MENU_BUTTON_HEIGHT = 40
export const MENU_BUTTON_SHAPE: CornerToken | 'full' = 'full'
/** `md.comp.date-picker.docked.menu.list-item.container.height`: the month/year rows. */
export const MENU_LIST_ITEM_HEIGHT = 48
/**
 * NOTE: prev/next and the modal mode switch: androidx's icon button is 48dp while the expressive
 * icon-button `sm` row is 40, under the 48dp target.
 */
export const NAV_TARGET = 48
/** MonthYearHeight: the modal month/year navigation row above the grid. */
export const MODAL_NAV_ROW_HEIGHT = 56
export const MODAL_TITLE_PADDING = { start: 24, end: 12, top: 16 } as const
export const MODAL_HEADLINE_PADDING = { start: 24, end: 12, bottom: 12 } as const

export const IS_ANDROID = platform.os === 'android'

/**
 * The colors of a day cell for one selection/today/disabled state, resolved through the surface's own
 * date group (`comp.datePicker.<docked|modal>.date.*`); selected wins over today and over disabled.
 */
export function datePickerDayColors(
  state: {
    selected?: boolean
    today?: boolean
    disabled?: boolean
  },
  date: ComponentTokenTree<DatePickerDateTokenContract>,
): {
  /** The cell fill; only the selected circle fills (`null` = transparent). */
  container: StaticColor | null
  /** The day label's Text color (animatable). */
  content: AnimatedColor
  /** Per-state layer/ink colors (static; fed to `withAlpha`, `ripple.ink` and `blend`). */
  stateLayer: { hover: StaticColor, focus: StaticColor, pressed: StaticColor }
  /** The today ring's `borderColor` (animatable), or `null` when no ring draws. */
  outline: AnimatedColor | null
} {
  if (state.selected) {
    return {
      container: date.selected.container.color(),
      content: date.selected.labelText.color(),
      stateLayer: {
        hover: date.selected.hover.stateLayer.color(),
        focus: date.selected.focus.stateLayer.color(),
        pressed: date.selected.pressed.stateLayer.color(),
      },
      outline: null,
    }
  }
  if (state.disabled) {
    return {
      container: null,
      content: date.disabled.labelText.color(),
      stateLayer: {
        hover: date.unselected.hover.stateLayer.color(),
        focus: date.unselected.focus.stateLayer.color(),
        pressed: date.unselected.pressed.stateLayer.color(),
      },
      outline: null,
    }
  }
  if (state.today) {
    return {
      container: null,
      content: date.today.labelText.color(),
      stateLayer: {
        hover: date.today.hover.stateLayer.color(),
        focus: date.today.focus.stateLayer.color(),
        pressed: date.today.pressed.stateLayer.color(),
      },
      outline: date.today.container.outline.color(),
    }
  }
  return {
    container: null,
    content: date.unselected.labelText.color(),
    stateLayer: {
      hover: date.unselected.hover.stateLayer.color(),
      focus: date.unselected.focus.stateLayer.color(),
      pressed: date.unselected.pressed.stateLayer.color(),
    },
    outline: null,
  }
}
