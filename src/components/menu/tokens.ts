/**
 * The Menu family's component tokens — the hub's BASELINE set
 * (`md.comp.menu`, namespace `comp.menu.*`).
 *
 * ## What this family owns now
 *
 * The baseline token table's nested `list-item.*` and `divider.*` rows are
 * deprecated by the pinned hub with explicit replacement annotations:
 *
 * - `list-item.*` → "Please use standalone list component tokens instead."
 *   The Menu renderer therefore reads the List family's own
 *   `comp.list.listItem.*` tree (`../list/tokens.ts`) for the label,
 *   both icon slots and every interaction/selected/disabled color row. The
 *   Menu keeps only its OWN baseline measurements — the 48dp row height and
 *   the 24dp icon sizes from the "Menu (baseline) measurements" table — and
 *   the transparency of an unselected row. Those are measurements, not
 *   component-token rows, and live in ./tokens.json.
 * - `divider.*` → "Please use the standalone divider component token
 *   md.comp.divider.color / .thickness as a replacement." `MenuDivider`
 *   renders the standalone `../divider` component/node, so this family ships
 *   no divider leaves; the 8dp vertical padding and 12dp inset stay
 *   measurements in ./tokens.json.
 * - `cascading-menu-indicator.icon.*` is deprecated with the same
 *   "standalone list" annotation and has no direct replacement row. The
 *   submenu affordance is a current capability: its paint now reads the
 *   List family's trailing-icon color, while its 24dp size and arrow glyph
 *   are Menu baseline measurements (./tokens.json).
 * - `container.surface-tint-layer.color` is deprecated (tonal surfaces); it
 *   is transcribed-not-applied in ./tokens.json.
 *
 * The rest of the baseline set (`container.*` and `focus.indicator.*`) is
 * current and remains published here.
 *
 * ## House projection kept explicit
 *
 * `trailingText.*` is the Menu anatomy's trailing text element. The baseline
 * set publishes no row for it; the values come from the Expressive sibling
 * set's `md.comp.menus.menu-item.trailing-supporting-text.*` rows. It is
 * published at the Menu root (`comp.menu.trailingText.*`) as a clear local
 * projection — not as a nested `list-item` row, and not as an official
 * baseline row.
 *
 * ## Leaf contracts
 *
 * The container fill lands in an animatable View `backgroundColor`; the
 * trailing text color is an animatable Text `color`. `container.shape` is a
 * `md.sys.shape.corner.*` `CornerToken`, `container.elevation` an
 * `ElevationRow`, and `focus.indicator` keeps its two addressable `null`
 * sys rows (neither pinned snapshot publishes numbers — no ring is drawn
 * until a theme assigns both).
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type {
  BaseTheme,
  ElevationRow,
  TokenNode,
  TypescaleRow,
} from "../../foundation/material-theme";
import type { CornerToken, RoleName, TypeRole } from "../../foundation/theme";
import { typeStyleFrom } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub's registration key / override address (`md.comp.menu.*`). */
export const MENU_TOKEN_NAME = "menu";

/** One TYPOGRAPHY row: its `color` row plus the five columns and the derived
 * `type` aggregate. */
export interface MenuTypeTokenContract {
  /** The Text `color` (animatable). */
  readonly color: AnimatedColor;
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** `md.comp.menu.*` — the Menu family's PUBLIC value contract, declared
 * BEFORE its defaults. */
export interface MenuTokenContract {
  readonly container: {
    /** The panel's and the submenu panel's View `backgroundColor`. */
    readonly color: AnimatedColor;
    readonly shape: CornerToken;
    /** Static: re-tints the elevation row's baked shadow layers. */
    readonly shadowColor: StaticColor;
    /** Read through its `boxShadow` channel. */
    readonly elevation: ElevationRow;
  };
  /** HOUSE PROJECTION (see the header): the Expressive sibling set's
   * trailing-supporting-text rows. */
  readonly trailingText: MenuTypeTokenContract;
  readonly focus: {
    readonly indicator: {
      /** Static: the native outline channel's color. */
      readonly color: StaticColor;
      /** `null` = no published value (sys.json focusIndicator note): no ring
       * is drawn until a theme assigns one. */
      readonly thickness: number | null;
      readonly outline: { readonly offset: number | null };
    };
  };
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color reference in an ANIMATABLE slot (a View `backgroundColor`, a Text
 * `color`). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** A TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus the
 * `type` aggregate derived from exactly those columns. `pick` addresses the row
 * inside the component's own token tree. */
function typescaleColumns(role: TypeRole, pick: (comp: ComponentTokenNode) => TypeColumnNodes) {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, role), pick(comp))),
  };
}

const TRAILING_TEXT_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { trailingText: TypeColumnNodes }).trailingText;

/** md.comp.menus.menu-item.trailing-supporting-text.type = label-large (the
 * house projection's sibling-set row). */
const TRAILING_TEXT_ROLE: TypeRole = "labelLarge";

/** `md.comp.menu.*` — the Menu's token definitions, CHECKED against the public
 * contract above. */
export const MENU_TOKENS: ComponentDefaults<MenuTokenContract> = {
  container: {
    // md.comp.menu.container.color = surface-container (androidx
    // MenuTokens.ContainerColor agrees). ANIMATED: the panel's and the
    // submenu panel's View `backgroundColor`.
    color: animatedColorRef("surfaceContainer"),
    // md.comp.menu.container.shape = md.sys.shape.corner.extra-small.
    shape: "extraSmall",
    // md.comp.menu.container.shadow-color = md.sys.color.shadow (a real role,
    // neutral tone 0) — CONSUMED by shadowWithColor (see the header).
    shadowColor: colorRef("shadow"),
    // md.comp.menu.container.elevation = md.sys.elevation.level2.
    elevation: (md) => md.sys.elevation.level2,
  },
  // HOUSE PROJECTION: md.comp.menus.menu-item.trailing-supporting-text.*
  // (label-large) + the expressive standard set's color row.
  trailingText: {
    color: animatedColorRef("onSurfaceVariant"),
    ...typescaleColumns(TRAILING_TEXT_ROLE, TRAILING_TEXT_COLUMNS),
  },
  // md.comp.menu.focus.indicator.* — the color row; the two sys rows are
  // addressable nulls (neither snapshot publishes their values; see the note
  // in foundation/tokens/sys.json).
  focus: {
    indicator: {
      color: colorRef("secondary"),
      thickness: (md) => md.sys.state.focusIndicator.thickness,
      outline: { offset: (md) => md.sys.state.focusIndicator.outerOffset },
    },
  },
};
