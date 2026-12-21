/**
 * DatePicker's pure resolvers (the day colors, the grid's mode-selected token surface) plus the
 * engineering layout constants the hub publishes no rows for (the grid inset, the docked menu-button
 * pill, the modal header paddings and navigation row).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{DatePickerModal,DateInputModal}Tokens.kt
 */

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

import type { DatePickerDateTokenContract, DatePickerTokenContract } from './tokens'
import { platform } from 'nsh'

/** DatePickerHorizontalPadding: the grid's side inset inside both containers. */
export const GRID_HORIZONTAL_PADDING = 12
/** md.comp.date-picker.docked.menu-button.container.{height,shape}. */
export const MENU_BUTTON_HEIGHT = 40
export const MENU_BUTTON_SHAPE: CornerToken | 'full' = 'full'
/** androidx `ButtonDefaults.IconSpacing`: gap between the menu button label and its dropdown icon. */
export const MENU_ICON_SPACING = 8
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
/**
 * 48dp circle for the nav arrows and the modal mode switch, overriding the expressive icon-button
 * `sm` frame; `box-only` keeps the glyph from taking the press on web.
 */
export const NAV_TARGET_STYLE = {
  width: NAV_TARGET,
  height: NAV_TARGET,
  borderRadius: NAV_TARGET / 2,
  pointerEvents: 'box-only' as const,
}

export const IS_ANDROID = platform.os === 'android'

/**
 * The grid's mode-selected token surface: the row set every grid layer reads plus the measure and
 * menu reads behind the mode — one resolver, so the docked/modal choice is made once.
 */
export function datePickerGridTokens(
  mode: 'docked' | 'modal',
  tokens: ComponentTokenTree<DatePickerTokenContract>,
) {
  /** The grid reads only its own hub set's rows, so one surface's overrides never leak into the other. */
  const surface = mode === 'docked'
    ? tokens.docked
    : tokens.modal
  const date = surface.date
  const weekdays = surface.weekdays
  return {
    mode,
    surface,
    date,
    weekdays,
    size: () => date.container.width(),
    navHeight: () =>
      mode === 'docked'
        ? tokens.docked.header.height()
        : MODAL_NAV_ROW_HEIGHT,
    menuSurface: () => mode === 'docked'
      ? tokens.docked.container.color()
      : tokens.modal.container.color(),
    outsideMonthColor: () =>
      tokens.docked.date.unselected.outsideMonth.labelText.color(),
  }
}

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
