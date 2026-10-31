/**
 * The Badge's component tokens (md.comp.badge.*).
 *
 * These are the token DEFINITIONS: both color leaves are REFERENCES to system
 * roles (`color("error")` → `sys.color.error`, resolved in the scope that reads
 * the badge). The public value contract (`BadgeTokenContract`) is declared
 * before the defaults and every leaf is checked against it. Badges are
 * non-interactive — neither the hub nor androidx defines
 * state/disabled color rows — so there are no interaction groups here. Type
 * (label-small), geometry (6dp dot / 16dp pill, padding, offsets) and the
 * legacy count cap stay design data in ./tokens.json (`badge.*`).
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/badges/specs.md` snapshot (2026-02-05),
 * cross-checked against androidx material3 `tokens/BadgeTokens.kt` (VERSION
 * 0_103) + `Badge.kt`. The hub wins on conflicts; no color delta exists here.
 *
 * - `md.comp.badge.color` + `md.comp.badge.large.color` = `md.sys.color.error`
 *   (androidx BadgeTokens.Color / LargeColor = Error).
 * - `md.comp.badge.large.label-text.color` = `md.sys.color.on-error`
 *   (androidx LargeLabelTextColor = OnError).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.badge.container
 *   md.comp.badge.content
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
 * consumed slots are animatable (container → the dot/pill View's
 * `backgroundColor`, content → the label Text's `color`), so a component
 * theme may override either with an `AnimatedNode` and the resolver hands
 * that node to the consumer unchanged (`AnimatedColor`). */
function color(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/**
 * The Badge's PUBLIC value contract, declared BEFORE the defaults.
 *
 * Both consumed slots are animatable (container → the dot/pill View's
 * `backgroundColor`, content → the label Text's `color`), so both leaves are
 * `AnimatedColor`.
 */
export interface BadgeTokenContract {
  container: AnimatedColor;
  content: AnimatedColor;
}

/** `md.comp.badge.*` — the Badge's token definitions, checked against the
 * contract above. */
export const BADGE_TOKENS: ComponentDefaults<BadgeTokenContract> = {
  container: color("error"),
  content: color("onError"),
};

/** The Badge token tree's type (what ./badge's color resolver reads) — from
 * the declared contract, never inferred from the defaults' narrow
 * expressions. */
export type BadgeTokenTree = ComponentTokenTree<BadgeTokenContract>;
