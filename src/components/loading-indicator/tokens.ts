/**
 * The Loading indicator's component tokens (md.comp.loading-indicator.*).
 *
 * These are the token DEFINITIONS: every leaf is a REFERENCE to a system role
 * (`color("primary")` → `sys.color.primary`, resolved in the scope that reads
 * the indicator). The public value contract
 * (`LoadingIndicatorTokenContract`) is declared before the defaults and every
 * leaf is checked against it. Sizes, the 38/48 scale, the shape sequence,
 * motion and the
 * behavior/legacy/notExposed records stay in ./tokens.json —
 * the color columns are not in that JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the M3 Expressive loading-indicator token set (hub
 * `components/loading-indicator/specs.md` snapshot 2026-05-21, cross-checked
 * against androidx material3 `tokens/LoadingIndicatorTokens.kt` VERSION
 * v_7_0). The hub wins on conflicts; deltas are recorded here, never silently
 * merged:
 *
 * - **plain form**: `md.comp.loading-indicator.active-indicator.color =
 *   md.sys.color.primary` (androidx `ActiveIndicatorColor =
 *   ColorSchemeKeyTokens.Primary`; accessibility.md: the active indicator holds
 *   ≥3:1 contrast against most container/surface colors — primary over
 *   surface). The Default configuration draws NO container (androidx passes
 *   Color.Unspecified — `background(Unspecified)` paints nothing), so there is
 *   no plain container leaf at all.
 * - **contained form**: `contained.container.color =
 *   md.sys.color.primary-container` + `contained.active-indicator.color =
 *   md.sys.color.on-primary-container` (androidx ContainedContainerColor /
 *   ContainedActiveColor agree row-for-row). Guidelines Anatomy/Container:
 *   "When the container is visible, the active indicator should change color
 *   from primary to on-primary-container" — the resolver swaps sets on
 *   `contained`.
 * - **hub caption delta**: the Contained color-section image ALT text repeats
 *   the Default caption ("the active indicator is primary and the container is
 *   secondary container") — a stale carry-over; the section's own visible
 *   caption ("On primary container; Primary container") and the token table
 *   agree with androidx, so the token table wins.
 * - **NO track token** exists in the hub set and androidx draws no track ring
 *   on either variant — the legacy 3pt ring stays an OPT-IN caller color
 *   (`trackColor`, never a resolved token); the former `color.track` null row
 *   is gone with the other color columns.
 * - **not applied**: `md.comp.loading-indicator.container.color =
 *   md.sys.color.secondary-container` — the hub marks the row "[Deprecated] in
 *   favor of a distinct variant which uses a different color mapping with, and
 *   without container" (the `contained.*` rows ARE that variant); the androidx
 *   tokens file (v_7_0) already dropped it. The full record stays in
 *   ./tokens.json `notExposed.deprecatedContainerColor`.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.loading-indicator.activeIndicator                  (plain form)
 *   md.comp.loading-indicator.contained.{container,activeIndicator}
 *
 * The `activeIndicator` leaves are the hub's `active-indicator.color` rows.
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
 * consumed slots are the indicator's Canvas paints (`fillStyle`/
 * `strokeStyle` — `CanvasPaint` accepts an `AnimatedNode`) and the
 * container's `backgroundColor`, so a component theme may override a leaf
 * with an animation node and the resolver hands that node through
 * unchanged. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md: BaseTheme) => md.sys.color[role];
}

/**
 * The loading indicator's PUBLIC value contract, declared BEFORE the defaults.
 *
 * Every leaf lands in a slot nsh can animate: the indicator's Canvas paints
 * (`CanvasPaint` accepts an `AnimatedNode`) and the contained form's View
 * `backgroundColor`, so all leaves are `AnimatedColor`.
 */
export interface LoadingIndicatorTokenContract {
  activeIndicator: AnimatedColor;
  contained: {
    container: AnimatedColor;
    activeIndicator: AnimatedColor;
  };
}

/** `md.comp.loading-indicator.*` — the indicator's token definitions, checked
 * against the contract above. */
export const LOADING_INDICATOR_TOKENS: ComponentDefaults<LoadingIndicatorTokenContract> = {
  // md.comp.loading-indicator.active-indicator.color = md.sys.color.primary.
  activeIndicator: color("primary"),
  // md.comp.loading-indicator.contained.* — the container-visible color map
  // the guidelines' color-change rule pins (androidx agrees row-for-row).
  contained: {
    container: color("primaryContainer"),
    activeIndicator: color("onPrimaryContainer"),
  },
};

/** The Loading indicator token tree's type (what
 * ./loading-indicator's color resolver reads) — from the declared contract,
 * never inferred from the defaults' narrow expressions. */
export type LoadingIndicatorTokenTree = ComponentTokenTree<
  LoadingIndicatorTokenContract
>;
