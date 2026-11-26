/**
 * The FAB family's component tokens: the hub's two namespaces — `md.comp.fab.*`
 * → `comp.fab.*` and `md.comp.extended-fab.*` → `comp.extendedFab.*`. This is their
 * thin public surface: the contracts live in `./tokens-contracts`, the row builders
 * and their NOTE in `./tokens-rows`, the assembled trees in `./tokens-tree` and the
 * row resolvers in `./data` and `./colors`.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

export {
  fabColorSources,
  fabFocusIndicator,
} from './colors'
export type {
  FabColorAccessors,
  FabFocusIndicatorAccessors,
  FabStateAccessors,
} from './colors'
export { extendedMorphMetrics, fabMetrics } from './data'
export type { FabMetrics } from './data'
export * from './tokens-contracts'
export { EXTENDED_FAB_TOKENS, FAB_SPEC_TOKENS } from './tokens-tree'
