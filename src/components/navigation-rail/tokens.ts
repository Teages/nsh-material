/**
 * The Navigation rail's component tokens (md.comp.nav-rail.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("secondary")` → `sys.color.secondary`) or an explicit
 * DERIVATION (`layer("scrim", 0.32)` → the dismissible modal's scrim). The
 * rail's geometry (collapsed 96/80dp, expanded 220–360dp, the 56×32 vertical
 * pill, the 56dp horizontal pill, spaces, typescales), its motion,
 * presentation axes and behavior notes stay in ./tokens/navigation-rail.json;
 * the color tables are not there any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive navigation-rail token sets (hub
 * `components/navigation-rail/specs.md` snapshot 2026-05-18 — md.comp.nav-rail,
 * .collapsed, .expanded, .item, .item.vertical, .item.horizontal),
 * cross-checked against androidx material3 `NavigationRail.kt` and
 * `tokens/NavigationRailColorTokens.kt` / `NavigationRailCollapsedTokens.kt` /
 * `NavigationRailExpandedTokens.kt` / `NavigationRailVerticalItemTokens.kt` /
 * `NavigationRailHorizontalItemTokens.kt` (v0_11_0). The hub wins on
 * conflicts; deltas are recorded here.
 *
 * - **containers**: collapsed and expanded standard both `surface`; the
 *   expanded MODAL configuration swaps its fill to `surfaceContainer`
 *   (androidx `ModalContainerColor = SurfaceContainer`, its token file carries
 *   a TODO for the standard rows — the hub rows apply there). The hub pins no
 *   elevation color; elevation stays in the JSON.
 * - **active content**: icon and vertical label — icon
 *   `onSecondaryContainer`, label `secondary` (androidx
 *   `ItemActiveIcon` / `ItemActiveLabelText` agree); the HORIZONTAL active
 *   label rides the indicator's content color `onSecondaryContainer` (hub
 *   color-roles figure: "Secondary (vertical), On secondary container
 *   (horizontal)"; no separate token row exists).
 * - **inactive content**: icon and label `onSurfaceVariant` (both sources
 *   agree).
 * - **indicator**: `secondaryContainer` (androidx `ItemActiveIndicator`
 *   agrees).
 * - **state layers**: `onSecondaryContainer` in BOTH selection states — the
 *   expressive rows. The baseline set layered inactive items with
 *   `on-surface` (deprecated; the legacy build implemented it). Content colors
 *   stay constant across hover/focus/pressed; the baseline set's
 *   hover/focus/pressed content darkening is deprecated and not applied.
 * - **scrim** (dismissible modal): the hub nav-rail sets define NO scrim row;
 *   androidx's `ScrimDefaults` (`md.sys.color.scrim` @ `ContainerOpacity`
 *   0.32) is applied and recorded as an androidx addition — the same ruling as
 *   the drawer.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.navigation-rail.container.{collapsed,expanded,modal}
 *   md.comp.navigation-rail.item.active.{icon,label,labelHorizontal,
 *                                         indicator,stateLayer}
 *   md.comp.navigation-rail.item.inactive.{icon,label,stateLayer}
 *   md.comp.navigation-rail.scrim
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

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the dismissible modal scrim: scrim @0.32). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.navigation-rail.*` — the navigation rail's token definitions. */
export const NAVIGATION_RAIL_TOKENS = defineComponentTokens("navigation-rail", {
  container: {
    collapsed: color("surface"),
    expanded: color("surface"),
    // The expanded MODAL configuration's fill (only read when expanded + modal).
    modal: color("surfaceContainer"),
  },
  item: {
    active: {
      icon: color("onSecondaryContainer"),
      label: color("secondary"),
      // The horizontal (expanded) item's selected label: the indicator's own
      // content color (hub color-roles figure; no separate token row).
      labelHorizontal: color("onSecondaryContainer"),
      // The pill fill, drawn for every selection state (its opacity/scale
      // carries the selection).
      indicator: color("secondaryContainer"),
      stateLayer: color("onSecondaryContainer"),
    },
    inactive: {
      icon: color("onSurfaceVariant"),
      label: color("onSurfaceVariant"),
      // The expressive row: on-secondary-container, NOT on-surface (that was
      // the deprecated baseline value the legacy build implemented).
      stateLayer: color("onSecondaryContainer"),
    },
  },
  // Dismissible modal only. The hub nav-rail sets define no scrim row;
  // androidx ScrimDefaults (scrim @ 0.32) is the recorded androidx addition.
  scrim: layer("scrim", 0.32),
});

/** The Navigation rail token tree's type (what ./navigation-rail's color
 * resolver reads). */
export type NavigationRailTokenTree = ComponentTokenTree<typeof NAVIGATION_RAIL_TOKENS.def>;
