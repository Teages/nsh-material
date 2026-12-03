/**
 * MD3 Expressive FAB: `Fab` (icon-only or labeled, plus the controlled
 * expand/collapse form) and `AnimatedFab` (the shape-morphing Canvas example).
 *
 * The family is split by layer: `types` (the public props), `tokens` (the thin surface of the two
 * `md.comp.*` trees, over `tokens-contracts`/`tokens-rows`/`tokens-tree`), `data`/`colors`
 * (resolvers over the token tree), `layout` (pure value and placement math),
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
 * rides no corner morph. A 40dp small FAB keeps its drawn box and grows to the
 * 48dp target with `hitSlop` on every platform; the clip that shapes the ink
 * and the fading label sits on a layer inside it, never on the press host (a
 * host that clips would cut its own web `hitSlop`).
 */

export { AnimatedFab } from './animated-fab'
export { Fab } from './fab'
export { fabMotion } from './motion'
export { ANIMATED_FAB_SHAPES, animatedFabPoints } from './shapes'
export * from './tokens'
export type { AnimatedFabProps, AnimatedFabShape, FabIcon, FabProps, FabSize, FabVariant } from './types'
