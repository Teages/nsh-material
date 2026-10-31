/**
 * The FAB menu's component tokens (md.comp.fab-menu.*).
 *
 * These are the token DEFINITIONS: every leaf is a REFERENCE to a system role
 * (`color("primary")` → `sys.color.primary`, resolved in the scope that reads
 * the menu); the disabled pair is an explicit DERIVATION
 * (`layer("onSurface", 0.12)` / `… 0.38`). The public value contract
 * (`FabMenuTokenContract`) is declared before the defaults and every leaf is
 * checked against it. Geometry, elevation, motion and the
 * scrim/behavior records stay in ./tokens.json — the color columns are
 * not in that JSON any more. The ANCHOR's CLOSED-state colors are the FAB token
 * sets (`md.comp.fab.*`, ./fab-tokens.ts): the open state is the close button.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive FAB menu token sets (hub
 * `components/fab-menu/{specs,guidelines,overview,accessibility}.md` snapshots
 * 2026-05-18, cross-checked against androidx material3
 * FloatingActionButtonMenu.kt v_11_0). The hub wins on conflicts; deltas are
 * recorded here, never silently merged:
 *
 * - **plain close button vs *-container items**: "Contrasting close button and
 *   item colors" (hub overview) — the close button is the PLAIN
 *   primary/secondary/tertiary set while the items are the *-container sets.
 *   The API's `fabVariant` picks the pair (guidelines: pair the menu set with
 *   the FAB color style); `surface` has NO set of its own — it maps to the
 *   primary pair, which are also the androidx defaults
 *   (`containerColor = colorScheme.primaryContainer`).
 * - **state rule**: per-state rows repeat the enabled icon color
 *   (hovered.icon.color = focused.icon.color = pressed.icon.color = the
 *   enabled content color in every set); icon.color = label-text.color in every
 *   state, so one `content` leaf serves both. The state layer rides the content
 *   color (same rule as the FAB sets).
 * - **shadow-color** (md.sys.color.shadow) rides the sys.json elevation
 *   levels' baked rgba shadows, like every other comp set — no leaf here.
 * - **disabled has NO rows** in any hub fab-menu set and the accessibility
 *   snapshot does not cover disabled items; treatment = the md.sys.state
 *   defaults (container on-surface @0.12, content @0.38), the
 *   Button/Fab comp-set precedent. androidx renders no disabled state for menu
 *   items either (no disabled param on FloatingActionButtonMenuItem); the
 *   itemDisabled gating is a legacy API affordance kept for callers. The
 *   anchor additionally drops its shadow (Fab disabledElevation precedent) —
 *   an elevation rule, not a color: the item rows rest at L0 anyway, so only
 *   the anchor's shadow needs dropping (./tokens.json).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.fab-menu.close.<primary|secondary|tertiary>.{container,content,stateLayer}
 *   md.comp.fab-menu.item.<primary|secondary|tertiary>.{container,content,stateLayer}
 *   md.comp.fab-menu.disabled.{container,content}
 *
 * `close` is the hub's `md.comp.fab-menu.<set>.close-button` color set and
 * `item` its `md.comp.fab-menu.<set>-container` list-item set; the API's
 * `fabVariant` selects both (see above).
 *
 * ## Animated slots (AnimatedNode-capable leaves)
 *
 * NONE — the 2026-10-31 per-leaf audit (joint with ./fab, whose tree the
 * anchor's closed state consumes) kept the whole table `StaticColor`: the
 * containers feed the pre-composited `blend(...)` hover/focus composites
 * on both the anchor and the item rows, the content feeds the Canvas-drawn
 * icons beside the label Texts, the state layer goes through `withAlpha`
 * (the Android ripple color) and the ripple ink, and the disabled pair is
 * a `withAlpha` derivation (the Dialog scrim ruling) that also feeds the
 * element-icon fade — the declared contract keeps every leaf `StaticColor`.
 */

import { derive } from "../../foundation/component-tokens";
import type {
  ComponentDefaults,
  ComponentTokenTree,
  Derive,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the md.sys.state disabled set: on-surface @0.12 / @0.38). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The md.sys.state disabled CONTENT opacity (the same 0.38 the derived
 * `disabled.content` color bakes in). Exported for the element-icon fade — an
 * element icon owns its color, so the disabled treatment reaches it as an
 * element opacity instead. */
export const FAB_MENU_DISABLED_CONTENT_OPACITY = 0.38;

/** One color set: the container/content pair and the state layer (which rides
 * the content color in every fab-menu set). */
function set(container: RoleName, content: RoleName) {
  return {
    container: color(container),
    content: color(content),
    stateLayer: color(content),
  };
}

/**
 * The FAB menu's PUBLIC value contract, declared BEFORE the defaults.
 *
 * Every leaf has a static consumer (`blend(...)` hover/focus composites on the
 * anchor and item rows, the Canvas-drawn icons beside the label Texts,
 * `withAlpha` ripple/ink, and the `withAlpha` disabled pair), so all colors
 * stay `StaticColor`.
 */
export interface FabMenuColorSetTokenContract {
  container: StaticColor;
  content: StaticColor;
  stateLayer: StaticColor;
}

export interface FabMenuTokenContract {
  close: {
    primary: FabMenuColorSetTokenContract;
    secondary: FabMenuColorSetTokenContract;
    tertiary: FabMenuColorSetTokenContract;
  };
  item: {
    primary: FabMenuColorSetTokenContract;
    secondary: FabMenuColorSetTokenContract;
    tertiary: FabMenuColorSetTokenContract;
  };
  disabled: {
    container: StaticColor;
    content: StaticColor;
  };
}

/** `md.comp.fab-menu.*` — the FAB menu's token definitions, checked against
 * the contract above. */
export const FAB_MENU_TOKENS: ComponentDefaults<FabMenuTokenContract> = {
  // md.comp.fab-menu.<set>.close-button.* — the PLAIN colors (contrasting
  // against the *-container item rows below).
  close: {
    primary: set("primary", "onPrimary"),
    secondary: set("secondary", "onSecondary"),
    tertiary: set("tertiary", "onTertiary"),
  },
  // md.comp.fab-menu.<set>-container.list-item.* — the item rows.
  item: {
    primary: set("primaryContainer", "onPrimaryContainer"),
    secondary: set("secondaryContainer", "onSecondaryContainer"),
    tertiary: set("tertiaryContainer", "onTertiaryContainer"),
  },
  // No disabled rows exist in any hub set (see the header): md.sys.state
  // defaults, shared by the anchor and the item rows.
  disabled: {
    container: layer("onSurface", 0.12),
    content: layer("onSurface", FAB_MENU_DISABLED_CONTENT_OPACITY),
  },
};

/** The FAB menu token tree's type (what ./fab-menu's color resolvers read) —
 * from the declared contract, never inferred from the defaults' narrow
 * expressions. */
export type FabMenuTokenTree = ComponentTokenTree<FabMenuTokenContract>;
