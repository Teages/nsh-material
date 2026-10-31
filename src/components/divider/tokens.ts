/**
 * The Divider's component tokens (md.comp.divider.*).
 *
 * md.comp.divider is exactly TWO tokens — thickness 1dp and
 * `md.sys.color.outline-variant` (androidx DividerTokens v0_117 agrees:
 * Thickness = 1.dp, Color = OutlineVariant). This file owns the COLOR token;
 * the thickness, inset geometry and orientation data stay in
 * ./tokens.json.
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
 * point (the recorded deviation in ./tokens.json geometry.dividerThickness).
 */
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. The
 * consumed slot is the divider rule's `backgroundColor`, which nsh can
 * animate (`AnimatedColor`), so a component theme may override it with an
 * `AnimatedNode` and the resolver hands that node to the View unchanged. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/**
 * The Divider's PUBLIC value contract, declared BEFORE the defaults. The rule
 * lands in a View `backgroundColor`, which nsh animates, so the leaf is
 * `AnimatedColor`.
 */
export interface DividerTokenContract {
  color: AnimatedColor;
}

/** `md.comp.divider.*` — the Divider's color token definition, checked against
 * the contract above. */
export const DIVIDER_TOKENS: ComponentDefaults<DividerTokenContract> = {
  color: color("outlineVariant"),
};

/** The Divider token tree's type (what ./divider's color resolver reads) —
 * from the declared contract, never inferred from the defaults' narrow
 * expressions. */
export type DividerTokenTree = ComponentTokenTree<DividerTokenContract>;
