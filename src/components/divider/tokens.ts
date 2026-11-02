/**
 * The Divider's component tokens (md.comp.divider.*).
 *
 * md.comp.divider is exactly TWO tokens — thickness 1dp and
 * `md.sys.color.outline-variant` (androidx DividerTokens v0_117 agrees:
 * Thickness = 1.dp, Color = OutlineVariant). Both are tokens here
 * (`comp.divider.color`, `comp.divider.thickness`); the inset geometry and
 * orientation data stay in ./token-data.ts, which also remains the single
 * numeric source for the 1dp value the thickness token publishes.
 *
 * ## Where the table comes from
 *
 * Transcribed from the hub `components/divider/specs.md` snapshot 2026-02-11
 * (`md.comp.divider`), cross-checked against androidx `Divider.kt` +
 * `tokens/DividerTokens.kt` (VERSION v0_117). No conflicts: both sources name
 * `outline-variant`. The public value contract (`DividerTokenContract`) is
 * declared before the defaults and the color leaf is checked against it.
 *
 * androidx draws the rule as a Canvas stroke and supports Dp.Hairline (1
 * physical pixel); nsh has no hairline unit, so the 1dp renders as 1 logical
 * point (the recorded deviation in ./token-data.ts geometry.dividerThickness).
 */
import type {
  AnimatedColor,
  ComponentDefaults,
} from '../../foundation/component-tokens'
import { DIVIDER_TOKEN_DATA as data } from './token-data'

/**
 * The Divider's PUBLIC value contract, declared BEFORE the defaults. The rule
 * lands in a View `backgroundColor`, which nsh animates, so the leaf is
 * `AnimatedColor`.
 */
export interface DividerTokenContract {
  color: AnimatedColor
  /**
   * The hub's `md.comp.divider.thickness` (1dp; androidx agrees), the single
   * thickness both orientations draw.
   */
  thickness: number
}

/**
 * `md.comp.divider.*` — the Divider's color token definition, checked against
 * the contract above.
 */
export const DIVIDER_TOKENS: ComponentDefaults<DividerTokenContract> = {
  color: md => md.sys.color.outlineVariant,
  thickness: data.divider.thickness,
}
