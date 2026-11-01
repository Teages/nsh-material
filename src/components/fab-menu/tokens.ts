/**
 * The FAB menu's component tokens — the hub's `md.comp.fab-menu` family,
 * namespace `comp.fabMenu.*`.
 *
 * The hub ships the menu as ONE common set (`md.comp.fab-menu`, 15 rows) plus
 * SIX color sets: three close-button sets
 * (`md.comp.fab-menu.<set>.close-button`, 15 rows each) and three list-item
 * sets (`md.comp.fab-menu.<set>-container`, 19 rows each). The namespace is
 * camelCased exactly like `nav-bar` → `navBar` (`md.comp.fab-menu` →
 * `comp.fabMenu`), and `FAB_MENU_TOKEN_NAME` is the registration key / override
 * address. Every row keeps the hub's OWN name (only hyphenated segments are
 * camelCased: `close-button` → `closeButton`, `menu-item` → `menuItem`,
 * `between-space` → `betweenSpace`, `label-text` → `labelText`,
 * `shadow-color` → `shadowColor`, `state-layer` → `stateLayer`, …).
 *
 * ## Rows (the hub's tables, row names verbatim)
 *
 *   closeButton.container.{height,width,elevation,shape}
 *   closeButton.icon.size
 *   closeButton.betweenSpace
 *   menuItem.container.{height,elevation,shape}
 *   menuItem.labelText.{font,size,lineHeight,tracking,weight,type}
 *   menuItem.icon.size
 *   menuItem.{leadingSpace,iconLabelSpace,trailingSpace,betweenSpace}
 *
 *   <primary|secondary|tertiary>.closeButton.                       (close sets)
 *       container.{color,shadowColor}
 *       icon.color
 *       hovered.{container.elevation,stateLayer.{color,opacity},icon.color}
 *       focused.{…} / pressed.{…}
 *
 *   <primaryContainer|secondaryContainer|tertiaryContainer>.listItem.  (item sets)
 *       container.{color,shadowColor}
 *       icon.color
 *       labelText.color
 *       hovered.{container.elevation,stateLayer.{color,opacity},icon.color,
 *                labelText.color}
 *       focused.{…} / pressed.{…}
 *
 *   disabled.{containerColor,contentColor}   engineering delta (see below)
 *
 * ## Where the tables come from
 *
 * Hub `components/fab-menu/specs.md` snapshot 2026-05-18 (TOKEN_TABLE: the
 * common set + the six color sets), cross-checked against androidx material3
 * `FloatingActionButtonMenu.kt` (v_11_0). The hub wins on conflicts; deltas are
 * recorded in ./tokens.json, never silently merged:
 *
 * - **plain close button vs *-container items**: "Contrasting close button and
 *   item colors" (hub overview) — the close button is the PLAIN
 *   primary/secondary/tertiary set while the items are the *-container sets.
 *   The API's `fabVariant` picks the pair (guidelines: pair the menu set with
 *   the FAB color style); `surface` has NO set of its own — it maps to the
 *   primary pair, which are also the androidx defaults
 *   (`containerColor = colorScheme.primaryContainer`).
 * - **elevation**: the REST rows are the COMMON set's whole
 *   `md.sys.elevation.level*` nodes (`closeButton.container.elevation` = L3,
 *   `menuItem.container.elevation` = L0); the color sets publish only the
 *   interaction elevations (hover L4, focus/pressed L3). Each is published as
 *   the whole `ElevationRow` (dp + the nsh `boxShadow` channel) and consumed
 *   through `boxShadow` — never a level NAME copied into the renderer.
 * - **state rule**: per-state rows repeat the enabled content color
 *   (hovered.icon.color = focused.icon.color = pressed.icon.color = the
 *   enabled content color in every set), and `icon.color` = `labelText.color`
 *   in every state; the state layer rides the content color. The per-state
 *   CONTENT rows are therefore published addressable but resolve to the same
 *   value the enabled row paints (./tokens.json `notExposed.stateContentRows`).
 * - **shadow-color**: the hub's `md.sys.color.shadow`. This repo models no
 *   `shadow` role, so the leaf references `md.sys.color.scrim` (the value the
 *   sys elevation strings bake in) and both the close button's and the list
 *   item's shadow are consumed through `shadowWithColor(boxShadow, color)` — a
 *   themed shadow color repaints the shadow instead of being a dead node
 *   (recorded delta, same ruling as ../fab/tokens.ts).
 * - **disabled** has NO rows in any hub fab-menu set and the accessibility
 *   snapshot does not cover disabled items; treatment = the md.sys.state
 *   defaults (container on-surface @0.12, content @0.38), the Button/Fab
 *   comp-set precedent. androidx renders no disabled state for menu items
 *   either (no disabled param on FloatingActionButtonMenuItem); the
 *   `itemDisabled` gating is a legacy API affordance kept for callers. The
 *   anchor additionally drops its shadow (Fab disabledElevation precedent) —
 *   an elevation rule, not a color: the item rows rest at L0 anyway, so only
 *   the anchor's shadow needs dropping (./tokens.json `behavior`).
 * - **menu-item minWidth**: androidx pins `FabMenuItemMinWidth =
 *   ListItemContainerHeight` (56dp); the hub publishes no `min-width` row, so
 *   it is NOT a token leaf — it stays an androidx-only record in
 *   ./tokens.json `androidxDelta.menuItemMinWidth` and the renderer applies it
 *   as the row floor.
 *
 * ## Animated slots (AnimatedNode-capable leaves)
 *
 * NONE — every leaf is `StaticColor` (or a plain number/`ElevationRow`): the
 * containers feed the pre-composited `blend(...)` hover/focus composites on
 * both the anchor and the item rows, the icon rows feed the Canvas-drawn icons
 * beside the label Texts, the state layers go through `withAlpha` (the Android
 * ripple color) and the ripple ink, the shadow colors feed `shadowWithColor`,
 * and the disabled pair is a `withAlpha` derivation that also feeds the
 * element-icon fade.
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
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
import type { CornerToken, ElevationLevel, RoleName, TypeRole } from "../../foundation/theme";
import { typeStyleFrom, withAlpha } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub namespace `md.comp.fab-menu` → `comp.fabMenu.*`; the registration
 * key IS the override address. */
export const FAB_MENU_TOKEN_NAME = "fabMenu";

/** The md.sys.state disabled CONTENT opacity (the same 0.38 the derived
 * `disabled.contentColor` color bakes in). Exported for the element-icon fade — an
 * element icon owns its color, so the disabled treatment reaches it as an
 * element opacity instead. */
export const FAB_MENU_DISABLED_CONTENT_OPACITY = 0.38;

/** The hub's `md.comp.fab-menu.menu-item.label-text` TYPOGRAPHY row: its five
 * columns plus the `type` aggregate DERIVED from exactly those columns. */
export interface FabMenuTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One close-button interaction row (`hovered` / `focused` / `pressed`): the
 * state's container elevation, its state layer and the state's icon color. */
export interface FabMenuCloseButtonInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow };
  readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
  readonly icon: { readonly color: StaticColor };
}

/** One `md.comp.fab-menu.<set>.close-button` color set (15 rows). */
export interface FabMenuCloseButtonColorTokenContract {
  readonly container: {
    /** Static: the View fill AND the `blend(...)` hover/focus base. */
    readonly color: StaticColor;
    /** Hub `container.shadow-color` (md.sys.color.shadow); the repo models no
     * shadow role, so the leaf references md.sys.color.scrim — the color the
     * elevation strings bake in (consumed through `shadowWithColor`). */
    readonly shadowColor: StaticColor;
  };
  /** Static: the Canvas-drawn close Icon paint. */
  readonly icon: { readonly color: StaticColor };
  readonly hovered: FabMenuCloseButtonInteractionTokenContract;
  readonly focused: FabMenuCloseButtonInteractionTokenContract;
  readonly pressed: FabMenuCloseButtonInteractionTokenContract;
}

/** One list-item interaction row — the close-button row plus the hub's
 * per-state `label-text.color`. */
export interface FabMenuListItemInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow };
  readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
  readonly icon: { readonly color: StaticColor };
  readonly labelText: { readonly color: StaticColor };
}

/** One `md.comp.fab-menu.<set>-container` list-item color set (19 rows). */
export interface FabMenuListItemColorTokenContract {
  readonly container: {
    /** Static: the row fill AND the `blend(...)` hover/focus base. */
    readonly color: StaticColor;
    /** Hub `container.shadow-color` — see `FabMenuCloseButtonColorTokenContract`. */
    readonly shadowColor: StaticColor;
  };
  /** Static: the Canvas-drawn leading Icon paint. */
  readonly icon: { readonly color: StaticColor };
  /** Static: the row label Text color. */
  readonly labelText: { readonly color: StaticColor };
  readonly hovered: FabMenuListItemInteractionTokenContract;
  readonly focused: FabMenuListItemInteractionTokenContract;
  readonly pressed: FabMenuListItemInteractionTokenContract;
}

/** `md.comp.fabMenu.*` — the FAB menu's PUBLIC value contract, declared BEFORE
 * its defaults. The single source for the component read
 * (`useCompTokens<FabMenuTokenContract>`), the resolver tree
 * (`ComponentTokenTree<FabMenuTokenContract>`), the app's `md.comp.fabMenu.*`
 * and its overrides; the defaults below are CHECKED against it, never inferred
 * back from `typeof FAB_MENU_TOKENS`. */
export interface FabMenuTokenContract {
  /** `md.comp.fab-menu.close-button.*` — the common set's close-button rows
   * (the OPEN anchor: 56×56, full-round, L3, icon 20, 8dp to the item column). */
  readonly closeButton: {
    readonly container: {
      readonly height: number;
      readonly width: number;
      /** The whole `md.sys.elevation.level3` row (dp + boxShadow). */
      readonly elevation: ElevationRow;
      /** `md.sys.shape.corner.full` — container-relative (28 at 56dp). */
      readonly shape: CornerToken | "full";
    };
    readonly icon: { readonly size: number };
    /** The gap between the item column and the anchor button (8dp). */
    readonly betweenSpace: number;
  };
  /** `md.comp.fab-menu.menu-item.*` — the common set's list-item rows (56dp
   * rows, full-round, resting FLAT at L0, icon 24, title-medium label,
   * 24/8/24 paddings, 4dp between rows). */
  readonly menuItem: {
    readonly container: {
      readonly height: number;
      /** The whole `md.sys.elevation.level0` row (a `null` boxShadow). */
      readonly elevation: ElevationRow;
      readonly shape: CornerToken | "full";
    };
    readonly labelText: FabMenuTypeTokenContract;
    readonly icon: { readonly size: number };
    readonly leadingSpace: number;
    readonly iconLabelSpace: number;
    readonly trailingSpace: number;
    /** The vertical gap between adjacent items (4dp). */
    readonly betweenSpace: number;
  };
  /** `md.comp.fab-menu.primary.close-button` — the hub's PLAIN primary set. */
  readonly primary: { readonly closeButton: FabMenuCloseButtonColorTokenContract };
  /** `md.comp.fab-menu.secondary.close-button` */
  readonly secondary: { readonly closeButton: FabMenuCloseButtonColorTokenContract };
  /** `md.comp.fab-menu.tertiary.close-button` */
  readonly tertiary: { readonly closeButton: FabMenuCloseButtonColorTokenContract };
  /** `md.comp.fab-menu.primary-container` (the list items). */
  readonly primaryContainer: { readonly listItem: FabMenuListItemColorTokenContract };
  /** `md.comp.fab-menu.secondary-container` (the list items). */
  readonly secondaryContainer: { readonly listItem: FabMenuListItemColorTokenContract };
  /** `md.comp.fab-menu.tertiary-container` (the list items). */
  readonly tertiaryContainer: { readonly listItem: FabMenuListItemColorTokenContract };
  /** No disabled rows exist in any hub set (see the header): the md.sys.state
   * defaults, shared by the anchor and the item rows. */
  readonly disabled: {
    /** DERIVATION: on-surface @0.12. */
    readonly containerColor: StaticColor;
    /** DERIVATION: on-surface @0.38 (also `FAB_MENU_DISABLED_CONTENT_OPACITY`
     * for element icons). */
    readonly contentColor: StaticColor;
  };
}

/** A reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A reference to one `md.sys.elevation.level*` row (dp + the nsh `boxShadow`
 * style channel). */
function elevationRef(level: ElevationLevel) {
  return (md: BaseTheme) => md.sys.elevation[level];
}

/** The sys typescale row node of one role (the tree is a Record, so a
 * runtime-or-contract role needs the explicit row type). */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

const MENU_LABEL_COLUMNS = (comp: ComponentTokenNode): TypeColumnNodes =>
  (comp as unknown as { menuItem: { labelText: TypeColumnNodes } }).menuItem.labelText;

/** `md.comp.fab-menu.menu-item.label-text = md.sys.typescale.title-medium`
 * (androidx `LocalTextStyle = MaterialTheme.typography.titleMedium`). */
const MENU_LABEL_ROLE: TypeRole = "titleMedium";

/** The hub's list-item TYPOGRAPHY row: the five spec COLUMNS over the sys
 * typescale row plus the `type` aggregate derived from exactly those columns
 * (a column override reaches the aggregate; a direct `type` override wins). */
function menuLabelColumns() {
  return {
    font: (md: BaseTheme) => typescaleRow(md, MENU_LABEL_ROLE).font,
    size: (md: BaseTheme) => typescaleRow(md, MENU_LABEL_ROLE).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, MENU_LABEL_ROLE).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, MENU_LABEL_ROLE).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, MENU_LABEL_ROLE).weight,
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, MENU_LABEL_ROLE), MENU_LABEL_COLUMNS(comp)),
    ),
  };
}

/** One close-button interaction row: the state's whole elevation row, its
 * state layer (`md.sys.state.<state>.state-layer-opacity`) and the state's
 * icon color — in a fab-menu set the state layer color IS the content color. */
function closeInteraction(
  content: RoleName,
  state: "hover" | "focus" | "pressed",
  level: ElevationLevel,
): ComponentDefaults<FabMenuCloseButtonInteractionTokenContract> {
  return {
    container: { elevation: elevationRef(level) },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    icon: { color: colorRef(content) },
  };
}

/** One `md.comp.fab-menu.<set>.close-button` set. `container` is the hub's
 * container ROLE, `content` the matching on-* role. The close-button sets keep
 * the hover elevation (L3 → L4) and stay L3 in focus/pressed. */
function closeButtonColorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<FabMenuCloseButtonColorTokenContract> {
  return {
    container: {
      color: colorRef(container),
      // Hub container.shadow-color = md.sys.color.shadow; scrim is the
      // recorded role substitute (see the header).
      shadowColor: colorRef("scrim"),
    },
    icon: { color: colorRef(content) },
    hovered: closeInteraction(content, "hover", "level4"),
    focused: closeInteraction(content, "focus", "level3"),
    pressed: closeInteraction(content, "pressed", "level3"),
  };
}

/** One list-item interaction row (the close row plus `label-text.color`). */
function listItemInteraction(
  content: RoleName,
  state: "hover" | "focus" | "pressed",
  level: ElevationLevel,
): ComponentDefaults<FabMenuListItemInteractionTokenContract> {
  return {
    container: { elevation: elevationRef(level) },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    icon: { color: colorRef(content) },
    labelText: { color: colorRef(content) },
  };
}

/** One `md.comp.fab-menu.<set>-container` list-item set (rows rest FLAT at the
 * common L0, lift to L4 on hover and to L3 in focus/pressed). */
function listItemColorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<FabMenuListItemColorTokenContract> {
  return {
    container: {
      color: colorRef(container),
      shadowColor: colorRef("scrim"),
    },
    icon: { color: colorRef(content) },
    labelText: { color: colorRef(content) },
    hovered: listItemInteraction(content, "hover", "level4"),
    focused: listItemInteraction(content, "focus", "level3"),
    pressed: listItemInteraction(content, "pressed", "level3"),
  };
}

/** `md.comp.fabMenu.*` — the FAB menu's token definitions, checked against the
 * contract above. */
export const FAB_MENU_TOKENS: ComponentDefaults<FabMenuTokenContract> = {
  // md.comp.fab-menu.close-button.* — the OPEN anchor (the hub's close button).
  closeButton: {
    // 56 / 56 / corner.full / icon 20.
    container: {
      height: 56,
      width: 56,
      // md.sys.elevation.level3 — the close button's rest elevation.
      elevation: elevationRef("level3"),
      shape: "full",
    },
    icon: { size: 20 },
    // The 8dp gap between the item column and the anchor.
    betweenSpace: 8,
  },
  // md.comp.fab-menu.menu-item.* — the vertical menu rows.
  menuItem: {
    // 56dp, resting FLAT (md.sys.elevation.level0), corner.full.
    container: { height: 56, elevation: elevationRef("level0"), shape: "full" },
    // title-medium, five columns + the derived aggregate.
    labelText: menuLabelColumns(),
    icon: { size: 24 },
    // 24 / 8 / 24 paddings and the 4dp between-space.
    leadingSpace: 24,
    iconLabelSpace: 8,
    trailingSpace: 24,
    betweenSpace: 4,
  },
  // md.comp.fab-menu.primary.close-button.* — the PLAIN colors (contrasting
  // against the *-container item rows below).
  primary: { closeButton: closeButtonColorway("primary", "onPrimary") },
  // md.comp.fab-menu.secondary.close-button.*
  secondary: { closeButton: closeButtonColorway("secondary", "onSecondary") },
  // md.comp.fab-menu.tertiary.close-button.*
  tertiary: { closeButton: closeButtonColorway("tertiary", "onTertiary") },
  // md.comp.fab-menu.primary-container.list-item.*
  primaryContainer: { listItem: listItemColorway("primaryContainer", "onPrimaryContainer") },
  // md.comp.fab-menu.secondary-container.list-item.*
  secondaryContainer: {
    listItem: listItemColorway("secondaryContainer", "onSecondaryContainer"),
  },
  // md.comp.fab-menu.tertiary-container.list-item.*
  tertiaryContainer: {
    listItem: listItemColorway("tertiaryContainer", "onTertiaryContainer"),
  },
  // No disabled rows exist in any hub set (see the header): md.sys.state
  // defaults, shared by the anchor and the item rows.
  disabled: {
    containerColor: derive((md) => withAlpha(md.sys.color.onSurface(), 0.12)),
    contentColor: derive((md) => withAlpha(md.sys.color.onSurface(), FAB_MENU_DISABLED_CONTENT_OPACITY)),
  },
};
