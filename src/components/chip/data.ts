/**
 * Chip's resolvers over its component tokens: the variant's container/size rows, which variants
 * the expressive appearance and a shape ladder reach, its focus indicator ring and the
 * selection-check rule.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ChipContainerTokenContract } from './tokens'
import type { ChipAppearance, ChipTokenTrees, ChipVariant } from './types'

/**
 * The two selectable variants — filter and input: the expressive set's ("For expressive filter and
 * input chips") and the only ones androidx gives a `shapes` parameter (Chip.kt:734/1009/1302).
 */
export function hasChipShapeLadder(variant: ChipVariant): boolean {
  return variant === 'filter' || variant === 'input'
}

/**
 * Whether the expressive appearance reaches a variant: the two selectable ones, unless the
 * appearance is `"baseline"`. Assist and suggestion have no expressive set.
 */
export function isExpressiveChip(
  variant: ChipVariant,
  appearance: ChipAppearance = 'expressive',
): boolean {
  return appearance !== 'baseline' && hasChipShapeLadder(variant)
}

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

/**
 * The focus ring as an nsh OUTLINE — the channel for a line outside the border (a `borderWidth` would
 * eat into the chip's own outline row). An expressive filter/input chip reads the chips set's
 * `focused.indicator.*` (3dp thick, 2dp outside); every other chip its own set's `focus.indicator.*`.
 */
export function chipFocusIndicator(
  trees: ChipTokenTrees,
  variant: ChipVariant = 'assist',
  appearance: ChipAppearance = 'expressive',
): ViewStyle {
  const chips = trees.chips
  const indicator = isExpressiveChip(variant, appearance) && chips !== undefined
    ? chips.focused.indicator
    : variant === 'filter'
      ? trees.filter.focus.indicator
      : variant === 'input'
        ? trees.input.focus.indicator
        : variant === 'suggestion'
          ? trees.suggestion.focus.indicator
          : trees.assist.focus.indicator
  const thickness = indicator.thickness()
  const offset = indicator.outline.offset()
  if (thickness === null || offset === null || thickness <= 0)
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
