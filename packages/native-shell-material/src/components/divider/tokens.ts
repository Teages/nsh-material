/**
 * The Divider's component tokens (`md.comp.divider.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/divider/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Divider.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/DividerTokens.kt
 *
 * Override paths:
 *
 *   md.comp.divider.color
 *   md.comp.divider.thickness
 */

import type {
  AnimatedColor,
  ComponentDefaults,
} from '../../foundation/token/component-tokens'

/**
 * The Divider's public value contract. The rule lands in a View
 * `backgroundColor`, so the leaf is `AnimatedColor`.
 */
export interface DividerTokenContract {
  color: AnimatedColor
  /** The single thickness both orientations draw. */
  thickness: number
}

/** `md.comp.divider.*` — the hub's two-token set. */
export const DIVIDER_TOKENS: ComponentDefaults<DividerTokenContract> = {
  color: md => md.sys.color.outlineVariant,
  // 1dp, the hub's and androidx `DividerTokens.Thickness`'s value. Compose's
  // optional per-instance `Dp.Hairline` is a pixel convenience, not the M3
  // token; nsh can draw it as a style thickness of `1 / pixelRatio()`.
  thickness: 1,
}
