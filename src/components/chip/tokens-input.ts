/**
 * `md.comp.inputChip.*`: the Input chip's token contract (its own selected/unselected rows, the
 * avatar slot and no elevated set).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { AnimatedColor, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'
import type { ChipContainerTokenContract, ChipDisabledColorTokenContract, ChipFocusIndicatorTokenContract, ChipLabelTextTokenContract, ChipOutlineTokenContract, ChipSelectionInteractionTokenContract } from './tokens-common'

/** One selection state's interaction rows (input). */
export interface InputChipSelectionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly hover: ChipSelectionInteractionTokenContract
  readonly focus: ChipSelectionInteractionTokenContract
  readonly pressed: ChipSelectionInteractionTokenContract
  readonly dragged: ChipSelectionInteractionTokenContract
}

/** One selection state's leading-icon rows. */
export interface InputChipLeadingIconRowTokenContract {
  readonly leadingIcon: { readonly color: StaticColor }
}

/** One selection state's trailing-icon rows. */
export interface InputChipTrailingIconRowTokenContract {
  readonly trailingIcon: { readonly color: StaticColor }
}

/** The four interaction states of one selection's leading-icon row. */
export interface InputChipLeadingIconInteractionTokenContract {
  readonly hover: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly focus: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly pressed: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
  readonly dragged: { readonly selected: InputChipLeadingIconRowTokenContract, readonly unselected: InputChipLeadingIconRowTokenContract }
}

/** The four interaction states of one selection's trailing-icon row. */
export interface InputChipTrailingIconInteractionTokenContract {
  readonly hover: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly focus: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly pressed: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
  readonly dragged: { readonly selected: InputChipTrailingIconRowTokenContract, readonly unselected: InputChipTrailingIconRowTokenContract }
}

/** `md.comp.inputChip.*` — the Input chip's PUBLIC value contract. */
export interface InputChipTokenContract {
  readonly container: ChipContainerTokenContract & { readonly elevation: ElevationRow }
  readonly unselected: InputChipSelectionTokenContract & {
    readonly outline: ChipOutlineTokenContract
    readonly focus: ChipSelectionInteractionTokenContract & {
      readonly outline: { readonly color: AnimatedColor }
    }
  }
  readonly selected: InputChipSelectionTokenContract & {
    readonly container: { readonly color: StaticColor }
    readonly outline: { readonly width: number }
  }
  readonly labelText: ChipLabelTextTokenContract
  readonly withLeadingIcon: InputChipLeadingIconInteractionTokenContract & {
    readonly leadingIcon: { readonly size: number }
    readonly selected: InputChipLeadingIconRowTokenContract
    readonly unselected: InputChipLeadingIconRowTokenContract
    readonly disabled: { readonly leadingIcon: ChipDisabledColorTokenContract }
  }
  readonly withTrailingIcon: InputChipTrailingIconInteractionTokenContract & {
    readonly trailingIcon: { readonly size: number }
    readonly selected: InputChipTrailingIconRowTokenContract
    readonly unselected: InputChipTrailingIconRowTokenContract
    readonly disabled: { readonly trailingIcon: ChipDisabledColorTokenContract }
  }
  readonly disabled: {
    readonly unselected: { readonly outline: ChipDisabledColorTokenContract }
    readonly selected: { readonly container: ChipDisabledColorTokenContract }
    readonly labelText: ChipDisabledColorTokenContract
    readonly leadingIcon: ChipDisabledColorTokenContract
    readonly trailingIcon: ChipDisabledColorTokenContract
  }
  readonly withAvatar: {
    readonly avatar: { readonly size: number, readonly shape: CornerToken | 'full' }
    readonly disabled: { readonly avatar: { readonly opacity: number } }
  }
  readonly focus: { readonly indicator: ChipFocusIndicatorTokenContract }
  readonly dragged: { readonly container: { readonly elevation: ElevationRow } }
}

/** `md.comp.input-chip` → `md.comp.inputChip.*`. */
export const INPUT_CHIP_TOKEN_NAME = 'inputChip'
