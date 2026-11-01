/**
 * The Navigation bar's component tokens — the hub's `md.comp.nav-bar` sets,
 * namespace `comp.navBar.*`.
 *
 * The hub ships the Expressive flexible bar as THREE sets that compose:
 * "Nav bar - Common" (`md.comp.nav-bar`, 23 rows), "Nav bar - Item - Vertical"
 * (`md.comp.nav-bar.item.vertical`, 5 rows) and "Nav bar - Item - Horizontal"
 * (`md.comp.nav-bar.item.horizontal`, 5 rows). The multi-word hub namespace is
 * camelCased exactly like `carousel-item`/`outlined-segmented-button`:
 * `md.comp.nav-bar` → `comp.navBar`, and `NAVIGATION_BAR_TOKEN_NAME` is the
 * registration key / override address.
 *
 * The baseline set (`md.comp.navigation-bar`, 52 rows) is NOT this component:
 * the hub marks it "not recommended" for Expressive. Its rows stay transcribed
 * (never applied) in ./tokens.json's `deprecated.baseline`.
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   container.{color,elevation,height,shape}
 *   item.icon.size
 *   item.betweenSpace
 *   item.activeIndicator.{shape,iconLabelSpace}
 *   item.active.{icon.color,labelText.color,indicator.color}
 *   item.active.<hovered|focused|pressed>.stateLayer.{color,opacity}
 *   item.inactive.{icon.color,labelText.color}
 *   item.inactive.<hovered|focused|pressed>.stateLayer.{color,opacity}
 *   item.vertical.labelText.{font,size,lineHeight,tracking,weight,type}
 *   item.vertical.activeIndicator.{height,width,iconLabelSpace}
 *   item.vertical.container.betweenSpace
 *   item.horizontal.labelText.{font,size,lineHeight,tracking,weight,type}
 *   item.horizontal.activeIndicator.{height,leadingSpace,trailingSpace,iconLabelSpace}
 *
 * (ANDROIDX EXTENSION) item.disabled.{icon,labelText}.color — no hub nav-bar
 * set publishes a disabled row (see below).
 *
 * The rows NOT defined here are recorded in ./tokens.json:
 *
 * - `container.shadow-color` references `md.sys.color.shadow` (now a real
 *   role, neutral tone 0), but the hub annotates the row as a bug ("Remove
 *   any shadows on navigation bars") → `notExposed.shadowColor` stays.
 * - the baseline set's `focus.indicator.{color,thickness,outline.offset}` rows
 *   belong to the retired baseline bar → `deprecated.baseline.focusIndicator`
 *   (the pinned sys thickness/offset values are unpublished `null` rows).
 * - the baseline set's badge rows → `deprecated.badgeRows` (badges render
 *   through `md.comp.badge.*`).
 *
 * ## Where the tables come from
 *
 * Hub `components/navigation-bar/specs.md` snapshot 2026-05-18 ("Nav bar -
 * Common" + "Nav bar - Item - Vertical" + "Nav bar - Item - Horizontal"),
 * cross-checked against androidx material3 `NavigationBar.kt` /
 * `ShortNavigationBar.kt` / `NavigationItem.kt` (v0_11_0) +
 * `tokens/NavigationBarTokens.kt` / `NavigationBarVerticalItemTokens.kt` /
 * `NavigationBarHorizontalItemTokens.kt`. The hub wins on conflicts; the
 * androidx deltas are recorded here and in ./tokens.json.
 *
 * - **container**: `surfaceContainer`, height 64dp, `corner.none`, elevation
 *   `level2`. androidx's `ShortNavigationBar` passes no elevation (level0) —
 *   the hub row is applied, the delta recorded in the JSON.
 * - **item icon**: 24dp (`item.icon.size`), shared by both item layouts; both
 *   androidx sets agree.
 * - **active indicator**: `secondaryContainer` fill, `corner.full`, 56×32 on
 *   the vertical item and 40dp tall on the horizontal item; the 4dp
 *   icon-label space is published BOTH as a common row and per set. The per-set
 *   rows are the leaves this renderer reads; their defaults derive from the
 *   common row, so overriding either level stays live.
 * - **active content**: icon `onSecondaryContainer`, label `secondary` (the
 *   flexible set's row — the baseline on-surface row is deprecated).
 * - **inactive content**: icon + label `onSurfaceVariant`.
 * - **state layers**: `onSecondaryContainer` in BOTH selection states at the
 *   three sys interaction opacities. Every state keeps its own color and
 *   opacity leaf, so a theme can retune one state of one selection.
 * - **horizontal (start-position) item**: androidx's
 *   `ShortNavigationBarItemDefaults.colors()`
 *   `selectedTextColorStartIconPosition = ItemActiveIconColor`, which androidx
 *   itself flags as a TODO. The hub publishes no per-position label row, so
 *   the label composition reads `item.active.icon.color` (androidxAddition,
 *   recorded in the JSON).
 * - **disabled**: NO disabled rows exist in any hub nav-bar set. The androidx
 *   treatment (recorded as an androidxDelta) dims the inactive CONTENT colors
 *   to `DisabledAlpha` 0.38 and keeps the indicator undimmed — modeled here as
 *   the one explicit androidx-extension row `item.disabled.content`
 *   (a `withAlpha` derivation over `onSurfaceVariant`).
 *
 * ## Type rows
 *
 * The hub prints `item.<vertical|horizontal>.label-text.font` as a TYPOGRAPHY
 * row referencing `md.sys.typescale.label-medium`. Each row is therefore
 * published as its five COLUMN leaves (`font`/`size`/`lineHeight`/`tracking`/
 * `weight`, referencing `md.sys.typescale.labelMedium.<field>`) plus the
 * `type` aggregate DERIVED from exactly those columns
 * (`textStyleFromColumns`), so a column override and the aggregate can never
 * disagree while a direct `type` override still wins.
 *
 * ## Leaf contracts
 *
 * The bar fill, the item icons (a Canvas paint), the state-layer colors and
 * the disabled content are consumed through static channels (`blend`,
 * `withAlpha`, `Icon`'s `ColorValue`, the ripple ink) → `StaticColor`. The
 * indicator pill and the labels land on animatable View/Text color slots →
 * `AnimatedColor`. Geometry rows are plain numbers; `shape` rows are the
 * `md.sys.shape.corner.*` `CornerToken`s resolved through `cornerRadius`.
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type { ComponentDefaults } from "../../foundation/component-tokens";
import type {
  BaseTheme,
  ElevationRow,
  TokenNode,
  TypescaleRow,
} from "../../foundation/material-theme";
import type { CornerToken, RoleName, TypeRole } from "../../foundation/theme";
import { typeStyleFrom, withAlpha } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub's namespace `md.comp.nav-bar`, camelCased. The registration key IS
 * the override address: `md.comp.navBar.*`. */
export const NAVIGATION_BAR_TOKEN_NAME = "navBar";

/** The hub's label typography row: its five columns plus the `type`
 * aggregate the renderer hands the Text. */
export interface NavigationBarLabelTextTokenContract {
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
export interface NavigationBarStateLayerTokenContract {
  /** Static: the hover/focus blends and the pressed ripple input. */
  readonly color: StaticColor;
  /** The sys `state.<state>.stateLayerOpacity` row. */
  readonly opacity: number;
}

/** The three interaction rows the hub prints per selection state. */
export interface NavigationBarInteractionTokenContract {
  readonly stateLayer: NavigationBarStateLayerTokenContract;
}

/** One selection state's content rows (`active` / `inactive`). */
export interface NavigationBarContentTokenContract {
  readonly icon: { readonly color: StaticColor };
  readonly labelText: { readonly color: AnimatedColor };
  readonly hovered: NavigationBarInteractionTokenContract;
  readonly focused: NavigationBarInteractionTokenContract;
  readonly pressed: NavigationBarInteractionTokenContract;
}

/** The active state additionally carries the indicator fill. */
export interface NavigationBarActiveTokenContract extends NavigationBarContentTokenContract {
  readonly indicator: { readonly color: AnimatedColor };
}

/** `md.comp.navBar.*` — the navigation bar's PUBLIC value contract. */
export interface NavigationBarTokenContract {
  readonly container: {
    /** Static: the item hover/focus layers `blend` INTO this fill. */
    readonly color: StaticColor;
    readonly elevation: ElevationRow;
    readonly height: number;
    readonly shape: CornerToken;
  };
  readonly item: {
    readonly icon: { readonly size: number };
    /** `item.between-space` — the gap between destination cells. */
    readonly betweenSpace: number;
    readonly activeIndicator: {
      /** `corner.full` is container-relative, so the pill's shape row is the
       * `CornerToken | "full"` union `cornerRadius` resolves. */
      readonly shape: CornerToken | "full";
      readonly iconLabelSpace: number;
    };
    readonly active: NavigationBarActiveTokenContract;
    readonly inactive: NavigationBarContentTokenContract;
    readonly vertical: {
      readonly labelText: NavigationBarLabelTextTokenContract;
      readonly activeIndicator: {
        readonly height: number;
        readonly width: number;
        readonly iconLabelSpace: number;
      };
      readonly container: { readonly betweenSpace: number };
    };
    readonly horizontal: {
      readonly labelText: NavigationBarLabelTextTokenContract;
      readonly activeIndicator: {
        readonly height: number;
        readonly leadingSpace: number;
        readonly trailingSpace: number;
        readonly iconLabelSpace: number;
      };
    };
    /** ANDROIDX EXTENSION: no hub disabled rows exist (see the header); the
     * two content channels the androidx pair dims. */
    readonly disabled: {
      readonly icon: { readonly color: StaticColor };
      readonly labelText: { readonly color: StaticColor };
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
 * indexing with a runtime-or-contract role needs the explicit row type. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** A reference to one system color role (the static channel's node form). */
type ColorReference = (md: BaseTheme) => TokenNode<StaticColor>;

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: "hover", focused: "focus", pressed: "pressed" } as const;

/** One interaction row: the sys color ref plus its own sys opacity row. */
function stateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef("onSecondaryContainer"),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  };
}

/** One selection state's rows: the content colors and the three interaction
 * rows. `indicator` is added by the caller when the state has one. */
function contentRows(icon: ColorReference, label: RoleName) {
  return {
    icon: { color: icon },
    labelText: { color: animatedColorRef(label) },
    hovered: { stateLayer: stateLayer("hovered") },
    focused: { stateLayer: stateLayer("focused") },
    pressed: { stateLayer: stateLayer("pressed") },
  } as const;
}

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. `pick` addresses
 * the row inside the component's own token tree (`item.vertical.labelText` /
 * `item.horizontal.labelText`). */
function typescaleColumns(
  role: TypeRole,
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
) {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, role), pick(comp))),
  };
}

const VERTICAL_LABEL_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { item: { vertical: { labelText: TypeColumnNodes } } }).item.vertical
    .labelText;
const HORIZONTAL_LABEL_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { item: { horizontal: { labelText: TypeColumnNodes } } }).item.horizontal
    .labelText;

/** Both item sets print the same label-medium row (`md.sys.typescale
 * .label-medium`), so both use the labelMedium role. */
const LABEL_ROLE: TypeRole = "labelMedium";

/** `md.comp.navBar.*` — the navigation bar's token definitions, checked
 * against the contract above. */
export const NAVIGATION_BAR_TOKENS: ComponentDefaults<NavigationBarTokenContract> = {
  // md.comp.nav-bar.container.{color,height,shape,elevation}
  container: {
    // STATIC: the item hover/focus backgrounds blend their layers INTO this
    // fill (theme stateLayerBackground semantics).
    color: colorRef("surfaceContainer"),
    // md.sys.elevation.level2 — the hub row (androidx rests at level0; the
    // delta is recorded in ./tokens.json).
    elevation: (md) => md.sys.elevation.level2,
    height: 64,
    shape: "none",
  },
  item: {
    // md.comp.nav-bar.item.icon.size = 24dp (both item layouts).
    icon: { size: 24 },
    // md.comp.nav-bar.item.between-space = 0dp (androidx spaces its cells by
    // 8dp — the hub wins, delta in ./tokens.json).
    betweenSpace: 0,
    // md.comp.nav-bar.item.active-indicator.{shape,icon-label-space}
    activeIndicator: {
      shape: "full",
      iconLabelSpace: 4,
    },
    // md.comp.nav-bar.item.active.{indicator.color, …}; the state layers are
    // on-secondary-container at the three sys opacities.
    active: {
      ...contentRows(colorRef("onSecondaryContainer"), "secondary"),
      // The active indicator pill's fill (animatable backgroundColor). It is
      // drawn for every selection state; its opacity carries the selection.
      indicator: { color: animatedColorRef("secondaryContainer") },
    },
    // md.comp.nav-bar.item.inactive.* — the same state-layer row (the
    // flexible set: both selection states layer on-secondary-container).
    inactive: contentRows(colorRef("onSurfaceVariant"), "onSurfaceVariant"),
    vertical: {
      // md.comp.nav-bar.item.vertical.label-text.font = label-medium.
      labelText: typescaleColumns(LABEL_ROLE, VERTICAL_LABEL_COLUMNS),
      // md.comp.nav-bar.item.vertical.active-indicator.*
      activeIndicator: {
        height: 32,
        width: 56,
        // The set repeats the common 4dp row; deriving the default from it
        // keeps BOTH addressable (a set override wins at the set path).
        iconLabelSpace: derive(
          (md, comp) =>
            (comp as unknown as { item: { activeIndicator: { iconLabelSpace: TokenNode<number> } } })
              .item.activeIndicator.iconLabelSpace(),
        ),
      },
      // md.comp.nav-bar.item.vertical.container.between-space = 6dp (the
      // item's top/bottom padding).
      container: { betweenSpace: 6 },
    },
    horizontal: {
      // md.comp.nav-bar.item.horizontal.label-text.font = label-medium.
      labelText: typescaleColumns(LABEL_ROLE, HORIZONTAL_LABEL_COLUMNS),
      // md.comp.nav-bar.item.horizontal.active-indicator.*
      activeIndicator: {
        height: 40,
        leadingSpace: 16,
        trailingSpace: 16,
        iconLabelSpace: derive(
          (md, comp) =>
            (comp as unknown as { item: { activeIndicator: { iconLabelSpace: TokenNode<number> } } })
              .item.activeIndicator.iconLabelSpace(),
        ),
      },
    },
    disabled: {
      // No hub disabled rows exist — androidx dims the inactive CONTENT
      // colors to 0.38 for selected and unselected items alike; the indicator
      // stays undimmed, so it has no disabled leaf. Each content channel keeps
      // its own leaf; both derivations compose in JS (`withAlpha`), so they
      // stay strings.
      icon: { color: derive((md) => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)) },
      labelText: { color: derive((md) => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)) },
    },
  },
};
