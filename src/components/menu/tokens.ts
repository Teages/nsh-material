/**
 * The Menu family's component tokens (md.comp.menu.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("surfaceContainer")` → `sys.color.surfaceContainer`, resolved
 * in the scope that reads the menu) or an explicit DERIVATION
 * (`layer("onSurface", 0.38)` → the disabled content). Geometry (container
 * width 112–280, extra-small corners, 48dp rows, 12dp paddings, 24dp icons),
 * elevation, motion, anchoring/behavior and the transcribed-not-applied
 * Expressive `md.comp.menus` family stay in ./tokens.json; the applied
 * color tables are not there any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/menus/specs.md` snapshot (2026-05-18:
 * the BASELINE `md.comp.menu` set, 49 rows, applied; the nested
 * `md.comp.menu.list-item.*` group is deprecated but applied where the
 * baseline measurements and androidx agree) and cross-checked against
 * androidx material3 `Menu.kt` + `MenuDefaults.kt` +
 * `tokens/MenuTokens.kt` (v0_210). The hub wins on conflicts; the
 * hub-vs-androidx deltas recorded in the old JSON's color columns are kept
 * here:
 *
 * - **container**: `surfaceContainer` — androidx `MenuTokens.ContainerColor`
 *   agrees.
 * - **item content**: label `onSurface` (`ListTokens.ItemLabelTextColor`
 *   agrees); leading/trailing icons and trailing text `onSurfaceVariant`
 *   (`ItemLeadingIconColor` / `ItemTrailingIconColor` agree). The baseline
 *   anatomy publishes no trailing-text color row, so its styling rides the
 *   Expressive standard set's `menu-item.trailing-supporting-text.color`
 *   (on-surface-variant) — the JSON records that provenance.
 * - **state layers**: hover/focus/pressed all `onSurface` for the plain row
 *   (the deprecated `list-item.(hover|focus|pressed).state-layer.color`
 *   rows; the classic androidx item ripple rides the same content color).
 *   The opacities are the md.sys state rates read through
 *   `STATE_LAYER_OPACITY`, never duplicated here.
 * - **selected**: container `secondaryContainer`, content
 *   `onSecondaryContainer` (the deprecated selected rows; androidx
 *   `ListItemSelectedContainerColor` / `ListItemSelectedLabelTextColor` /
 *   `ListItemSelectedLeadingTrailingIconColor` agree). The baseline
 *   publishes no selected state-layer row, so the selected layer uses the
 *   filled container's content color — the pattern the Expressive standard
 *   set publishes for its selected states (an engineering rule, recorded in
 *   the old JSON).
 * - **disabled**: content `onSurface` @0.38 (the deprecated disabled rows;
 *   androidx `ListTokens.ItemDisabled*` agree). Error/disabled+selected rows
 *   do not exist in either source; disabled always wins and the row frame
 *   stays undimmed (only the content is projected).
 * - **divider**: the deprecated nested row names `surfaceVariant` but its
 *   annotation redirects to the standalone `md.comp.divider.color`
 *   (`outlineVariant`) — the redirect is applied, matching ./divider.
 * - **cascading indicator**: the deprecated
 *   `md.comp.menu.cascading-menu-indicator.icon.color` =
 *   `onSurfaceVariant`; no replacement row exists for the baseline submenu
 *   affordance, so it is applied (the indicator's 24dp size stays in the
 *   JSON).
 * - **focus indicator**: `md.comp.menu.focus.indicator.color` = `secondary`
 *   is transcribed but NOT applied — the sys focus-indicator thickness and
 *   offset values are unpublished by the hub (the durable R7-era ruling;
 *   search-bar and tabs record the same rows not-applied). Keyboard focus
 *   feedback today is the focus state layer.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.menu.container
 *   md.comp.menu.divider
 *   md.comp.menu.focusIndicator
 *   md.comp.menu.submenu.indicator
 *   md.comp.menu.item.label
 *   md.comp.menu.item.icon
 *   md.comp.menu.item.trailingText
 *   md.comp.menu.item.stateLayer.{hover,focus,pressed}
 *   md.comp.menu.item.selected.{container,content}
 *   md.comp.menu.item.disabled.content
 *   md.comp.menu.autocomplete.{container,outline,label,input,selection,
 *                               trailingIcon}
 *
 * The per-state groups are deliberately explicit: every row the resolver
 * reads is its own leaf, so a theme can retune one state without disturbing
 * its siblings.
 *
 * Leaf contracts: the PUBLIC value contract is `MenuTokenContract` below,
 * declared BEFORE the defaults (`MENU_TOKENS` is checked against it as
 * `ComponentDefaults<MenuTokenContract>`; the public type never comes from
 * `typeof MENU_TOKENS`). The panel/divider fills and the trailing-text,
 * autocomplete container/outline/input leaves are `AnimatedColor` — their
 * every consumer is an animatable slot (the panels' and the field's View
 * `backgroundColor` / `borderColor`, the floating label's `backgroundColor`,
 * the Text `color` and the Input text `color`), so a theme may override
 * them with an `AnimatedNode`. The rest stay `StaticColor`: `item.label`
 * also paints the selected row's check through the Icon's Canvas color;
 * `item.icon` and `submenu.indicator` are Icon paints; the state layers
 * feed the `blend(...)`/`withAlpha(...)` hover composites and the ripple
 * ink (and `item.selected.container` also feeds that blend);
 * `autocomplete.label` paints the trailing Icon next to its Text; the
 * selection rides the Input's static `selectionColor` channel; and
 * `focusIndicator` / `autocomplete.trailingIcon` are
 * transcribed-not-applied rows with no consumer yet.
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
 * STATIC because icons paint through the Icon's Canvas color, the state
 * layers go through `withAlpha`/`blend`/the ripple, and the not-applied rows
 * have no consumer to widen for. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose every consumer is an animatable slot: the panels' and
 * the autocomplete field's View `backgroundColor`/`borderColor`, the
 * floating label's `backgroundColor`, the trailing text's and the input's
 * text `color` — the node passes through unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the disabled content: on-surface @0.38). */
function layer(role: RoleName, opacity: number): Derive<StaticColor> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.menu.*` — the Menu's PUBLIC value contract, the single source
 * for the component read (`useCompTokens<MenuTokenContract>`), the
 * resolver tree (`MenuTokenTree`), the app's `md.comp.menu.*` and its
 * overrides. Never derived from `typeof MENU_TOKENS`; see the header's
 * leaf-contracts note for the per-slot classification. */
export interface MenuTokenContract {
  /** The panel's and the submenu panel's View `backgroundColor`. */
  container: AnimatedColor;
  /** The MenuDivider's View `backgroundColor`. */
  divider: AnimatedColor;
  /** Static: transcribed-not-applied (no consumer to widen for). */
  focusIndicator: StaticColor;
  item: {
    /** Static: the label Text `color` AND the selected check's Icon Canvas
     * paint. */
    label: StaticColor;
    /** Static: an Icon Canvas paint (leading/trailing icons). */
    icon: StaticColor;
    /** The trailing Text's `color` (its only consumer). */
    trailingText: AnimatedColor;
    /** Static: the `blend`/`withAlpha` hover composites and the ripple
     * ink. */
    stateLayer: {
      hover: StaticColor;
      focus: StaticColor;
      pressed: StaticColor;
    };
    selected: {
      /** Static: the row fill AND the hover/focus `blend(...)` input. */
      container: StaticColor;
      /** Static: label/icons/layer share this content color — the layer
       * rides `withAlpha`. */
      content: StaticColor;
    };
    disabled: {
      /** Static: the dim feeds the label (check Icon Canvas), the icons
       * and the trailing Text. */
      content: StaticColor;
    };
  };
  submenu: {
    /** Static: the submenu affordance's Icon Canvas paint. */
    indicator: StaticColor;
  };
  autocomplete: {
    /** The trigger's and the floating label's View/Text `backgroundColor`
     * (one slot type — TextStyle extends ViewStyle). */
    container: AnimatedColor;
    /** The trigger View's `borderColor`. */
    outline: AnimatedColor;
    /** Static: the floating Text AND the trailing expand-more Icon read
     * it (the Icon paints through the static Canvas color). */
    label: StaticColor;
    /** The Input's text `color` (the text-field input precedent). */
    input: AnimatedColor;
    /** Static: the Input's `selectionColor` channel (ColorValue-only). */
    selection: StaticColor;
    /** Static: transcribed with no consumer (the trigger's trailing Icon
     * reads `label`, not this row). */
    trailingIcon: StaticColor;
  };
}

/** `md.comp.menu.*` — the Menu's token definitions, CHECKED against the
 * contract above (a wrong or missing default is a compile error). */
export const MENU_TOKENS: ComponentDefaults<MenuTokenContract> = {
  // md.comp.menu.container.color = surface-container (androidx
  // MenuTokens.ContainerColor agrees). ANIMATED: the panel's and the
  // submenu panel's View `backgroundColor`.
  container: animatedColor("surfaceContainer"),
  // The deprecated nested divider row redirects to md.comp.divider.color =
  // outline-variant (androidx DividerTokens.Color agrees). ANIMATED: the
  // MenuDivider's View `backgroundColor`.
  divider: animatedColor("outlineVariant"),
  // md.comp.menu.focus.indicator.color = secondary — transcribed, NOT
  // applied (thickness/offset unpublished; see the header).
  focusIndicator: color("secondary"),
  item: {
    // md.comp.menu.list-item.label-text.color = on-surface.
    label: color("onSurface"),
    // leading/trailing-icon.color = on-surface-variant.
    icon: color("onSurfaceVariant"),
    // The baseline publishes no trailing-text row; the Expressive standard
    // set's menu-item.trailing-supporting-text.color is on-surface-variant.
    // ANIMATED: its only consumer is the trailing Text's `color`.
    trailingText: animatedColor("onSurfaceVariant"),
    stateLayer: {
      // (hover|focus|pressed).state-layer.color = on-surface.
      hover: color("onSurface"),
      focus: color("onSurface"),
      pressed: color("onSurface"),
    },
    selected: {
      // selected.container.color = secondary-container.
      container: color("secondaryContainer"),
      // selected.label-text.color and the selected icon rows share
      // on-secondary-container (the selected state layer also rides this
      // content color — no separate selected layer row exists).
      content: color("onSecondaryContainer"),
    },
    disabled: {
      // disabled.label-text/icon.color = on-surface @0.38 (androidx
      // ItemDisabled* agree).
      content: layer("onSurface", 0.38),
    },
  },
  submenu: {
    // md.comp.menu.cascading-menu-indicator.icon.color = on-surface-variant
    // (deprecated, applied — no replacement row exists for the baseline
    // submenu affordance).
    indicator: color("onSurfaceVariant"),
  },
  autocomplete: {
    // The exposed-dropdown field (md.comp.menu + text-field anatomy): the hub
    // publishes no menu-specific field rows, so this is the FILLED text-field
    // resting anatomy the pre-token code hard-coded — now overridable.
    // ANIMATED: the trigger's and the floating label's View/Text
    // `backgroundColor` (one slot type — TextStyle extends ViewStyle).
    container: animatedColor("surface"),
    // ANIMATED: the trigger View's `borderColor`.
    outline: animatedColor("outline"),
    // STATIC: the floating Text AND the trailing expand-more Icon read it
    // (the Icon paints through the static Canvas color).
    label: color("onSurfaceVariant"),
    // ANIMATED: the Input's text `color` (the text-field input precedent).
    input: animatedColor("onSurface"),
    // STATIC: the Input's `selectionColor` channel (the text-field caret
    // ruling — the selection channel is not an animatable slot).
    selection: color("primary"),
    // STATIC: transcribed with no consumer (the trigger's trailing Icon
    // reads `label`, not this row).
    trailingIcon: color("onSurfaceVariant"),
  },
};

/** The Menu token tree's type (what ./menu's color resolvers read) — from
 * the explicit contract, never inferred from the defaults' narrow
 * expressions. */
export type MenuTokenTree = ComponentTokenTree<MenuTokenContract>;
