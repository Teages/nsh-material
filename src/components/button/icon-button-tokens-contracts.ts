/**
 * `md.comp.icon-button.*` contracts: the variant trees' resting, interaction, disabled,
 * toggle-row and focus-indicator shapes, plus the size set the container grows around the icon.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 */

import type { AnimatedColor, StaticColor } from '../../foundation/token/component-tokens'

export interface IconButtonColorRowContract {
  container: { color: StaticColor | null }
  icon: { color: StaticColor }
  outline: { color: AnimatedColor | null }
}

export interface IconButtonInteractionContract {
  stateLayer: { color: StaticColor, opacity: number }
  icon: { color: StaticColor }
}

export interface IconButtonDisabledContract {
  container: { color: StaticColor | null, opacity: number }
  icon: { color: StaticColor, opacity: number }
  outline: { color: AnimatedColor | null }
}

export interface IconButtonToggleContract extends IconButtonColorRowContract {
  hovered: IconButtonInteractionContract
  focused: IconButtonInteractionContract
  pressed: IconButtonInteractionContract
  disabled: IconButtonDisabledContract
}

/**
 * The hub's `focus.indicator.*` rows: the keyboard focus ring, outside the bounds.
 * A `null` length draws no ring.
 */
export interface IconButtonFocusIndicatorContract {
  color: StaticColor
  thickness: number | null
  outline: { offset: number | null }
}

export interface IconButtonVariantContract extends IconButtonColorRowContract {
  hovered: IconButtonInteractionContract
  focused: IconButtonInteractionContract
  pressed: IconButtonInteractionContract
  disabled: IconButtonDisabledContract
  unselected: IconButtonToggleContract
  selected: IconButtonToggleContract
  focus: { indicator: IconButtonFocusIndicatorContract }
}

export interface IconButtonSizeContract {
  container: { height: number, shape: { round: number, square: number } }
  selected: { container: { shape: { round: number, square: number } } }
  pressed: {
    container: {
      shape: number
      cornerSize: {
        motion: {
          spring: {
            stiffness: number
            /** The spec's damping fraction; `springTransition` reads it as ζ. */
            damping: number
          }
        }
      }
    }
  }
  outlined: { outline: { width: number } }
  icon: { size: number }
  narrow: { leadingSpace: number, trailingSpace: number }
  default: { leadingSpace: number, trailingSpace: number }
  wide: { leadingSpace: number, trailingSpace: number }
}

export interface IconButtonTokenContract {
  standard: IconButtonVariantContract
  filled: IconButtonVariantContract
  tonal: IconButtonVariantContract
  outlined: IconButtonVariantContract
  tinted: IconButtonVariantContract
  xsmall: IconButtonSizeContract
  small: IconButtonSizeContract
  medium: IconButtonSizeContract
  large: IconButtonSizeContract
  xlarge: IconButtonSizeContract
}
