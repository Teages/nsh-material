/**
 * The Navigation bar's component tokens (md.comp.nav-bar.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("secondaryContainer")` → `sys.color.secondaryContainer`) or an
 * explicit DERIVATION (`layer("onSurfaceVariant", 0.38)` → the disabled
 * content). The bar's geometry (64dp flexible height, 56×32 indicator, the
 * horizontal 40dp pill, paddings, label-medium type) and its behavior notes
 * stay in ./tokens/navigation-bar.json; the color tables are not there any
 * more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive navigation-bar token sets (hub
 * `components/navigation-bar/specs.md` snapshot 2026-05-18: "Nav bar - Common"
 * + "Nav bar - Item - Vertical" + "Nav bar - Item - Horizontal"),
 * cross-checked against androidx material3 `NavigationBar.kt` /
 * `ShortNavigationBar.kt` / `NavigationItem.kt` (v0_11_0) and
 * `tokens/NavigationBarTokens.kt` / `NavigationBarVerticalItemTokens.kt` /
 * `NavigationBarHorizontalItemTokens.kt`. The hub wins on conflicts; deltas are
 * recorded here (the JSON's `androidxDelta` fields keep the non-color halves).
 *
 * - **container**: `surfaceContainer` (both sources agree).
 * - **indicator**: `secondaryContainer` (androidx `ItemActiveIndicatorColor`
 *   agrees).
 * - **active content**: icon `onSecondaryContainer` (androidx
 *   `ItemActiveIconColor`), label `secondary` (androidx
 *   `ItemActiveLabelTextColor = Secondary`). The baseline set's on-surface
 *   active label is deprecated and not applied.
 * - **inactive content**: icon + label `onSurfaceVariant` (both sources agree).
 * - **state layer**: `onSecondaryContainer` in BOTH selection states — the
 *   flexible set's rows (the baseline on-surface rows are deprecated).
 *   androidx ripples with the default content color (≈ on-surface on inactive
 *   items); the hub's on-secondary-container layer is applied, the androidx
 *   default recorded in the JSON's old `colors.androidxDelta`.
 * - **horizontal (start-position) item**: a selected start-position label
 *   resolves to the ACTIVE ICON color (`onSecondaryContainer`) instead of the
 *   vertical `secondary` row — androidx
 *   `ShortNavigationBarItemDefaults.colors()`
 *   `selectedTextColorStartIconPosition = ItemActiveIconColor`, which androidx
 *   itself flags as a TODO ("Replace with the correct token once it is
 *   available in NavigationBarTokens"); the hub publishes no per-position label
 *   row, so the androidx addition is applied verbatim.
 * - **disabled**: NO disabled rows exist in any hub nav-bar set. The treatment
 *   is androidx evidence applied and recorded as an androidxDelta: the inactive
 *   content colors at `DisabledAlpha` 0.38 for selected and unselected items
 *   alike, with the indicator kept undimmed (androidx `NavigationBarItemColors`
 *   ignores `enabled` for the indicator color).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.navigation-bar.container
 *   md.comp.navigation-bar.item.indicator
 *   md.comp.navigation-bar.item.<active|inactive>.{icon,label,stateLayer}
 *   md.comp.navigation-bar.item.active.labelHorizontal
 *   md.comp.navigation-bar.item.disabled.content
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
 * (the androidx disabled content: on-surface-variant @0.38). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.navigation-bar.*` — the navigation bar's token definitions. */
export const NAVIGATION_BAR_TOKENS = defineComponentTokens("navigation-bar", {
  container: color("surfaceContainer"),
  item: {
    // The active indicator's fill, drawn for every selection state (its
    // opacity carries the selection) — one leaf, undimmed when disabled.
    indicator: color("secondaryContainer"),
    active: {
      icon: color("onSecondaryContainer"),
      label: color("secondary"),
      // The horizontal (iconPosition "start") item's selected label: the
      // active ICON color (androidx selectedTextColorStartIconPosition).
      labelHorizontal: color("onSecondaryContainer"),
      // One layer row for BOTH selection states (the flexible set).
      stateLayer: color("onSecondaryContainer"),
    },
    inactive: {
      icon: color("onSurfaceVariant"),
      label: color("onSurfaceVariant"),
      // The expressive row: inactive items layer on-secondary-container too
      // (the baseline on-surface rows are deprecated).
      stateLayer: color("onSecondaryContainer"),
    },
    disabled: {
      // No hub disabled rows exist — androidx dims the UNSELECTED content
      // colors to 0.38 for selected and unselected items alike. The indicator
      // is not dimmed, so it has no disabled leaf.
      content: layer("onSurfaceVariant", 0.38),
    },
  },
});

/** The Navigation bar token tree's type (what ./navigation-bar's color
 * resolver reads). */
export type NavigationBarTokenTree = ComponentTokenTree<typeof NAVIGATION_BAR_TOKENS.def>;
