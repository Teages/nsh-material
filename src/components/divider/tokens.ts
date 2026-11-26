/**
 * The Divider's component tokens (`md.comp.divider.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/divider/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Divider.kt,tokens/DividerTokens.kt}
 */

import type {
  AnimatedColor,
  ComponentDefaults,
} from '../../foundation/token/component-tokens'

export interface DividerTokenContract {
  color: AnimatedColor
  thickness: number
}

export const DIVIDER_TOKENS: ComponentDefaults<DividerTokenContract> = {
  color: md => md.sys.color.outlineVariant,
  // 1dp, the hub's and androidx `DividerTokens.Thickness`'s value.
  thickness: 1,
}
