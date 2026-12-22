/**
 * Chip's colour resolver: the variant/selection/elevation/disabled/interaction state folded into one
 * row set, dispatching to the four per-variant builders (the legacy selected borrow included), and
 * the expressive appearance's one row over it.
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
import { isExpressiveChip } from './data'
import { plainElevations } from './rows'

/**
 * The colours of a Chip for a variant/selection/elevation/disabled/interaction state (null =
 * transparent / no outline), with the reads tracked: call it inside JSX/computed to stay reactive.
 * The four sets' own rows, then the expressive appearance's.
 */
export function chipColors(state: ChipColorState, trees: ChipTokenTrees): ChipColors {
  return expressiveLeadingIcon(setRows(state, trees), state, trees)
}

/**
 * The expressive appearance's one colour row (overview.md §Expressive styles: "For filter …: Icon
 * color uses on surface variant instead of primary"; the reference implementation's tonal chips
 * copy exactly this row — Chip.kt `defaultTonalFilterChipColors`): the UNSELECTED, enabled leading
 * icon of a filter or input chip. Selected and disabled icons, and every other colour, stay the
 * sets' own.
 */
function expressiveLeadingIcon(
  row: ChipColors,
  state: ChipColorState,
  trees: ChipTokenTrees,
): ChipColors {
  if (state.selected === true || state.disabled === true)
    return row
  if (!isExpressiveChip(state.variant ?? 'assist', state.appearance ?? 'expressive'))
    return row
  const chips = trees.chips
  if (chips === undefined)
    return row
  return {
    ...row,
    leadingIcon: chips.unselected.leadingIcon.color(),
  }
}

/** The four sets' own rows for one state. */
function setRows(state: ChipColorState, trees: ChipTokenTrees): ChipColors {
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
