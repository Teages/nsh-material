/**
 * The floating toolbar's resolvers over the token tree: one action's colours for a variant and
 * state, and the spring transition the pill and its cells morph on.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ToolbarItemInteraction, ToolbarResolvedItemColors, ToolbarTokenContract } from './tokens'
import type { FloatingToolbarVariant } from './types'

import { springTransition } from '../../foundation/style'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { resolveToolbarItemColors } from './tokens'

/** The expand morph's spring: androidx FloatingToolbarDefaults.animationSpec() = FastSpatial. */
export const MORPH_SPRING_TOKEN = 'fastSpatial'

/**
 * One item's colors for a selection/disabled state. `tokens` is REQUIRED so the
 * resolver never binds a tree itself; pure, so call it inside JSX/computed.
 */
export function floatingToolbarColors(
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose content rows paint (default `rest`). */
    interaction?: ToolbarItemInteraction
    variant?: FloatingToolbarVariant
  },
  tokens: ComponentTokenTree<ToolbarTokenContract>,
): ToolbarResolvedItemColors {
  return resolveToolbarItemColors(tokens[state.variant ?? 'standard'], state)
}

/** The morph transition the pill and its cells animate on: the token spring, standard easing. */
export function floatingToolbarMorphTransition(md: BaseTheme) {
  return springTransition(springFrom(md, MORPH_SPRING_TOKEN), bezierFrom(md, 'standard'))
}
