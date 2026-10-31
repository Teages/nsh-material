/**
 * The Side sheet's component tokens (md.comp.sheet.side.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a
 * system role (`color("surface")` → `sys.color.surface`, resolved in the
 * scope that reads the sheet) or an explicit DERIVATION
 * (`layer("scrim", 0.32)` → the modal scrim). The public value contract
 * (`SideSheetTokenContract`) is declared before the defaults and every leaf is
 * checked against it. Geometry (256dp default / 400dp
 * cap, full height, shapes, the 24/16dp paddings, title-large headline),
 * elevation, motion and behavior notes stay in ./tokens.json; the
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
 *
 * Leaf contracts (declared in `SideSheetTokenContract` below): the
 * standard/modal container leaves and the headline are
 * `AnimatedColor` — their every consumer is an animatable slot (the dock's
 * View `backgroundColor`, the headline Text's `color`) — so a theme may
 * override them with an `AnimatedNode`. The rest stay `StaticColor`: the
 * scrim composes an alpha (the `withAlpha` derivation); the header icon
 * paints through the Icon's Canvas color; and `action`/`divider` are rows
 * with no applied consumer yet (the actions' ink is the Button's own; the
 * divider slot is not rendered) — they stay plain strings on the
 * resolver/probe surface.
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  Derive,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A STATIC reference to a system color role. Returning the NODE (not its
 * value) is what keeps the token a live reference instead of a copied string.
 * STATIC because the header icon paints through the Icon's Canvas color and
 * the not-applied rows have no animatable consumer to widen for. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose only consumers are animatable slots: the dock View's
 * `backgroundColor` and the headline Text's `color` — the node passes
 * through unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the modal scrim: scrim @0.32). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/**
 * The Side sheet's PUBLIC value contract, declared BEFORE the defaults.
 *
 * The standard/modal containers and the headline land in animatable View/Text
 * color slots (`AnimatedColor`). The scrim is a `withAlpha` derivation, the
 * header icon paints on the Icon's Canvas color, and `action`/`divider` have
 * no applied consumer yet, so those stay `StaticColor`.
 */
export interface SideSheetTokenContract {
  container: {
    standard: AnimatedColor;
    modal: AnimatedColor;
    scrim: StaticColor;
  };
  headline: AnimatedColor;
  icon: StaticColor;
  action: StaticColor;
  divider: StaticColor;
}

/** `md.comp.side-sheet.*` — the Side sheet's token definitions, checked
 * against the contract above. */
export const SIDE_SHEET_TOKENS: ComponentDefaults<SideSheetTokenContract> = {
  container: {
    // docked.standard.container.color = surface. ANIMATED: the dock View's
    // `backgroundColor` (standard branch) is the only consumer.
    standard: animatedColor("surface"),
    // docked.modal.container.color = surface-container-low. ANIMATED: the
    // dock View's `backgroundColor` (modal branch).
    modal: animatedColor("surfaceContainerLow"),
    // NO hub scrim row; androidx ScrimDefaults (scrim @32%) by repository
    // convention (dialog/bottom-sheet/navigation-drawer). STATIC by
    // construction: a withAlpha derivation.
    scrim: layer("scrim", 0.32),
  },
  // docked.headline.color = on-surface-variant. ANIMATED: the headline
  // Text's `color` is the only consumer.
  headline: animatedColor("onSurfaceVariant"),
  // Engineering default for the optional leading icon (the hub set
  // publishes no icon color row). STATIC: it paints the leading slot and
  // the close glyph through the Icon's Canvas color.
  icon: color("onSurfaceVariant"),
  // docked.action.(hover|focus|pressed).label-text.color = primary. STATIC:
  // no applied consumer — the actions' ink is the Button component's own.
  action: color("primary"),
  // docked.divider.color = outline. STATIC: the divider slot is not
  // rendered (kept overridable/testable via the resolver).
  divider: color("outline"),
};

/** The Side sheet token tree's type (what ./side-sheet's color resolver
 * reads) — from the declared contract, never inferred from the defaults'
 * narrow expressions. */
export type SideSheetTokenTree = ComponentTokenTree<SideSheetTokenContract>;
