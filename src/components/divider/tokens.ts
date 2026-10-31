/**
 * The Divider's component tokens (md.comp.divider.*).
 *
 * md.comp.divider is exactly TWO tokens — thickness 1dp and
 * `md.sys.color.outline-variant` (androidx DividerTokens v0_117 agrees:
 * Thickness = 1.dp, Color = OutlineVariant). This file owns the COLOR token;
 * the thickness, inset geometry and orientation data stay in
 * ./tokens/card.json.
 *
 * ## Where the table comes from
 *
 * Transcribed from the hub `components/divider/specs.md` snapshot 2026-02-11
 * (`md.comp.divider`), cross-checked against androidx `Divider.kt` +
 * `tokens/DividerTokens.kt` (VERSION v0_117). No conflicts: both sources name
 * `outline-variant`.
 *
 * androidx draws the rule as a Canvas stroke and supports Dp.Hairline (1
 * physical pixel); nsh has no hairline unit, so the 1dp renders as 1 logical
 * point (the recorded deviation in ./tokens/card.json geometry.dividerThickness).
 */
import { defineComponentTokens } from "../../foundation/component-tokens";
import type { ComponentTokenTree } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** `md.comp.divider.*` — the Divider's color token definition. */
export const DIVIDER_TOKENS = defineComponentTokens("divider", {
  color: color("outlineVariant"),
});

/** The Divider token tree's type (what ./divider's color resolver reads). */
export type DividerTokenTree = ComponentTokenTree<typeof DIVIDER_TOKENS.def>;
