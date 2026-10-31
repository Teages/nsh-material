/**
 * The plain Tooltip's component tokens (md.comp.tooltip.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("inverseSurface")` → `sys.color.inverseSurface`, resolved in the
 * scope that reads the tooltip). The public value contract
 * (`TooltipTokenContract`) is declared before the defaults and every leaf is
 * checked against it. The pill's shape, measurements and typography
 * are not colors — they stay design data in ./tokens.json
 * (`plain.container.*` / `plain.supportingText.typeRole`) and are read there.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/tooltips/specs.md` snapshot
 * (md.comp.plain-tooltip, 9 rows, lastmod 2026-01-30), cross-checked against
 * androidx material3 `tokens/PlainTooltipTokens.kt` (snapshot fee45fa42) +
 * `Tooltip.kt` `TooltipDefaults`. The hub wins on conflicts; deltas are
 * recorded here and in docs/tokens.md, never silently merged.
 *
 * - **container**: `md.comp.plain-tooltip.container.color` =
 *   `md.sys.color.inverse-surface` = androidx
 *   `PlainTooltipTokens.ContainerColor` (agree).
 * - **supporting-text**: `md.comp.plain-tooltip.supporting-text.color` =
 *   `md.sys.color.inverse-on-surface` = androidx
 *   `PlainTooltipTokens.SupportingTextColor` (agree).
 *
 * There is NO color delta between the hub and androidx for the plain set — the
 * only plain divergences in the JSON are non-color (`plainMaxWidth` recorded
 * not applied, the caret androidx-only). The pre-rebuild inverse palette is the
 * current set on both sides, so it is not a legacy delta here.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.tooltip.container
 *   md.comp.tooltip.supportingText
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. Both
 * consumed slots are animatable (container → the pill/caret View's
 * `backgroundColor`, supportingText → the label Text's `color`), so a
 * component theme may override either with an `AnimatedNode` and the
 * resolver hands that node to the consumer unchanged (`AnimatedColor`). */
function color(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/**
 * The plain Tooltip's PUBLIC value contract, declared BEFORE the defaults.
 *
 * Both consumed slots are animatable (container → the pill/caret View's
 * `backgroundColor`, supportingText → the label Text's `color`), so both
 * leaves are `AnimatedColor`.
 */
export interface TooltipTokenContract {
  container: AnimatedColor;
  supportingText: AnimatedColor;
}

/** `md.comp.tooltip.*` — the plain Tooltip's token definitions, checked against
 * the contract above. */
export const TOOLTIP_TOKENS: ComponentDefaults<TooltipTokenContract> = {
  // md.comp.plain-tooltip.container.color.
  container: color("inverseSurface"),
  // md.comp.plain-tooltip.supporting-text.color.
  supportingText: color("inverseOnSurface"),
};

/** The plain Tooltip token tree's type (what ./tooltip's color resolver reads)
 * — from the declared contract, never inferred from the defaults' narrow
 * expressions. */
export type TooltipTokenTree = ComponentTokenTree<TooltipTokenContract>;
