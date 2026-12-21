/**
 * The DIAL set's contract: the shared hub row shapes plus `md.comp.time-picker.*`'s public value
 * contract (the dial, its display row, the period column and the Expressive extensions).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type {
  ElevationRow,
} from '../../foundation/token/material-theme'

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate. */
export interface TimeTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** One side (selected / unselected) in one interaction state; the STATE sits under the SIDE. */
export interface TimeInteractionStateTokenContract {
  readonly labelText: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor }
}

/** One side's three interaction states (`selected.{hover,focus,pressed}`). */
export interface TimeSelectionStateContract {
  readonly hover: TimeInteractionStateTokenContract
  readonly focus: TimeInteractionStateTokenContract
  readonly pressed: TimeInteractionStateTokenContract
}

/** The state-layer OPACITY rows (`<row>.hover.stateLayer.opacity`). */
export interface TimeStateOpacityContract {
  readonly hover: { readonly stateLayer: { readonly opacity: number } }
  readonly focus: { readonly stateLayer: { readonly opacity: number } }
  readonly pressed: { readonly stateLayer: { readonly opacity: number } }
}

/** One interaction row: both sides' states plus the three opacity rows. */
export interface TimeInteractionTokenContract extends TimeStateOpacityContract {
  readonly selected: TimeSelectionStateContract
  readonly unselected: TimeSelectionStateContract
}

/**
 * The dial's period selector (no unselected container row — transparent). Its `outline` rows are
 * androidx's unused `PeriodSelectorOutline*`: the dial and the scroll field draw no border.
 */
export interface TimePickerPeriodSelectorTokenContract {
  readonly container: { readonly shape: CornerToken | 'full' }
  readonly vertical: { readonly container: { readonly width: number, readonly height: number } }
  readonly horizontal: { readonly container: { readonly width: number, readonly height: number } }
  readonly outline: { readonly color: StaticColor, readonly width: number }
  readonly labelText: TimeTypeTokenContract
  readonly selected: {
    readonly container: { readonly color: StaticColor }
    readonly labelText: { readonly color: StaticColor }
  }
  readonly unselected: { readonly labelText: { readonly color: StaticColor } }
  readonly hover: TimeInteractionTokenContract
  readonly focus: TimeInteractionTokenContract
  readonly pressed: TimeInteractionTokenContract
}

/** The androidx Expressive dial/scroll style (hub-silent). */
export interface TimePickerVibrantTokenContract {
  readonly container: AnimatedColor
  readonly clockDial: {
    readonly container: StaticColor
    readonly selected: StaticColor
    readonly unselected: StaticColor
  }
  readonly selector: StaticColor
  readonly timeSelector: {
    readonly selectedContainer: AnimatedColor
    readonly unselectedContainer: AnimatedColor
    readonly selectedLabel: StaticColor
    readonly unselectedLabel: StaticColor
  }
  readonly periodSelector: {
    readonly selectedContainer: StaticColor
    readonly unselectedContainer: StaticColor
    readonly selectedLabel: StaticColor
    readonly unselectedLabel: StaticColor
    readonly outline: StaticColor
  }
  readonly scroll: {
    readonly container: { readonly color: AnimatedColor }
    readonly content: { readonly color: StaticColor }
    readonly selectedContent: { readonly color: StaticColor }
  }
  readonly fieldWidth: number
  readonly fieldWidthPortrait24h: number
  readonly fieldHeight: number
  readonly separatorWidth: number
  readonly periodSelectorWidth: number
  readonly periodSelectorHeight: number
  /** The uncontained toggle's 140dp form (androidx UncontainedToggleHeight). */
  readonly uncontainedToggleHeight: number
  readonly fieldShape: CornerToken | 'full'
  readonly periodSelectorShape: CornerToken | 'full'
  readonly verticalGap: number
  readonly bottomMargin: number
  readonly periodTogglePadding: number
  readonly periodToggleLargePadding: number
}

/** The androidx TimeScroll geometry/colors (hub-silent). */
export interface TimeScrollTokenContract {
  readonly container: { readonly color: AnimatedColor }
  readonly content: { readonly color: StaticColor }
  readonly selectedContent: { readonly color: StaticColor }
  readonly fieldWidth: number
  readonly fieldHeight: number
  readonly fieldHeightUncontained: number
  readonly itemHeight: number
  readonly itemHeightUncontained: number
  readonly separatorWidth: number
}

/** `md.comp.time-picker.*` — the DIAL set's PUBLIC value contract. */
export interface TimePickerTokenContract {
  readonly container: {
    readonly color: AnimatedColor
    readonly elevation: ElevationRow
    readonly shape: CornerToken | 'full'
  }
  readonly clockDial: {
    readonly color: StaticColor
    readonly shape: CornerToken | 'full'
    readonly container: { readonly size: number }
    readonly labelText: TimeTypeTokenContract
    readonly selected: { readonly labelText: { readonly color: StaticColor } }
    readonly unselected: { readonly labelText: { readonly color: StaticColor } }
    readonly selector: {
      readonly handle: {
        readonly container: {
          readonly color: StaticColor
          readonly shape: CornerToken | 'full'
          readonly size: number
        }
      }
      readonly center: {
        readonly container: {
          readonly color: StaticColor
          readonly shape: CornerToken | 'full'
          readonly size: number
        }
      }
      readonly track: {
        readonly container: { readonly color: StaticColor, readonly width: number }
      }
    }
  }
  readonly timeSelector: {
    readonly 'container': {
      readonly shape: CornerToken | 'full'
      readonly width: number
      readonly height: number
    }
    readonly '24hVertical': { readonly container: { readonly width: number } }
    readonly 'labelText': TimeTypeTokenContract
    readonly 'selected': {
      readonly container: { readonly color: AnimatedColor }
      readonly labelText: { readonly color: StaticColor }
    }
    readonly 'unselected': {
      readonly container: { readonly color: AnimatedColor }
      readonly labelText: { readonly color: StaticColor }
    }
    readonly 'separator': TimeTypeTokenContract & {
      readonly color: StaticColor
      /** androidx DisplaySeparatorWidth (the hub publishes no width row). */
      readonly width: number
    }
    readonly 'hover': TimeInteractionTokenContract
    readonly 'focus': TimeInteractionTokenContract
    readonly 'pressed': TimeInteractionTokenContract
  }
  readonly periodSelector: TimePickerPeriodSelectorTokenContract
  readonly headline: TimeTypeTokenContract & { readonly color: StaticColor }
  /** Extension: the dial set publishes no supporting-text rows. */
  readonly supportingText: TimeTypeTokenContract & {
    readonly color: StaticColor
    readonly error: AnimatedColor
  }
  /** Extension: the Expressive scroll wheel (androidx ScrollField). */
  readonly scroll: TimeScrollTokenContract
  /** Extension: the androidx Expressive style (hub-silent). */
  readonly vibrant: TimePickerVibrantTokenContract
}
