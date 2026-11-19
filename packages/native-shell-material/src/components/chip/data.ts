/**
 * Chip's resolvers over its component tokens: the variant's container/size rows, its focus
 * indicator ring and the selection-check rule.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ChipContainerTokenContract } from './tokens'
import type { ChipTokenTrees, ChipVariant } from './types'

/** The variant's `container.{shape,height}` rows. */
export function chipContainer(
  trees: ChipTokenTrees,
  variant: ChipVariant = 'assist',
): ChipContainerTokenContract {
  if (variant === 'filter')
    return trees.filter.container()
  if (variant === 'input')
    return trees.input.container()
  if (variant === 'suggestion')
    return trees.suggestion.container()
  return trees.assist.container()
}

/** specs.md Focused: 3dp secondary, 2dp outside — the fallback while the pinned sys rows are null. */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The set's `focus.indicator.*` ring as an nsh OUTLINE — the channel for a line outside the border
 * (a `borderWidth` would eat into the chip's own outline row). Thickness and offset fall back to the
 * specs.md 3dp / 2dp while the pinned sys values are null; a theme that assigns them wins.
 */
export function chipFocusIndicator(trees: ChipTokenTrees, variant: ChipVariant = 'assist'): ViewStyle {
  const indicator = variant === 'filter'
    ? trees.filter.focus.indicator
    : variant === 'input'
      ? trees.input.focus.indicator
      : variant === 'suggestion'
        ? trees.suggestion.focus.indicator
        : trees.assist.focus.indicator
  const thickness = indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = indicator.outline.offset() ?? FOCUS_RING_OFFSET
  if (thickness <= 0)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** The 18dp icon-size row (input spells it `with-leading-icon.leading-icon.size`). */
export function chipIconSize(trees: ChipTokenTrees, variant: ChipVariant = 'assist'): number {
  if (variant === 'filter')
    return trees.filter.withIcon.icon.size()
  if (variant === 'input')
    return trees.input.withLeadingIcon.leadingIcon.size()
  if (variant === 'suggestion')
    return trees.suggestion.withLeadingIcon.leadingIcon.size()
  return trees.assist.withIcon.icon.size()
}

/** The variant's label typography aggregate (derived from its five column rows). */
export function chipLabelType(trees: ChipTokenTrees, variant: ChipVariant = 'assist') {
  if (variant === 'filter')
    return trees.filter.labelText.type()
  if (variant === 'input')
    return trees.input.labelText.type()
  if (variant === 'suggestion')
    return trees.suggestion.labelText.type()
  return trees.assist.labelText.type()
}

/** Whether a selection check replaces the leading slot (the input chip keeps its recoloured icon). */
export function hasCheckContract(variant: ChipVariant): boolean {
  return variant !== 'input'
}
