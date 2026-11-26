/**
 * The INPUT set's contract: `md.comp.time-input.*`'s public value contract (the filled field pair,
 * the period column, the focus indicator and the Expressive extensions).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type {
  AnimatedColor,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type {
  ElevationRow,
} from '../../foundation/token/material-theme'
import type {
  TimeInteractionTokenContract,
  TimeTypeTokenContract,
} from './tokens-contracts'

/** The input's period selector (base 52×72 container + the same halves). */
export interface TimeInputPeriodSelectorTokenContract {
  readonly container: {
    readonly shape: CornerToken | 'full'
    readonly width: number
    readonly height: number
  }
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

/** `md.comp.time-input.*` — the INPUT set's PUBLIC value contract. */
export interface TimeInputTokenContract {
  readonly container: {
    readonly color: AnimatedColor
    readonly elevation: ElevationRow
    readonly shape: CornerToken | 'full'
  }
  readonly timeInputField: {
    readonly container: {
      readonly color: StaticColor
      readonly shape: CornerToken | 'full'
      readonly width: number
      readonly height: number
    }
    readonly labelText: TimeTypeTokenContract & { readonly color: StaticColor }
    readonly supportingText: TimeTypeTokenContract & {
      readonly color: StaticColor
      /** Extension: androidx's invalid range hint (hub publishes no error row). */
      readonly error: AnimatedColor
    }
    readonly separator: TimeTypeTokenContract & {
      readonly color: StaticColor
      /** androidx DisplaySeparatorWidth (the hub publishes no width row). */
      readonly width: number
    }
    readonly hover: {
      readonly labelText: { readonly color: StaticColor }
      readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
    }
    readonly focus: {
      readonly container: { readonly color: AnimatedColor }
      readonly outline: { readonly color: AnimatedColor, readonly width: number }
      readonly labelText: { readonly color: AnimatedColor }
    }
  }
  readonly periodSelector: TimeInputPeriodSelectorTokenContract
  readonly headline: TimeTypeTokenContract & { readonly color: AnimatedColor }
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor
      readonly thickness: number | null
      readonly outline: { readonly offset: number | null }
    }
  }
  /** Extension: the family's own copies of the md.comp.dialog roles. */
  readonly dialog: {
    readonly title: AnimatedColor
    readonly supportingText: AnimatedColor
    readonly scrim: AnimatedColor
  }
  /** Extension: the androidx Expressive text fields (hub-silent). */
  readonly vibrant: {
    readonly fieldContainer: StaticColor
    readonly fieldFocusContainer: AnimatedColor
    readonly fieldFocusOutline: AnimatedColor
    readonly fieldLabel: StaticColor
    readonly fieldFocusLabel: AnimatedColor
    readonly fieldErrorContainer: AnimatedColor
    readonly fieldErrorOutline: AnimatedColor
    readonly separator: StaticColor
    readonly periodSelector: {
      readonly selectedContainer: StaticColor
      readonly unselectedContainer: StaticColor
      readonly selectedLabel: StaticColor
      readonly unselectedLabel: StaticColor
      readonly outline: StaticColor
    }
    readonly fieldWidth: number
    readonly fieldWidthPortrait24h: number
    readonly fieldHeight: number
    readonly separatorWidth: number
    readonly periodSelectorWidth: number
    readonly periodSelectorHeight: number
    readonly fieldShape: CornerToken | 'full'
    readonly periodSelectorShape: CornerToken | 'full'
  }
}
