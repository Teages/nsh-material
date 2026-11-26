/**
 * Chip's colour resolver: the variant/selection/elevation/disabled/interaction state folded into one
 * row set, dispatching to the four per-variant builders (the legacy selected borrow included).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipColors, ChipColorState, ChipInteraction, ChipTokenTrees } from './types'
import { assistRows } from './colors-assist'
import { filterRows } from './colors-filter'
import { inputRows } from './colors-input'
import { suggestionRows } from './colors-suggestion'
import { plainElevations } from './rows'

/**
 * The colours of a Chip for a variant/selection/elevation/disabled/interaction state (null =
 * transparent / no outline), with the reads tracked: call it inside JSX/computed to stay reactive.
 */
export function chipColors(state: ChipColorState, trees: ChipTokenTrees): ChipColors {
  const variant = state.variant ?? 'assist'
  const selected = state.selected ?? false
  const elevated = state.elevated === true && variant !== 'input'
  const disabled = state.disabled === true
  const interaction: ChipInteraction = state.interaction ?? 'rest'
  if (variant === 'filter') {
    return filterRows(trees.filter, selected, interaction, elevated, disabled)
  }
  if (variant === 'input') {
    return inputRows(trees.input, selected, interaction, disabled)
  }
  if (variant === 'suggestion') {
    if (selected) {
      // The recorded borrow: filterChip's selected COLOURS with the family's own form ladder.
      const borrowed = filterRows(trees.filter, true, interaction, elevated, disabled)
      return disabled
        ? borrowed
        : {
            ...borrowed,
            ...plainElevations(trees.suggestion, elevated, interaction),
          }
    }
    return suggestionRows(trees.suggestion, interaction, elevated, disabled)
  }
  if (selected) {
    const borrowed = filterRows(trees.filter, true, interaction, elevated, disabled)
    return disabled
      ? borrowed
      : {
          ...borrowed,
          ...plainElevations(trees.assist, elevated, interaction),
        }
  }
  return assistRows(trees.assist, interaction, elevated, disabled)
}
