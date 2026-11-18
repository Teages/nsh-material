/**
 * DatePicker's pure day-color resolver plus the ENGINEERING layout constants the
 * hub publishes no rows for (the grid inset, the docked menu-button pill, the
 * modal header paddings and its month/year navigation row).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DatePicker,DatePickerDialog}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {DatePickerModal,DateInputModal}Tokens.kt
 */

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

import type { DatePickerDateTokenContract } from './tokens'
import { platform } from 'nsh'

// ---------------------------------------------------------------------------
// ENGINEERING layout constants (no hub rows; grounded in androidx DatePicker.kt)
// ---------------------------------------------------------------------------

/** DatePickerHorizontalPadding: the grid's side inset inside both containers. */
export const GRID_HORIZONTAL_PADDING = 12
/** md.comp.date-picker.docked.menu-button.container.{height,shape}. */
export const MENU_BUTTON_HEIGHT = 40
export const MENU_BUTTON_SHAPE: CornerToken | 'full' = 'full'
/**
 * md.comp.date-picker.docked.menu.list-item.container.height — the month and
 * year rows that replace the day grid.
 */
export const MENU_LIST_ITEM_HEIGHT = 48
/**
 * Prev/next and the modal mode switch. androidx's icon button is 48dp;
 * the expressive icon-button `sm` row is 40, under the 48dp target.
 */
export const NAV_TARGET = 48
/** MonthYearHeight: the modal month/year navigation row above the grid. */
export const MODAL_NAV_ROW_HEIGHT = 56
/** DatePickerTitlePadding. */
export const MODAL_TITLE_PADDING = { start: 24, end: 12, top: 16 } as const
/** DatePickerHeadlinePadding. */
export const MODAL_HEADLINE_PADDING = { start: 24, end: 12, bottom: 12 } as const

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
export const IS_ANDROID = platform.os === 'android'

/**
 * The colors of a day cell for a selection/today/disabled state, resolved
 * through the date token group of the surface's OWN hub set
 * (`comp.datePicker.<docked|modal>.date.*`; `container`/`outline` null =
 * transparent/none). Exported because the headless tests can only read TEXT
 * spans (spanStyle) — the cell's fill, outline and state layers draw on Views
 * — so color assertions run on the real label spans plus these resolver
 * values; the CDP probe is the visual cross-check.
 *
 * Selected wins over today and over disabled.
 * `date` is the DATE TOKEN GROUP (not the whole family tree): the component
 * passes the group it bound in its body, so the docked grid resolves
 * `docked.date.*` and the modal grid `modal.date.*` — the paths a theme's
 * `useTheme().comp.datePicker.<set>.date.*` override reads. Pure data
 * resolution: call it inside JSX/computed when it must be reactive.
 */
export function datePickerDayColors(
  state: {
    selected?: boolean
    today?: boolean
    disabled?: boolean
  },
  date: ComponentTokenTree<DatePickerDateTokenContract>,
): {
  /**
   * The cell fill (only the selected circle fills; null = transparent).
   * STATIC: it is also pre-blended into the hover/focus composite.
   */
  container: StaticColor | null
  /** The day label's Text color (animatable). */
  content: AnimatedColor
  /**
   * The per-state state-layer/ink colors — consumed through `withAlpha`,
   * `ripple.ink` and the `blend` composite (static).
   */
  stateLayer: { hover: StaticColor, focus: StaticColor, pressed: StaticColor }
  /**
   * The today ring's `borderColor` (animatable), or null when no ring
   * draws.
   */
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
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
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
