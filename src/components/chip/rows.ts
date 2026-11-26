/**
 * Chip's shared colour-row plumbing: the outline-vs-elevation split and the non-selectable
 * sets' elevation ladder, used by every per-variant row builder.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'
import type { AssistChipTokenContract, SuggestionChipTokenContract } from './tokens'
import type { ChipColors, ChipInteraction } from './types'

/** The 1dp outline belongs to the flat container; elevated draws no stroke. */
export function paintedOutline(
  elevated: boolean,
  outline: AnimatedColor | null,
  outlineWidth: number,
): { outline: AnimatedColor | null, outlineWidth: number } {
  return elevated
    ? { outline: null, outlineWidth: 0 }
    : { outline, outlineWidth }
}

/** One resolved row: every channel the renderer consumes. */
export interface ChipResolvedRow extends ChipColors {}

/** The elevation triplet of a non-selectable set (flat keeps one level, elevated steps). */
export function plainElevations(
  t: ComponentTokenTree<AssistChipTokenContract> | ComponentTokenTree<SuggestionChipTokenContract>,
  elevated: boolean,
  interaction: ChipInteraction,
): { elevation: ElevationRow, hoverElevation: ElevationRow, focusElevation: ElevationRow } {
  const flat = t.flat.container.elevation()
  if (!elevated)
    return { elevation: flat, hoverElevation: flat, focusElevation: flat }
  const rest = t.elevated.container.elevation()
  const hover = t.elevated.hover.container.elevation()
  const focus = t.elevated.focus.container.elevation()
  const pressed = t.elevated.pressed.container.elevation()
  const current
    = interaction === 'hover'
      ? hover
      : interaction === 'focus'
        ? focus
        : interaction === 'pressed'
          ? pressed
          : rest
  return { elevation: current, hoverElevation: hover, focusElevation: focus }
}
