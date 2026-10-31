/**
 * The Navigation drawer's component tokens (md.comp.navigation-drawer.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("surfaceContainerLow")` → `sys.color.surfaceContainerLow`) or an
 * explicit DERIVATION (`layer("scrim", 0.32)` → the modal scrim). The public
 * value contract (`NavigationDrawerTokenContract`) is declared before the
 * defaults and every leaf is checked against it. The drawer's
 * geometry (360dp width, 56dp full-width item pill, 12dp inset, end-corner
 * shape, elevations, label-large type), its motion, variants and behavior
 * notes stay in ./tokens.json; the color tables are not
 * there any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 baseline drawer set (hub
 * `components/navigation-drawer/specs.md` snapshot 2026-05-18 —
 * md.comp.navigation-drawer, 67 rows), cross-checked against androidx
 * material3 `NavigationDrawer.kt` (`DrawerDefaults`, `ModalDrawerSheet`,
 * `DismissibleDrawerSheet`, `PermanentDrawerSheet`, `NavigationDrawerItem`) and
 * `tokens/NavigationDrawerTokens.kt` (v0_11_0). The item rows were transcribed
 * by wave R8c into `../navigation-rail/tokens.json#sharedDrawerMenuItem` and are
 * absorbed into this definition with their provenance. The hub wins on
 * conflicts; deltas are recorded here.
 *
 * - **containers**: standard `surface` (androidx `StandardContainerColor`
 *   agrees), modal `surfaceContainerLow` (androidx `ModalContainerColor`
 *   agrees). The plain `container.color` row is deprecated in favor of the
 *   standard/modal rows and is not applied.
 * - **item content**: active icon + label `onSecondaryContainer` (androidx
 *   `ActiveIconColor` / `ActiveLabelTextColor` agree), inactive icon + label
 *   `onSurfaceVariant` (androidx agrees).
 * - **indicator**: `secondaryContainer` (androidx `ActiveIndicatorColor`
 *   agrees).
 * - **state layers**: active rows `onSecondaryContainer` (androidx
 *   `Active{Hovered,Focused,Pressed}StateLayer` agree). Inactive hover/focus
 *   are `onSurface` (androidx `Inactive{Hover,Focus}StateLayer` agree). The
 *   inactive PRESSED row is the R9a ruling recorded in the JSON's
 *   `drawerRulings.inactivePressedLayer`: the hub table says
 *   `on-secondary-container` while its hover/focus siblings say `on-surface`,
 *   and androidx is silent — applied as written (both selection states press
 *   on-secondary-container). The inactive hover/focus/pressed CONTENT darkening
 *   rows are transcribed but not applied (JSON `notExposed.contentDarkening`).
 * - **headline**: `onSurfaceVariant` (androidx `HeadlineColor` agrees).
 * - **scrim**: the hub's own scrim rows are DEPRECATED (`neutral-variant20`
 *   @0.4, annotated "use Neutral-Variant10 at 50% instead" — a raw palette
 *   value outside the role set). androidx `ScrimDefaults` (`md.sys.color.scrim`
 *   @ `ContainerOpacity` 0.32) is applied, matching the legacy build; the
 *   androidx-vs-hub divergence is recorded in the JSON's `androidxDelta.scrim`.
 * - **divider**: the hub deprecated every nested divider row ("use the
 *   standalone divider component token md.comp.divider.color") — the drawer's
 *   divider entry therefore reads ./divider-tokens.ts's `outlineVariant` leaf,
 *   not a drawer token.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.navigation-drawer.container.{standard,modal,scrim}
 *   md.comp.navigation-drawer.item.indicator
 *   md.comp.navigation-drawer.item.<active|inactive>.{icon,label}
 *   md.comp.navigation-drawer.item.<active|inactive>.
 *       {hoverLayer,focusLayer,pressedLayer}
 *   md.comp.navigation-drawer.headline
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

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. STATIC:
 * icons draw on Canvas and the state layers are mixed with `withAlpha`/`blend`
 * and the ripple, so those leaves cannot be AnimatedNodes. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is a View `backgroundColor` or a Text
 * `color` — nsh animates both, so the node passes through unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the modal scrim: scrim @0.32). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/**
 * The navigation drawer's PUBLIC value contract, declared BEFORE the defaults.
 *
 * The standard/modal containers, the headline and every item label land in
 * animatable View/Text color slots (`AnimatedColor`). The `withAlpha` scrim,
 * the icons, the indicator and every state layer have static consumers, so
 * they stay `StaticColor`.
 */
export interface NavigationDrawerTokenContract {
  container: {
    standard: AnimatedColor;
    modal: AnimatedColor;
    scrim: StaticColor;
  };
  item: {
    indicator: StaticColor;
    active: {
      icon: StaticColor;
      label: AnimatedColor;
      hoverLayer: StaticColor;
      focusLayer: StaticColor;
      pressedLayer: StaticColor;
    };
    inactive: {
      icon: StaticColor;
      label: AnimatedColor;
      hoverLayer: StaticColor;
      focusLayer: StaticColor;
      pressedLayer: StaticColor;
    };
  };
  headline: AnimatedColor;
}

/** `md.comp.navigation-drawer.*` — the navigation drawer's token definitions,
 * checked against the contract above. */
export const NAVIGATION_DRAWER_TOKENS: ComponentDefaults<NavigationDrawerTokenContract> = {
  container: {
    // Standard + dismissible docks (the same styling — androidx gives both
    // sheets the same defaults).
    standard: animatedColor("surface"),
    // The modal sheet.
    modal: animatedColor("surfaceContainerLow"),
    // Modal only. androidx ScrimDefaults; the hub's scrim rows are deprecated.
    scrim: layer("scrim", 0.32),
  },
  item: {
    // The pill fill, drawn for every selection state (its alpha carries the
    // selection).
    indicator: color("secondaryContainer"),
    active: {
      icon: color("onSecondaryContainer"),
      // The drawer's cross-family ruling: the active label rides the
      // indicator's content color (not the rail's `secondary`).
      label: animatedColor("onSecondaryContainer"),
      hoverLayer: color("onSecondaryContainer"),
      focusLayer: color("onSecondaryContainer"),
      pressedLayer: color("onSecondaryContainer"),
    },
    inactive: {
      icon: color("onSurfaceVariant"),
      label: animatedColor("onSurfaceVariant"),
      // The drawer's OWN rows darken the layer to on-surface (unlike the
      // expressive rail's on-secondary-container)…
      hoverLayer: color("onSurface"),
      focusLayer: color("onSurface"),
      // …while the ruled PRESSED row is on-secondary-container (hub table as
      // written — drawerRulings.inactivePressedLayer).
      pressedLayer: color("onSecondaryContainer"),
    },
  },
  headline: animatedColor("onSurfaceVariant"),
};

/** The Navigation drawer token tree's type (what ./navigation-drawer's color
 * resolver reads) — from the declared contract, never inferred from the
 * defaults' narrow expressions. */
export type NavigationDrawerTokenTree = ComponentTokenTree<NavigationDrawerTokenContract>;
