/**
 * `md.comp.button.*` contracts: the size row and the variant trees' resting, interaction, disabled,
 * toggle-row and focus-indicator shapes.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/BaselineButtonTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/ToggleButton.kt
 */

import type { TextStyle } from 'nsh'
import type { AnimatedColor, StaticColor } from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'

export interface ButtonSizeTokenContract {
  readonly container: {
    readonly height: number
    readonly shape: { readonly round: number, readonly square: number }
  }
  readonly selected: {
    readonly container: {
      readonly shape: { readonly round: number, readonly square: number }
    }
  }
  readonly pressed: {
    readonly container: {
      readonly shape: number
      readonly cornerSize: {
        readonly motion: {
          readonly spring: {
            readonly stiffness: number
            /** The spec's damping fraction; `springTransition` reads it as ζ. */
            readonly damping: number
          }
        }
      }
    }
  }
  readonly outlined: { readonly outline: { readonly width: number } }
  readonly icon: { readonly size: number }
  readonly iconLabelSpace: number
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly labelText: TextStyle
}

export interface ButtonRowContract {
  readonly container: {
    /** `null` = transparent container (outlined/text). */
    readonly color: StaticColor | null
    readonly elevation: ElevationRow
  }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
  /** `color: null` = the variant has no border in this row. */
  readonly outline: { readonly color: AnimatedColor | null }
}

export interface ButtonDisabledContract extends ButtonRowContract {
  readonly container: {
    readonly color: StaticColor | null
    readonly elevation: ElevationRow
    readonly opacity: number
  }
  readonly labelText: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor, readonly opacity: number }
}

export interface ButtonInteractionContract {
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly container: { readonly elevation: ElevationRow }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
}

export interface ButtonStateSetContract extends ButtonRowContract {
  readonly hovered: ButtonInteractionContract
  readonly focused: ButtonInteractionContract
  readonly pressed: ButtonInteractionContract
}

export interface ButtonToggleStateContract extends ButtonStateSetContract {
  readonly disabled: ButtonDisabledContract
}

/**
 * The hub's `focus.indicator.*` rows: the keyboard focus ring, outside the bounds.
 * A `null` length draws no ring.
 */
export interface ButtonFocusIndicatorContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

export interface ButtonVariantContract extends ButtonStateSetContract {
  readonly disabled: ButtonDisabledContract
  readonly selected: ButtonToggleStateContract
  readonly unselected: ButtonToggleStateContract
  /** Library switch, not a spec token: the hub publishes no toggle text button. */
  readonly toggle: { readonly on: boolean }
  readonly focus: { readonly indicator: ButtonFocusIndicatorContract }
}

export interface ButtonTokenContract {
  filled: ButtonVariantContract
  tonal: ButtonVariantContract
  elevated: ButtonVariantContract
  outlined: ButtonVariantContract
  text: ButtonVariantContract
  xsmall: ButtonSizeTokenContract
  small: ButtonSizeTokenContract
  medium: ButtonSizeTokenContract
  large: ButtonSizeTokenContract
  xlarge: ButtonSizeTokenContract
}
