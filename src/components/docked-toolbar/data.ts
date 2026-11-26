/**
 * The docked toolbar's resolver over the token tree: one action's colors for a variant and state.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DockedToolbar.kt,FloatingToolbar.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {DockedToolbarTokens.kt,FloatingToolbarTokens.kt}
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ToolbarItemInteraction, ToolbarResolvedItemColors, ToolbarTokenContract } from './tokens'
import type { DockedToolbarVariant } from './types'

import { resolveToolbarItemColors } from './tokens'

/**
 * One docked action's colors for a variant + state, read from the shared token
 * tree (pure reads: call it inside JSX/computed when it must be reactive).
 */
export function dockedToolbarColors(
  state: {
    variant?: DockedToolbarVariant
    selected?: boolean
    disabled?: boolean
    interaction?: ToolbarItemInteraction
  },
  tokens: ComponentTokenTree<ToolbarTokenContract>,
): ToolbarResolvedItemColors {
  const set = tokens[state.variant ?? 'standard']
  return resolveToolbarItemColors(set, state)
}
