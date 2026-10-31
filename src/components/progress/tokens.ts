/**
 * The Progress indicators' component tokens (md.comp.progress.*).
 *
 * These are the token DEFINITIONS of the hub's MERGED
 * md.comp.progress-indicator color set — one row set shared by linear and
 * circular, flat and wavy, determinate and indeterminate. Every leaf is a
 * REFERENCE to a system role (`color("primary")` → `sys.color.primary`,
 * resolved in the scope that reads the indicator). The public value contract
 * (`ProgressTokenContract`) is declared before the defaults and every leaf is
 * checked against it. Geometry and motion data
 * stay in ./tokens.json — this file owns the color table only.
 *
 * ## Where the table comes from
 *
 * Transcribed from the hub `components/progress-indicators/specs.md` snapshot
 * (lastmod 2026-02-27, snapshot 2026-05-21), cross-checked against androidx
 * material3 `tokens/ProgressIndicatorTokens.kt` (v0_4_0) +
 * `ProgressIndicator.kt`:
 *
 * - `md.comp.progress-indicator.{active-indicator,track,stop-indicator}.color`
 *   = `md.sys.color.{primary,secondary-container,primary}`; androidx
 *   ProgressIndicatorTokens.{ActiveIndicatorColor,TrackColor,StopColor}
 *   agrees row-for-row.
 * - The MERGED set REPLACED the deprecated per-variant sets
 *   (md.comp.linear-progress-indicator / md.comp.circular-progress-indicator,
 *   both deprecated and transcribed in ./tokens.json
 *   deprecatedBaselineSets). Its headline color change: the track is
 *   SECONDARY-CONTAINER — the deprecated linear set's
 *   surface-container-highest (what the pre-rebuild build drew) is superseded.
 *   The hub sets the requirement; the legacy row is recorded, never merged.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.progress.{activeIndicator,track,stopIndicator}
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
 * consumed slots are the indicator's Canvas paints (`strokeStyle`/
 * `fillStyle` — `CanvasPaint` accepts an `AnimatedNode`), so a component
 * theme may override a leaf with an animation node and the resolver hands
 * that node to the draw unchanged. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/**
 * The Progress indicator's PUBLIC value contract, declared BEFORE the
 * defaults. Every leaf lands in a `CanvasPaint` slot, which accepts an
 * `AnimatedNode`, so all three leaves are `AnimatedColor`.
 */
export interface ProgressTokenContract {
  activeIndicator: AnimatedColor;
  track: AnimatedColor;
  stopIndicator: AnimatedColor;
}

/** `md.comp.progress.*` — the merged progress-indicator color definitions,
 * checked against the contract above. */
export const PROGRESS_TOKENS: ComponentDefaults<ProgressTokenContract> = {
  activeIndicator: color("primary"),
  track: color("secondaryContainer"),
  stopIndicator: color("primary"),
};

/** The Progress token tree's type (what ./progress's color resolver reads) —
 * from the declared contract, never inferred from the defaults' narrow
 * expressions. */
export type ProgressTokenTree = ComponentTokenTree<ProgressTokenContract>;
