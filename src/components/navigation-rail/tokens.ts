/**
 * The Navigation rail's component tokens — the hub's six `md.comp.nav-rail.*`
 * sets, namespace `comp.navRail.*`.
 *
 * The hub ships the Expressive rail as SIX sets that compose:
 * "Nav rail - Common" (`md.comp.nav-rail`, 14 rows), "Nav rail - Collapsed"
 * (`md.comp.nav-rail.collapsed`, 7), "Nav rail - Expanded"
 * (`md.comp.nav-rail.expanded`, 11), "Nav rail item - Common"
 * (`md.comp.nav-rail.item`, 10), "Nav rail item - Vertical"
 * (`md.comp.nav-rail.item.vertical`, 6) and "Nav rail item - Horizontal"
 * (`md.comp.nav-rail.item.horizontal`, 5). The multi-word namespace is
 * camelCased exactly like `nav-bar`/`carousel-item`:
 * `md.comp.nav-rail` → `comp.navRail`, and `NAVIGATION_RAIL_TOKEN_NAME` is the
 * registration key / override address.
 *
 * The baseline set (`md.comp.navigation-rail`, 71 rows) is NOT this component:
 * the hub marks it "Not recommended. Use collapsed navigation rail." Its rows
 * stay transcribed (never applied) in ./tokens.json's `deprecated.baseline`.
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   collapsed.container.{width,elevation,shape,color}
 *   collapsed.narrow.container.width
 *   collapsed.item.verticalSpace
 *   collapsed.topSpace
 *   expanded.container.{width.minimum,width.maximum,elevation,shape,color}
 *   expanded.modal.container.{elevation,shape,color}
 *   expanded.topSpace
 *   expanded.betweenItemSpace
 *   expanded.vertical.trailingSpace            (transcribed, not applied)
 *   item.icon.size
 *   item.activeIndicator.{shape,leadingSpace,iconLabelSpace,trailingSpace}
 *   item.container.{height,shape,verticalSpace}
 *   item.short.container.height
 *   item.headerSpaceMinimum
 *   item.active.{indicator.color,labelText.color,icon.color}
 *   item.active.<hovered|focused|pressed>.stateLayer.{color,opacity}
 *   item.inactive.{labelText.color,icon.color}
 *   item.inactive.<hovered|focused|pressed>.stateLayer.color
 *   item.vertical.activeIndicator.{height,width}
 *   item.vertical.labelText.{font,size,lineHeight,tracking,weight,type}
 *   item.vertical.{iconLabelSpace,leadingSpace,trailingSpace}
 *   item.horizontal.labelText.{font,size,lineHeight,tracking,weight,type}
 *   item.horizontal.activeIndicator.height
 *   item.horizontal.fullWidth.{leadingSpace,trailingSpace}
 *   item.horizontal.iconLabelSpace
 *
 * (ANDROIDX EXTENSION) scrim.color — no hub nav-rail set publishes a scrim
 * row; androidx `ScrimDefaults` (scrim @ 0.32) is the recorded addition, the
 * same ruling as the drawer.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive navigation-rail token sets (hub
 * `components/navigation-rail/specs.md` snapshot 2026-05-18 — the six
 * `md.comp.nav-rail.*` sets; the baseline table is ./tokens.json's
 * `deprecated.baseline`), cross-checked against androidx material3
 * `NavigationRail.kt` / `WideNavigationRail.kt` and
 * `tokens/NavigationRailColorTokens.kt` /
 * `NavigationRailCollapsedTokens.kt` / `NavigationRailExpandedTokens.kt` /
 * `NavigationRailVerticalItemTokens.kt` /
 * `NavigationRailHorizontalItemTokens.kt` (v0_11_0). The hub wins on
 * conflicts; the androidx deltas are recorded in this header and in
 * ./tokens.json.
 *
 * - **containers**: collapsed and expanded standard both `surface`; the
 *   expanded MODAL configuration swaps its fill to `surfaceContainer`
 *   (androidx `ModalContainerColor = SurfaceContainer`, its token file carries
 *   a TODO for the standard rows — the hub rows apply there). Elevations are
 *   the hub's `level0` / modal `level2` rows (androidx has no standard rail
 *   elevation token; its Level0 agrees).
 * - **active content**: icon and vertical label — icon
 *   `onSecondaryContainer`, label `secondary` (androidx `ItemActiveIcon` /
 *   `ItemActiveLabelText` agree); the HORIZONTAL active label rides the
 *   indicator's content color `onSecondaryContainer` (hub color-roles figure:
 *   "Secondary (vertical), On secondary container (horizontal)"). The hub
 *   publishes NO separate horizontal label row; the resolver composes it from
 *   `item.active.icon.color`, exactly as androidx's
 *   `selectedTextColorStartIconPosition = ItemActiveIcon` does (the androidx
 *   addition recorded in ./tokens.json).
 * - **inactive content**: icon and label `onSurfaceVariant` (both sources
 *   agree).
 * - **indicator**: `secondaryContainer` (androidx `ItemActiveIndicator`
 *   agrees), `corner.full` (container-relative).
 * - **state layers**: `onSecondaryContainer` in BOTH selection states — the
 *   expressive rows. The baseline set layered inactive items with
 *   `on-surface` (deprecated; the legacy build implemented it). The hub prints
 *   each interaction row's OPACITY once, under the active selection
 *   (`item.active.<state>.state-layer.opacity`): the opacity is an
 *   interaction-state row, so BOTH selection states read it while each keeps
 *   its own color leaf. Content colors stay constant across
 *   hover/focus/pressed; the baseline set's hover/focus/pressed content
 *   darkening is deprecated and not applied.
 * - **geometry**: collapsed 96dp (narrow 80 — the API default, the
 *   pre-rebuild geometry), expanded 220–360dp, 44dp top space, 4dp collapsed
 *   item spacing, 0dp expanded between-item space; items 24dp icon, 56×32
 *   corner-full indicator (vertical) or a content-hugging 56-high pill
 *   (horizontal), 64dp / 56dp full-width rows, 6dp vertical padding, 40dp
 *   header-space-minimum.
 * - **scrim** (dismissible modal): the hub nav-rail sets define NO scrim row;
 *   androidx's `ScrimDefaults` (`md.sys.color.scrim` @ `ContainerOpacity`
 *   0.32) is applied and recorded as an androidx addition — the same ruling as
 *   the drawer.
 *
 * ## Type rows
 *
 * The hub prints `item.<vertical|horizontal>.label-text.font` as a TYPOGRAPHY
 * row (`md.sys.typescale.label-medium` / `label-large`). Each row is published
 * as its five COLUMN leaves (`font`/`size`/`lineHeight`/`tracking`/`weight`,
 * referencing `md.sys.typescale.<role>.<field>`) plus a `type` aggregate
 * DERIVED from exactly those columns (`textStyleFromColumns`), so a column
 * override and the aggregate can never disagree while a direct `type`
 * override still wins.
 *
 * ## Leaf contracts
 *
 * The three container fills and the item labels land in animatable View/Text
 * color slots (`AnimatedColor`). The item icons (a Canvas paint), the
 * `withAlpha`-composited indicator, every state-layer color and the
 * `withAlpha` scrim have static consumers (`Icon`'s `ColorValue`, `withAlpha`,
 * the ripple ink) → `StaticColor`. Geometry rows are plain numbers; `shape`
 * rows are the `md.sys.shape.corner.*` `CornerToken`s resolved through
 * `cornerRadius` (the indicator's `corner.full` is container-relative, so it
 * is the `CornerToken | "full"` union). Elevations are `ElevationRow`s, read
 * through their `boxShadow` channel.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.navRail.collapsed.{container,narrow.container,item,topSpace}
 *   md.comp.navRail.expanded.{container,modal.container,vertical,topSpace,
 *                             betweenItemSpace}
 *   md.comp.navRail.item.{icon,activeIndicator,container,short.container,
 *                         headerSpaceMinimum,vertical,horizontal}
 *   md.comp.navRail.item.<active|inactive>.<state>.stateLayer
 *   md.comp.navRail.scrim.color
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
import { typeStyleFrom, withAlpha } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub's namespace `md.comp.nav-rail`, camelCased. The registration key
 * IS the override address: `md.comp.navRail.*`. */
export const NAVIGATION_RAIL_TOKEN_NAME = "navRail";

/** The hub's label typography row: its five columns plus the `type` aggregate
 * the renderer hands the Text. */
export interface NavigationRailLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One interaction row of the ACTIVE selection: the hub prints the color AND
 * its own opacity row here. */
export interface NavigationRailStateLayerTokenContract {
  readonly stateLayer: {
    /** Static: the hover/focus `withAlpha` layers and the pressed ripple
     * input. */
    readonly color: StaticColor;
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number;
  };
}

/** One interaction row of the INACTIVE selection: the hub prints only the
 * color (the opacity rows live once, under the active selection — they are
 * interaction-state rows and both selections read them). */
export interface NavigationRailStateLayerColorTokenContract {
  readonly stateLayer: { readonly color: StaticColor };
}

/** The three interaction rows of the ACTIVE selection. */
export interface NavigationRailInteractionTokenContract {
  readonly hovered: NavigationRailStateLayerTokenContract;
  readonly focused: NavigationRailStateLayerTokenContract;
  readonly pressed: NavigationRailStateLayerTokenContract;
}

/** The three interaction rows of the INACTIVE selection (colors only). */
export interface NavigationRailInteractionColorTokenContract {
  readonly hovered: NavigationRailStateLayerColorTokenContract;
  readonly focused: NavigationRailStateLayerColorTokenContract;
  readonly pressed: NavigationRailStateLayerColorTokenContract;
}

/** One container surface (fill + its published elevation and shape rows). */
export interface NavigationRailContainerTokenContract {
  readonly color: AnimatedColor;
  readonly elevation: ElevationRow;
  readonly shape: CornerToken;
}

/** `md.comp.navRail.*` — the navigation rail's PUBLIC value contract. */
export interface NavigationRailTokenContract {
  readonly collapsed: {
    readonly container: NavigationRailContainerTokenContract & { readonly width: number };
    readonly narrow: { readonly container: { readonly width: number } };
    readonly item: { readonly verticalSpace: number };
    readonly topSpace: number;
  };
  readonly expanded: {
    readonly container: NavigationRailContainerTokenContract & {
      readonly width: { readonly minimum: number; readonly maximum: number };
    };
    readonly modal: { readonly container: NavigationRailContainerTokenContract };
    readonly topSpace: number;
    readonly betweenItemSpace: number;
    /** Hub row annotated "Token moved to nav rail item horizontal set" —
     * addressable, transcribed, NOT applied (see ./tokens.json). */
    readonly vertical: { readonly trailingSpace: number };
  };
  readonly item: {
    readonly icon: { readonly size: number };
    readonly activeIndicator: {
      /** `corner.full` is container-relative, so the pill's shape row is the
       * `CornerToken | "full"` union `cornerRadius` resolves. */
      readonly shape: CornerToken | "full";
      readonly leadingSpace: number;
      readonly iconLabelSpace: number;
      readonly trailingSpace: number;
    };
    readonly container: {
      readonly height: number;
      readonly shape: CornerToken;
      readonly verticalSpace: number;
    };
    readonly short: { readonly container: { readonly height: number } };
    readonly headerSpaceMinimum: number;
    readonly active: {
      /** Static: the unselected state composites it through `withAlpha(…, 0)`. */
      readonly indicator: { readonly color: StaticColor };
      readonly labelText: { readonly color: AnimatedColor };
      /** Static: the Icon paint (the horizontal label composition reads it). */
      readonly icon: { readonly color: StaticColor };
    } & NavigationRailInteractionTokenContract;
    readonly inactive: {
      readonly labelText: { readonly color: AnimatedColor };
      readonly icon: { readonly color: StaticColor };
    } & NavigationRailInteractionColorTokenContract;
    readonly vertical: {
      readonly activeIndicator: { readonly height: number; readonly width: number };
      readonly labelText: NavigationRailLabelTextTokenContract;
      readonly iconLabelSpace: number;
      readonly leadingSpace: number;
      readonly trailingSpace: number;
    };
    readonly horizontal: {
      readonly labelText: NavigationRailLabelTextTokenContract;
      readonly activeIndicator: { readonly height: number };
      readonly fullWidth: {
        readonly leadingSpace: number;
        readonly trailingSpace: number;
      };
      readonly iconLabelSpace: number;
    };
  };
  /** ANDROIDX EXTENSION: no hub nav-rail set publishes a scrim row (see the
   * header); the dismissible modal's fill. */
  readonly scrim: { readonly color: StaticColor };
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

/** The hub's state-row name for a sys interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: "hover", focused: "focus", pressed: "pressed" } as const;

/** One ACTIVE interaction row: the sys color ref plus its own sys opacity
 * row (the hub prints both under the active selection). */
function activeStateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef("onSecondaryContainer"),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  };
}

/** One INACTIVE interaction row: the color only — the opacity rows live once,
 * under the active selection (interaction-state scope), and both selections
 * read them. */
function inactiveStateLayer() {
  return { color: colorRef("onSecondaryContainer") };
}

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. `pick` addresses
 * the row inside the component's own token tree
 * (`item.vertical.labelText` / `item.horizontal.labelText`). */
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

/** `md.comp.nav-rail.item.vertical.label-text.font = label-medium`. */
const VERTICAL_LABEL_ROLE: TypeRole = "labelMedium";
/** `md.comp.nav-rail.item.horizontal.label-text.font = label-large`. */
const HORIZONTAL_LABEL_ROLE: TypeRole = "labelLarge";

/** `md.comp.navRail.*` — the navigation rail's token definitions, checked
 * against the contract above. */
export const NAVIGATION_RAIL_TOKENS: ComponentDefaults<NavigationRailTokenContract> = {
  // md.comp.nav-rail.collapsed.*
  collapsed: {
    container: {
      // md.comp.nav-rail.collapsed.container.width = 96dp.
      width: 96,
      // md.sys.elevation.level0 (androidx ContainerElevation agrees).
      elevation: (md) => md.sys.elevation.level0,
      // md.sys.shape.corner.none.
      shape: "none",
      // md.comp.nav-rail.collapsed.container.color = surface.
      color: animatedColorRef("surface"),
    },
    // md.comp.nav-rail.collapsed.narrow.container.width = 80dp (the API
    // default width, the pre-rebuild geometry).
    narrow: { container: { width: 80 } },
    // md.comp.nav-rail.collapsed.item.vertical-space = 4dp.
    item: { verticalSpace: 4 },
    // md.comp.nav-rail.collapsed.top-space = 44dp.
    topSpace: 44,
  },
  // md.comp.nav-rail.expanded.*
  expanded: {
    container: {
      // md.comp.nav-rail.expanded.container.width.{minimum,maximum}
      width: { minimum: 220, maximum: 360 },
      // md.sys.elevation.level0.
      elevation: (md) => md.sys.elevation.level0,
      // md.sys.shape.corner.none (standard).
      shape: "none",
      // md.comp.nav-rail.expanded.container.color = surface.
      color: animatedColorRef("surface"),
    },
    // md.comp.nav-rail.expanded.modal.container.{elevation,shape,color}
    modal: {
      container: {
        elevation: (md) => md.sys.elevation.level2,
        shape: "large",
        color: animatedColorRef("surfaceContainer"),
      },
    },
    // md.comp.nav-rail.expanded.top-space = 44dp.
    topSpace: 44,
    // md.comp.nav-rail.expanded.between-item-space = 0dp ("Token not needed
    // as value is 0dp").
    betweenItemSpace: 0,
    // md.comp.nav-rail.expanded.vertical.trailing-space = 20dp — hub
    // annotation: "Token moved to nav rail item horizontal set". Addressable,
    // transcribed, NOT applied (the horizontal item's 16/16 full-width rows
    // are the live ones); recorded in ./tokens.json notExposed.
    vertical: { trailingSpace: 20 },
  },
  item: {
    // md.comp.nav-rail.item.icon.size = 24dp (shared by both item layouts).
    icon: { size: 24 },
    // md.comp.nav-rail.item.active-indicator.*
    activeIndicator: {
      shape: "full",
      leadingSpace: 16,
      iconLabelSpace: 8,
      trailingSpace: 16,
    },
    // md.comp.nav-rail.item.container.{height,shape,vertical-space}
    container: { height: 64, shape: "none", verticalSpace: 6 },
    // md.comp.nav-rail.item.short.container.height = 56dp (the horizontal
    // item row height — the horizontal set publishes no container height).
    short: { container: { height: 56 } },
    // md.comp.nav-rail.item.header-space-minimum = 40dp (a MINIMUM; the
    // renderer uses it as the fixed header→items gap — recorded in
    // ./tokens.json).
    headerSpaceMinimum: 40,
    // md.comp.nav-rail.item.active.*
    active: {
      // The active indicator pill's fill (animatable backgroundColor); the
      // unselected state composites it at alpha 0, so it stays static here.
      indicator: { color: colorRef("secondaryContainer") },
      // The selected label's Text color (animatable).
      labelText: { color: animatedColorRef("secondary") },
      // STATIC: the Icon paint; the horizontal active label composes it.
      icon: { color: colorRef("onSecondaryContainer") },
      // The expressive rows: on-secondary-container at the three sys
      // interaction opacities.
      hovered: { stateLayer: activeStateLayer("hovered") },
      focused: { stateLayer: activeStateLayer("focused") },
      pressed: { stateLayer: activeStateLayer("pressed") },
    },
    // md.comp.nav-rail.item.inactive.* — the same on-secondary-container
    // layer color in both selection states (the baseline on-surface rows are
    // deprecated).
    inactive: {
      labelText: { color: animatedColorRef("onSurfaceVariant") },
      icon: { color: colorRef("onSurfaceVariant") },
      hovered: { stateLayer: inactiveStateLayer() },
      focused: { stateLayer: inactiveStateLayer() },
      pressed: { stateLayer: inactiveStateLayer() },
    },
    vertical: {
      // md.comp.nav-rail.item.vertical.active-indicator.{height,width}
      activeIndicator: { height: 32, width: 56 },
      // md.comp.nav-rail.item.vertical.label-text.font = label-medium.
      labelText: typescaleColumns(VERTICAL_LABEL_ROLE, VERTICAL_LABEL_COLUMNS),
      // md.comp.nav-rail.item.vertical.icon-label-space = 4dp (the hub's
      // vertical row differs from the common 8dp row).
      iconLabelSpace: 4,
      // md.comp.nav-rail.item.vertical.{leading-space,trailing-space} = 16dp
      // each — the pill's internal icon spaces (24 + 16 + 16 = the 56dp
      // published width).
      leadingSpace: 16,
      trailingSpace: 16,
    },
    horizontal: {
      // md.comp.nav-rail.item.horizontal.label-text.font = label-large.
      labelText: typescaleColumns(HORIZONTAL_LABEL_ROLE, HORIZONTAL_LABEL_COLUMNS),
      // md.comp.nav-rail.item.horizontal.active-indicator.height = 56dp.
      activeIndicator: { height: 56 },
      // md.comp.nav-rail.item.horizontal.full-width.{leading-space,
      // trailing-space} = 16dp each (the full-width row's content inset).
      fullWidth: { leadingSpace: 16, trailingSpace: 16 },
      // md.comp.nav-rail.item.horizontal.icon-label-space = 8dp — equal to
      // the common row; deriving the default from it keeps BOTH addressable
      // (a set override still wins at the set path).
      iconLabelSpace: derive(
        (md, comp) =>
          (comp as unknown as {
            item: { activeIndicator: { iconLabelSpace: TokenNode<number> } };
          }).item.activeIndicator.iconLabelSpace(),
      ),
    },
  },
  // Dismissible modal only. The hub nav-rail sets define no scrim row;
  // androidx ScrimDefaults (scrim @ 0.32) is the recorded androidx addition
  // (a `withAlpha` derivation — static, the drawer/dialog ruling).
  scrim: { color: derive((md) => withAlpha(md.sys.color.scrim(), 0.32)) },
};
