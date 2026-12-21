/**
 * The Date Picker family's component-token contracts: the hub's three date sets — `comp.datePicker.{docked,modal}`
 * and `comp.dateInput.modal` (its own namespace, not a picker child).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{DatePickerModal,DateInputModal}Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type { AnimatedColor, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'

/** The calendar picker's registration key / override address: `comp.datePicker.*`. */
export const DATE_PICKER_TOKEN_NAME = 'datePicker'

/** The modal date input's registration key: `comp.dateInput.*` (its own component). */
export const DATE_INPUT_TOKEN_NAME = 'dateInput'

/** One hub TYPOGRAPHY row: the five columns plus the `type` aggregate. */
export interface DatePickerTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One state-layer row (`{hover,focus,pressed}.stateLayer`); `StaticColor` as every consumer composes it. */
export interface DatePickerStateLayerTokenContract {
  readonly color: StaticColor
}

export interface DatePickerStateLayerOpacityTokenContract {
  readonly stateLayer: { readonly opacity: number }
}

export interface DatePickerOutsideMonthTokenContract {
  readonly labelText: { readonly color: AnimatedColor, readonly opacity: number }
}

/** The day grid of one set (`md.comp.date-picker.<docked|modal>.date.*`); the modal set omits `outsideMonth`. */
export interface DatePickerDateTokenContract {
  /** `md.sys.shape.corner.full` — a circle at the cell size. */
  readonly container: {
    readonly shape: CornerToken | 'full'
    readonly width: number
    readonly height: number
  }
  readonly labelText: DatePickerTypeTokenContract
  readonly unselected: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract }
  }
  readonly today: {
    readonly container: {
      readonly outline: { readonly color: AnimatedColor, readonly width: number }
    }
    readonly labelText: { readonly color: AnimatedColor }
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract }
  }
  readonly selected: {
    /** Static: pre-blended into the hover/focus composite. */
    readonly container: { readonly color: StaticColor }
    readonly labelText: { readonly color: AnimatedColor }
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract }
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract }
  }
  readonly hover: DatePickerStateLayerOpacityTokenContract
  readonly focus: DatePickerStateLayerOpacityTokenContract
  readonly pressed: DatePickerStateLayerOpacityTokenContract
  /** NOTE: no hub disabled day row; androidx `DisabledAlpha` 0.38 supplies it. */
  readonly disabled: { readonly labelText: { readonly color: AnimatedColor } }
}

/** The docked grid: the base rows plus the docked-only `unselected.outsideMonth` group. */
export interface DatePickerDockedDateTokenContract extends DatePickerDateTokenContract {
  readonly unselected: DatePickerDateTokenContract['unselected'] & {
    readonly outsideMonth: DatePickerOutsideMonthTokenContract
  }
}

export interface DatePickerWeekdaysTokenContract {
  readonly labelText: DatePickerTypeTokenContract & { readonly color: AnimatedColor }
}

export interface DatePickerContainerTokenContract {
  readonly color: AnimatedColor
  /** The whole `md.sys.elevation.level3` node (dp + boxShadow). */
  readonly elevation: ElevationRow
  readonly shape: CornerToken | 'full'
  readonly width: number
  readonly height: number
}

export interface DatePickerHeaderTextTokenContract {
  readonly headline: DatePickerTypeTokenContract & { readonly color: AnimatedColor }
  readonly supportingText: DatePickerTypeTokenContract & { readonly color: AnimatedColor }
}

export interface DatePickerDockedTokenContract {
  readonly container: DatePickerContainerTokenContract
  readonly header: { readonly height: number }
  readonly menuButton: {
    /** NOTE: the month label is the hub's menu-button label — there is no dropdown API. */
    readonly labelText: DatePickerTypeTokenContract & { readonly color: AnimatedColor }
    /** `md.comp.date-picker.docked.menu-button.icon.{color,size}`. */
    readonly icon: { readonly size: number, readonly color: AnimatedColor }
  }
  readonly date: DatePickerDockedDateTokenContract
  readonly weekdays: DatePickerWeekdaysTokenContract
}

export interface DatePickerModalTokenContract {
  readonly container: DatePickerContainerTokenContract
  readonly header: DatePickerHeaderTextTokenContract & {
    readonly container: { readonly width: number, readonly height: number }
  }
  readonly date: DatePickerDateTokenContract
  readonly weekdays: DatePickerWeekdaysTokenContract
}

export interface DatePickerTokenContract {
  readonly docked: DatePickerDockedTokenContract
  readonly modal: DatePickerModalTokenContract
  /** NOTE: no hub scrim row; androidx `ScrimDefaults` (scrim @0.32) supplies it. */
  readonly scrim: AnimatedColor
}

export interface DateInputTokenContract {
  readonly modal: {
    readonly container: DatePickerContainerTokenContract
    readonly header: DatePickerHeaderTextTokenContract & {
      readonly container: { readonly width: number, readonly height: number }
    }
  }
}
