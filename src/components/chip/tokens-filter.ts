/**
 * `md.comp.filterChip.*`: the Filter chip's token contract (the selection split and its icon rows).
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
import type { ElevationRow } from '../../foundation/token/material-theme'
import type { ChipContainerTokenContract, ChipDisabledColorTokenContract, ChipFocusIndicatorTokenContract, ChipLabelTextTokenContract, ChipOutlineTokenContract, ChipSelectionInteractionTokenContract } from './tokens-common'

/** One selection state's full row set (filter). */
export interface FilterChipSelectionTokenContract {
  readonly labelText: { readonly color: AnimatedColor }
  readonly hover: ChipSelectionInteractionTokenContract
  readonly focus: ChipSelectionInteractionTokenContract
  readonly pressed: ChipSelectionInteractionTokenContract
  readonly dragged: ChipSelectionInteractionTokenContract
}

/** One selection state's icon rows (`with-leading-icon.<selection>.*`). */
export interface FilterChipLeadingIconRowTokenContract {
  readonly leadingIcon: { readonly color: StaticColor }
}

/** One selection state's trailing-icon rows. */
export interface FilterChipTrailingIconRowTokenContract {
  readonly trailingIcon: { readonly color: StaticColor }
}

/** The four interaction states of one selection's icon row. */
export interface FilterChipIconInteractionTokenContract {
  readonly hover: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly focus: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly pressed: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
  readonly dragged: { readonly selected: FilterChipLeadingIconRowTokenContract, readonly unselected: FilterChipLeadingIconRowTokenContract }
}

/** `md.comp.filterChip.*` — the Filter chip's PUBLIC value contract. */
export interface FilterChipTokenContract {
  readonly container: ChipContainerTokenContract
  readonly flat: {
    readonly container: { readonly elevation: ElevationRow }
    readonly unselected: {
      readonly outline: ChipOutlineTokenContract
      readonly hover: { readonly container: { readonly elevation: ElevationRow } }
      readonly focus: {
        readonly outline: { readonly color: AnimatedColor }
        readonly container: { readonly elevation: ElevationRow }
      }
      readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    }
    readonly selected: {
      readonly container: { readonly color: StaticColor }
      readonly outline: { readonly width: number }
      readonly hover: { readonly container: { readonly elevation: ElevationRow } }
      readonly focus: { readonly container: { readonly elevation: ElevationRow } }
      readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    }
    readonly disabled: {
      readonly unselected: { readonly outline: ChipDisabledColorTokenContract }
      readonly selected: { readonly container: ChipDisabledColorTokenContract }
    }
  }
  readonly elevated: {
    readonly container: { readonly elevation: ElevationRow }
    readonly unselected: { readonly container: { readonly color: StaticColor } }
    readonly selected: { readonly container: { readonly color: StaticColor } }
    readonly hover: { readonly container: { readonly elevation: ElevationRow } }
    readonly focus: { readonly container: { readonly elevation: ElevationRow } }
    readonly pressed: { readonly container: { readonly elevation: ElevationRow } }
    readonly disabled: {
      readonly container: {
        readonly elevation: ElevationRow
        readonly color: StaticColor
        readonly opacity: number
      }
    }
  }
  readonly labelText: ChipLabelTextTokenContract
  readonly unselected: FilterChipSelectionTokenContract
  readonly selected: FilterChipSelectionTokenContract
  readonly withIcon: { readonly icon: { readonly size: number } }
  readonly withLeadingIcon: FilterChipIconInteractionTokenContract & {
    readonly selected: FilterChipLeadingIconRowTokenContract
    readonly unselected: FilterChipLeadingIconRowTokenContract
    readonly disabled: { readonly leadingIcon: ChipDisabledColorTokenContract }
  }
  readonly withTrailingIcon: {
    readonly selected: FilterChipTrailingIconRowTokenContract
    readonly unselected: FilterChipTrailingIconRowTokenContract
    readonly hover: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly focus: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly pressed: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly dragged: {
      readonly selected: FilterChipTrailingIconRowTokenContract
      readonly unselected: FilterChipTrailingIconRowTokenContract
    }
    readonly disabled: { readonly trailingIcon: ChipDisabledColorTokenContract }
  }
  readonly disabled: { readonly labelText: ChipDisabledColorTokenContract }
  readonly focus: { readonly indicator: ChipFocusIndicatorTokenContract }
  readonly dragged: { readonly container: { readonly elevation: ElevationRow } }
}

/** `md.comp.filter-chip` → `md.comp.filterChip.*`. */
export const FILTER_CHIP_TOKEN_NAME = 'filterChip'
