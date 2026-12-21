/**
 * The Chip family's component tokens: four hub sets, each its own `comp.*` namespace.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 *
 * NOTE: assist/suggestion `selected` has no rows of its own — the legacy "styles as a selected filter
 * chip" borrow reads filterChip's selected/unselected COLOURS while keeping the set's own form ladder.
 * NOTE: neither set publishes a trailing-icon row, so the API's general trailing slot reads the
 * COMPONENT-EXTENSION `withTrailingIcon.*` rows.
 * NOTE: the hub's shadow-color / surface-tint / superseded generic rows are never emitted (the shadow
 * follows the tinted md.sys.elevation rows), and `dragged.*` stays addressable with no consumer — nsh
 * has no drag interaction.
 *
 * FIVE sets, then: the four baseline hub sets above, and `md.comp.chips` (`./tokens-expressive*`), the
 * M3 Expressive rows the two selectable variants render by default (`ChipProps.appearance`). Assist and
 * suggestion chips have no expressive set.
 */

export * from './tokens-assist'
export type {
  ChipContainerTokenContract,
  ChipDisabledColorTokenContract,
  ChipFocusIndicatorTokenContract,
  ChipInteractionLabelTokenContract,
  ChipLabelTextTokenContract,
  ChipOutlineTokenContract,
  ChipSelectionInteractionTokenContract,
  ChipStateLayerTokenContract,
} from './tokens-common'
export * from './tokens-expressive'
export * from './tokens-expressive-values'
export * from './tokens-filter'
export * from './tokens-filter-values'
export * from './tokens-input'
export * from './tokens-input-values'
export * from './tokens-suggestion'
