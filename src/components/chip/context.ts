/**
 * The ChipGroup's shared contract for its chips: the appearance and the selection model the group
 * declares, handed down through one context so an item reads them in place (a chip's own prop
 * still wins).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipAppearance, ChipSelectionMode } from './types'

import { context } from 'nsh'

/** What a `ChipGroup` hands each of its chips: two reactive reads, no state of the group's own. */
export interface ChipGroupContextValue {
  /** The appearance the group declared (`undefined`: each chip's own default). */
  appearance: () => ChipAppearance | undefined
  /** `single`: the selectable chips are radios; `multiple` or unset: checkboxes. */
  selectionMode: () => ChipSelectionMode | undefined
}

/** The nearest `ChipGroup`; `undefined` outside every group (a standalone chip). */
export const chipGroupContext = context<ChipGroupContextValue | undefined>(undefined)
