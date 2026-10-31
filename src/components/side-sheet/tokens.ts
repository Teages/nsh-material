/**
 * The Side sheet's component tokens (md.comp.sheet.side.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a
 * system role (`color("surface")` → `sys.color.surface`, resolved in the
 * scope that reads the sheet) or an explicit DERIVATION
 * (`layer("scrim", 0.32)` → the modal scrim). Geometry (256dp default / 400dp
 * cap, full height, shapes, the 24/16dp paddings, title-large headline),
 * elevation, motion and behavior notes stay in ./tokens/side-sheet.json; the
 * applied color tables are not there any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/side-sheets/specs.md` snapshot
 * (2026-05-18: the single `md.comp.sheet.side` set, 31 rows, covering both
 * variants) and cross-checked against androidx material3 (v0_11_0). The hub
 * wins on conflicts; the deltas recorded in the old JSON's color columns are
 * kept here:
 *
 * - **containers**: standard `surface` and modal `surfaceContainerLow`
 *   (`docked.standard.container.color` / `docked.modal.container.color`).
 *   The plain `docked.container.color` = surface row is deprecated in favor
 *   of the variant rows and is not applied.
 * - **headline**: `onSurfaceVariant` (`docked.headline.color`).
 * - **header icons**: `onSurfaceVariant` — an ENGINEERING DEFAULT (the hub
 *   set publishes no icon row; it colors the optional leading icon and the
 *   always-present close glyph).
 * - **bottom actions**: label `primary` (`docked.action.(hover|focus|pressed)
 *   .label-text.color` rows; the state layers are hosted by the Button
 *   component's text variant and are its own tokens).
 * - **divider**: `outline` (`docked.divider.color`). The renderer exposes no
 *   divider slot today; the row is defined so the value stays overridable
 *   and testable rather than silently dropped.
 * - **scrim**: the hub set has NO scrim rows. The modal scrim applies the
 *   repository's androidx `ScrimDefaults` convention already used by
 *   dialog/bottom-sheet/navigation-drawer: `md.sys.color.scrim` @32%
 *   (`ScrimTokens.ContainerOpacity = 0.32f`). This is the one androidx
 *   delta for the applied surface.
 * - **focus indicator**: `docked.focus.indicator.*` (secondary, sys
 *   thickness/offset) is transcribed-not-applied — the sys thickness/offset
 *   values are unpublished by the hub, so keyboard focus rides the
 *   Button/IconButton focus styles (recorded in the JSON's androidxDelta).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.side-sheet.container.{standard,modal,scrim}
 *   md.comp.side-sheet.headline
 *   md.comp.side-sheet.icon
 *   md.comp.side-sheet.action
 *   md.comp.side-sheet.divider
 */

import { defineComponentTokens, derive } from "../../foundation/component-tokens";
import type { ComponentTokenTree, Derive } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the modal scrim: scrim @0.32). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.side-sheet.*` — the Side sheet's token definitions. */
export const SIDE_SHEET_TOKENS = defineComponentTokens("side-sheet", {
  container: {
    // docked.standard.container.color = surface.
    standard: color("surface"),
    // docked.modal.container.color = surface-container-low.
    modal: color("surfaceContainerLow"),
    // NO hub scrim row; androidx ScrimDefaults (scrim @32%) by repository
    // convention (dialog/bottom-sheet/navigation-drawer).
    scrim: layer("scrim", 0.32),
  },
  // docked.headline.color = on-surface-variant.
  headline: color("onSurfaceVariant"),
  // Engineering default for the optional leading icon (the hub set
  // publishes no icon color row).
  icon: color("onSurfaceVariant"),
  // docked.action.(hover|focus|pressed).label-text.color = primary.
  action: color("primary"),
  // docked.divider.color = outline.
  divider: color("outline"),
});

/** The Side sheet token tree's type (what ./side-sheet's color resolver
 * reads). */
export type SideSheetTokenTree = ComponentTokenTree<typeof SIDE_SHEET_TOKENS.def>;
