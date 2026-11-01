/**
 * The Menu family's component tokens — the hub's BASELINE menu set
 * (`md.comp.menu`, 49 rows), namespace `comp.menu.*`.
 *
 * The set id `menu` is the registration key (`MENU_TOKEN_NAME`), so the
 * override addresses are `md.comp.menu.*`. Multi-word row segments camelCase
 * exactly like `list-item` → `listItem` elsewhere: `list-item` → `listItem`,
 * `label-text` → `labelText`, `trailing-supporting-text` →
 * `trailingSupportingText`, `with-leading-icon` → `withLeadingIcon`,
 * `state-layer` → `stateLayer`, `cascading-menu-indicator` →
 * `cascadingMenuIndicator`, `shadow-color` → `shadowColor`,
 * `surface-tint-layer` → `surfaceTintLayer`.
 *
 * ## Rows (the hub's table, multi-word ids camelCased)
 *
 *   container.color
 *   container.shape
 *   container.shadowColor
 *   container.elevation
 *   divider.{color,height}
 *
 *   listItem.container.height
 *   listItem.labelText.{color,font,size,lineHeight,tracking,weight,type}
 *   listItem.trailingText.{color,font,size,lineHeight,tracking,weight,type}
 *                                          (HOUSE EXTENSION — see below)
 *
 *   listItem.selected.labelText.color
 *   listItem.selected.container.color
 *   listItem.selected.withLeadingIcon.leadingIcon.color
 *   listItem.selected.withLeadingIcon.trailingIcon.color
 *
 *   listItem.withLeadingIcon.leadingIcon.{size,color}
 *   listItem.withTrailingIcon.trailingIcon.{size,color}
 *   listItem.withLeadingIcon.disabled.leadingIcon.{color,opacity}
 *   listItem.withTrailingIcon.disabled.trailingIcon.{color,opacity}
 *   listItem.disabled.labelText.{color,opacity}
 *
 *   listItem.hover.{stateLayer.{color,opacity},labelText.color}
 *   listItem.focus.{stateLayer.{color,opacity},labelText.color}
 *   listItem.pressed.{stateLayer.{color,opacity},labelText.color}
 *   listItem.withLeadingIcon.<hover|focus|pressed>.icon.color
 *   listItem.withTrailingIcon.<hover|focus|pressed>.icon.color
 *
 *   cascadingMenuIndicator.icon.{color,size}
 *   focus.indicator.{color,thickness,outline.offset}
 *
 * That is 48 of the set's 49 rows. The one row NOT in this tree is
 * `container.surface-tint-layer.color`, which the hub deprecates ("Surfaces no
 * longer use surface-tint layers for tinting, please use the desired surface
 * role directly as the container color") and the renderer never painted — it
 * is transcribed with its value in ./tokens.json `deprecated.surfaceTint`.
 *
 * ## Where the table comes from
 *
 * Transcribed from the hub `components/menus/specs.md` snapshot (2026-05-18:
 * the BASELINE `Menu (baseline)` set `md.comp.menu`, 49 rows), cross-checked
 * against androidx material3 `Menu.kt` + `MenuDefaults.kt` +
 * `tokens/MenuTokens.kt` (VERSION header v0_210). The hub wins on conflicts;
 * the deltas are recorded in ./tokens.json (`androidxDelta`):
 *
 * - **container**: `surfaceContainer` with the `level2` elevation row, the
 *   `extraSmall` shape row and `shadow` for the shadow color. androidx
 *   `MenuTokens.ContainerColor` / `ContainerElevation` / `ContainerShape`
 *   agree on all three; its `TonalElevation = Level0` (the tonal role carries
 *   the tint) is the delta.
 * - **shadow color**: `md.sys.color.shadow` is not a role of this repo's
 *   vendored system scheme (the repo-wide shadow ruling), so the default
 *   references `md.sys.color.scrim` (black — the value the elevation rows bake
 *   in) and is CONSUMED through `shadowWithColor(...)`, which re-tints the
 *   elevation row's baked shadow layers. A theme override paints.
 * - **divider**: the hub's two nested rows are deprecated with an explicit
 *   redirect ("Please use the standalone divider component token
 *   md.comp.divider.color / .thickness as a replacement"). The redirect is
 *   APPLIED, exactly like ./dialog's `withDivider.divider.*` and the drawer:
 *   `outlineVariant` at 1dp. The 8dp vertical padding and the 12dp content
 *   inset are measurements (./tokens.json §divider), not rows.
 * - **item content**: label `onSurface`; leading/trailing icons
 *   `onSurfaceVariant`; the nested rows are all annotated "Deprecated to
 *   reduce reliance on embedded component tokens. Please use standalone list
 *   component tokens instead." — still APPLIED here, because they are the only
 *   published values for the menu's own 48dp anatomy and androidx v0_210 still
 *   carries the same pairs (`ListTokens.ItemLabelTextColor` etc.). The
 *   standalone LIST defaults are not taken where the menu pins its own values
 *   (its `container.height` row is 48dp, not the list's 56dp).
 * - **state layers**: `onSurface` at the three sys interaction opacities
 *   (`md.sys.state.<state>.state-layer-opacity`, read through
 *   `md.sys.state`, never duplicated here). The selected row publishes no
 *   state-layer row in this set; it keeps the filled container's content color
 *   (`onSecondaryContainer`) as its layer, the documented engineering rule
 *   (./tokens.json `provenance.selectedStateLayer`).
 * - **selected**: container `secondaryContainer`, content
 *   `onSecondaryContainer` (the nested `selected.*` rows), applied to the
 *   label, both icon slots and the trailing check.
 * - **disabled**: `onSurface` @0.38 per CHANNEL — the label, the leading icon
 *   and the trailing icon each own a color + opacity pair (no whole-row
 *   opacity), matching androidx's `ListTokens.ItemDisabled*`.
 * - **cascading indicator**: `onSurfaceVariant` at 24dp (deprecated, applied —
 *   no replacement row exists for the baseline submenu affordance).
 * - **focus indicator**: `secondary` + the two `md.sys.state.focus-indicator.*`
 *   rows. Their numeric VALUES are published by neither snapshot (sys.json
 *   `focusIndicator` note), so the two rows default to addressable `null`s and
 *   `menuFocusIndicator(...)` draws no ring until a theme assigns them — the
 *   channel is wired, the focus state layer remains the cue meanwhile.
 * - **trailing text (HOUSE EXTENSION)**: the baseline anatomy lists a trailing
 *   text element but the set publishes no rows for it. The row therefore
 *   rides the Expressive sibling set's documented rows —
 *   `md.comp.menus.menu-item.trailing-supporting-text.*` (label-large) and
 *   `md.comp.menus.standard.menu-item.trailing-supporting-text.color`
 *   (on-surface-variant) — published here (as the toolbars' `item.labelText`
 *   precedent) so the element stays themeable instead of hard-coded.
 * - **Expressive family**: `md.comp.menus` / `.standard` / `.vibrant` is a
 *   DIFFERENT component family (grouped containers, 44dp rows, shape
 *   morphing); it is transcribed-not-applied in ./tokens.json §menus.
 * - **field forms**: the exposed-dropdown/autocomplete fields the family
 *   renders are text fields; the menu set publishes no field rows, so those
 *   colors come from the text-field family's own contract
 *   (`comp.outlinedTextField.*`, see ./index.tsx) instead of an
 *   invented `comp.menu.autocomplete.*` group.
 *
 * ## Type rows
 *
 * The hub prints `list-item.label-text.*` as five COLUMN rows plus the
 * `label-text.type` TYPOGRAPHY row that names exactly those five. Each is
 * published as its five column leaves (`font`/`size`/`lineHeight`/`tracking`/
 * `weight`, referencing `md.sys.typescale.labelLarge.<field>`) plus a `type`
 * aggregate DERIVED from exactly those columns (`textStyleFromColumns`), so a
 * column override and the aggregate can never disagree while a direct `type`
 * override still wins.
 *
 * ## Leaf contracts
 *
 * The panel/divider fills and the text `color` slots land in animatable
 * View/Text color slots (`AnimatedColor`). Icon paints (a Canvas
 * `ColorValue`), the `withAlpha`/`blend` state-layer inputs and the disabled
 * opacity pairs are `StaticColor`. `container.shape` is a
 * `md.sys.shape.corner.*` `CornerToken` resolved through `cornerRadius`;
 * `container.elevation` is an `ElevationRow` read through `boxShadow`; the
 * geometry rows are plain numbers.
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

/** One hub TYPOGRAPHY row: its `color` row plus the five columns and the
 * derived `type` aggregate. */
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

/** One interaction row's state layer (`<state>.state-layer.*`). */
export interface MenuStateLayerTokenContract {
  /** Static: the hover/focus `blend`/`withAlpha` input and the ink color. */
  readonly color: StaticColor;
  /** The sys `md.sys.state.<state>.state-layer-opacity` row. */
  readonly opacity: number;
}

/** One disabled content channel: the hub's color + opacity PAIR. */
export interface MenuDisabledContentTokenContract {
  /** Static: feeds the Text color, the icon paint and `withAlpha`. */
  readonly color: StaticColor;
  /** The hub's 0.38 (androidx agrees). */
  readonly opacity: number;
}

/** One unselected interaction row: the layer plus the label's content row. */
export interface MenuInteractionTokenContract {
  readonly stateLayer: MenuStateLayerTokenContract;
  readonly labelText: { readonly color: AnimatedColor };
}

/** One icon slot's published `{size,color}` pair (`with-*-icon.*`). */
export interface MenuIconSlotTokenContract {
  readonly size: number;
  readonly color: StaticColor;
}

/** One per-state icon content row (`with-*-icon.<state>.icon.color`). */
export interface MenuIconInteractionTokenContract {
  readonly icon: { readonly color: StaticColor };
}

/** The selected row's content rows — note the hub nests BOTH icon slots under
 * `selected.with-leading-icon` (its own spelling; kept verbatim). */
export interface MenuSelectedTokenContract {
  readonly labelText: { readonly color: AnimatedColor };
  /** Static: the row fill AND the hover/focus `blend(...)` base. */
  readonly container: { readonly color: StaticColor };
  readonly withLeadingIcon: {
    readonly leadingIcon: { readonly color: StaticColor };
    readonly trailingIcon: { readonly color: StaticColor };
  };
}

/** `md.comp.menu.*` — the Menu family's PUBLIC value contract, declared
 * BEFORE its defaults (see the header for the per-slot classification). */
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
  readonly divider: {
    /** The MenuDivider's View `backgroundColor` (the redirect target). */
    readonly color: AnimatedColor;
    readonly height: number;
  };
  readonly listItem: {
    readonly container: { readonly height: number };
    readonly labelText: MenuTypeTokenContract;
    /** HOUSE EXTENSION (see the header): the Expressive sibling set's
     * trailing-supporting-text rows. */
    readonly trailingText: MenuTypeTokenContract;
    readonly selected: MenuSelectedTokenContract;
    readonly withLeadingIcon: {
      readonly leadingIcon: MenuIconSlotTokenContract;
      readonly disabled: { readonly leadingIcon: MenuDisabledContentTokenContract };
      readonly hover: MenuIconInteractionTokenContract;
      readonly focus: MenuIconInteractionTokenContract;
      readonly pressed: MenuIconInteractionTokenContract;
    };
    readonly withTrailingIcon: {
      readonly trailingIcon: MenuIconSlotTokenContract;
      readonly disabled: { readonly trailingIcon: MenuDisabledContentTokenContract };
      readonly hover: MenuIconInteractionTokenContract;
      readonly focus: MenuIconInteractionTokenContract;
      readonly pressed: MenuIconInteractionTokenContract;
    };
    readonly hover: MenuInteractionTokenContract;
    readonly focus: MenuInteractionTokenContract;
    readonly pressed: MenuInteractionTokenContract;
    readonly disabled: { readonly labelText: MenuDisabledContentTokenContract };
  };
  readonly cascadingMenuIndicator: {
    /** Static: the submenu affordance's Icon Canvas paint. */
    readonly icon: MenuIconSlotTokenContract;
  };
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

/** The sys typescale row node of one role. The tree is typed as a Record, so
 * indexing with a contract role needs the explicit row type. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** The hub's state-row name for a sys interaction row (`hover` → `hover`). */
const STATE_KEY = { hover: "hover", focus: "focus", pressed: "pressed" } as const;

/** One interaction row: the `onSurface` content color at that state's sys
 * interaction opacity. */
function interaction(kind: keyof typeof STATE_KEY): ComponentDefaults<MenuInteractionTokenContract> {
  return {
    stateLayer: {
      color: colorRef("onSurface"),
      opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[kind]].stateLayerOpacity,
    },
    labelText: { color: animatedColorRef("onSurface") },
  };
}

/** One icon slot's per-state content row (`with-*-icon.<state>.icon.color`). */
function iconState(): ComponentDefaults<MenuIconInteractionTokenContract> {
  return { icon: { color: colorRef("onSurfaceVariant") } };
}

/** A TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus the
 * `type` aggregate derived from exactly those columns. `pick` addresses the row
 * inside the component's own token tree (`listItem.labelText`). */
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

const LIST_ITEM = (comp: ComponentTokenNode) =>
  (comp as unknown as { listItem: Record<string, TypeColumnNodes> }).listItem;
const LABEL_COLUMNS = (comp: ComponentTokenNode) => LIST_ITEM(comp).labelText;
const TRAILING_TEXT_COLUMNS = (comp: ComponentTokenNode) => LIST_ITEM(comp).trailingText;

/** md.comp.menu.list-item.label-text.type = md.sys.typescale.label-large. */
const LABEL_ROLE: TypeRole = "labelLarge";
/** md.comp.menus.menu-item.trailing-supporting-text.type = label-large (the
 * HOUSE EXTENSION's sibling-set row). */
const TRAILING_TEXT_ROLE: TypeRole = "labelLarge";

/** `md.comp.menu.*` — the Menu's token definitions, CHECKED against the public
 * contract above (a wrong or missing default is a compile error). */
export const MENU_TOKENS: ComponentDefaults<MenuTokenContract> = {
  container: {
    // md.comp.menu.container.color = surface-container (androidx
    // MenuTokens.ContainerColor agrees). ANIMATED: the panel's and the
    // submenu panel's View `backgroundColor`.
    color: animatedColorRef("surfaceContainer"),
    // md.comp.menu.container.shape = md.sys.shape.corner.extra-small.
    shape: "extraSmall",
    // md.comp.menu.container.shadow-color = md.sys.color.shadow — not a role
    // of the vendored scheme; `scrim` (black) is the recorded substitute and
    // is CONSUMED by shadowWithColor (see the header).
    shadowColor: colorRef("scrim"),
    // md.comp.menu.container.elevation = md.sys.elevation.level2.
    elevation: (md) => md.sys.elevation.level2,
  },
  // The deprecated nested divider rows, redirect applied: md.comp.divider.* =
  // outline-variant / 1dp (the header's ruling; ./divider publishes the same).
  divider: {
    color: animatedColorRef("outlineVariant"),
    height: 1,
  },
  listItem: {
    // md.comp.menu.list-item.container.height = 48dp (the menu's own
    // measurement row; NOT the standalone list's 56dp default).
    container: { height: 48 },
    // md.comp.menu.list-item.label-text.* = label-large / on-surface.
    labelText: {
      color: animatedColorRef("onSurface"),
      ...typescaleColumns(LABEL_ROLE, LABEL_COLUMNS),
    },
    // HOUSE EXTENSION: md.comp.menus.menu-item.trailing-supporting-text.*
    // (label-large) + the expressive standard set's color row.
    trailingText: {
      color: animatedColorRef("onSurfaceVariant"),
      ...typescaleColumns(TRAILING_TEXT_ROLE, TRAILING_TEXT_COLUMNS),
    },
    // md.comp.menu.list-item.selected.* = secondary-container fill,
    // on-secondary-container content (both icon slots share the row).
    selected: {
      labelText: { color: animatedColorRef("onSecondaryContainer") },
      container: { color: colorRef("secondaryContainer") },
      withLeadingIcon: {
        leadingIcon: { color: colorRef("onSecondaryContainer") },
        trailingIcon: { color: colorRef("onSecondaryContainer") },
      },
    },
    // md.comp.menu.list-item.with-leading-icon.*
    withLeadingIcon: {
      // …leading-icon.size = 24dp; .leading-icon.color = on-surface-variant.
      leadingIcon: { size: 24, color: colorRef("onSurfaceVariant") },
      // …disabled.leading-icon.{color,opacity} = on-surface @0.38.
      disabled: {
        leadingIcon: { color: colorRef("onSurface"), opacity: 0.38 },
      },
      // …hover|focus|pressed.icon.color = on-surface-variant.
      hover: iconState(),
      focus: iconState(),
      pressed: iconState(),
    },
    // md.comp.menu.list-item.with-trailing-icon.*
    withTrailingIcon: {
      // …trailing-icon.size = 24dp; .trailing-icon.color = on-surface-variant.
      trailingIcon: { size: 24, color: colorRef("onSurfaceVariant") },
      disabled: {
        trailingIcon: { color: colorRef("onSurface"), opacity: 0.38 },
      },
      hover: iconState(),
      focus: iconState(),
      pressed: iconState(),
    },
    // md.comp.menu.list-item.<hover|focus|pressed>.* — on-surface content and
    // the sys interaction opacities.
    hover: interaction("hover"),
    focus: interaction("focus"),
    pressed: interaction("pressed"),
    // md.comp.menu.list-item.disabled.label-text.{color,opacity}.
    disabled: {
      labelText: { color: colorRef("onSurface"), opacity: 0.38 },
    },
  },
  // md.comp.menu.cascading-menu-indicator.icon.{color,size} — deprecated,
  // applied (no replacement row exists for the baseline submenu affordance).
  cascadingMenuIndicator: {
    icon: { color: colorRef("onSurfaceVariant"), size: 24 },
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
