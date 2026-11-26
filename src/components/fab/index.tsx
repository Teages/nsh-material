/**
 * MD3 Expressive FAB: `Fab` (icon-only or labeled, plus the controlled
 * expand/collapse form) and `AnimatedFab` (the shape-morphing Canvas example).
 *
 * The family is split by layer: `types` (the public props), `tokens` (the thin surface of the two
 * `md.comp.*` trees, over `tokens-contracts`/`tokens-rows`/`tokens-tree`), `data`/`colors`
 * (resolvers over the token tree), `geometry`/`layout` (pure value and placement math),
 * `motion`/`shapes` (the springs and the morph endpoints), `interaction` (the press/hover/focus
 * state both FABs share), `gesture` (pointer input), `model`/`animated-fab-model` (the signals and
 * the reads they combine with), `icon-slot`/`contents`/`tooltip`/`control`/`animated-fab-canvas`
 * (the rendered layers) and `fab`/`animated-fab` (the two components, which bind the context and
 * compose those layers). This file is the family's public entry.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/extended-fab/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 *
 * NOTE: the FAB sets define no pressed shape, so the Expressive press squash
 * rides no corner morph. Web hit-tests the border box, so a 40dp small FAB
 * grows its press host to the 48dp target and keeps the drawn container at 40.
 */

export { AnimatedFab } from './animated-fab'
export { Fab } from './fab'
export { fabTouchFrame } from './geometry'
export { fabMotion } from './motion'
export { ANIMATED_FAB_SHAPES, animatedFabPoints } from './shapes'
export * from './tokens'
export type { AnimatedFabProps, AnimatedFabShape, FabIcon, FabProps, FabSize, FabVariant } from './types'
