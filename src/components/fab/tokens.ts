/**
 * The FAB family's component tokens — the hub's two namespaces:
 *
 *   md.comp.fab.*            → `comp.fab.*`            (registration key "fab")
 *   md.comp.extended-fab.*   → `comp.extendedFab.*`    (registration key
 *                                                       "extendedFab")
 *
 * The multi-word hub namespace is camelCased exactly like `nav-bar` →
 * `navBar` / `carousel-item` → `carouselItem`.
 *
 * The hub publishes the family as SIZE sets and COLOR sets that compose:
 *
 * - `md.comp.fab` (regular 56dp), `md.comp.fab.small` (40dp, [Deprecated]),
 *   `md.comp.fab.medium` (80dp) and `md.comp.fab.large` (96dp) — four size sets
 *   (`container.{height,width,shape}` + `icon.size` each).
 * - `md.comp.fab.primary-container` / `secondary-container` / `tertiary-container`
 *   (16 rows each — the Expressive tonal color sets) and `md.comp.fab.surface`
 *   (29 rows, the baseline color set).
 * - `md.comp.extended-fab.small` / `medium` / `large` (size sets) and the
 *   SEPARATE `md.comp.extended-fab.{primary-container,secondary-container,
 *   tertiary-container}` color sets (20 rows each). There is NO
 *   `md.comp.extended-fab.surface` set in the hub.
 *
 * The API's `variant` prop predates the Expressive rename: its values
 * `primary`/`secondary`/`tertiary` mean the hub's **\*-container** color sets
 * (the hub's DEFAULT styles) and `surface` means the baseline surface set —
 * `FAB_COLOR_SET` below is the ONE mapping, also recorded in ./tokens.json
 * `apiMapping`. No fake `comp.fab.primary` set is exposed: the hub's plain
 * `md.comp.fab.{primary,secondary,tertiary}` sets (35 rows each) exist but are
 * NOT applied — their names collide with the legacy API colorway names
 * (`notExposed.plainColorStyles`).
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   container.{height,width,shape}                     md.comp.fab (regular)
 *   icon.size
 *   small.container.{height,width,shape}               md.comp.fab.small
 *   small.icon.size
 *   large.container.{height,width,shape}               md.comp.fab.large
 *   large.icon.size
 *
 *   <primaryContainer|secondaryContainer|tertiaryContainer|surface>.
 *       container.{color,shadowColor,elevation}        md.comp.fab.* color sets
 *       icon.color
 *       hovered.{container.elevation,stateLayer.{color,opacity},icon.color}
 *       focused.{container.elevation,stateLayer.{color,opacity},icon.color}
 *       pressed.{container.elevation,stateLayer.{color,opacity},icon.color}
 *       disabledContainer / disabledContent            (delta, see below)
 *   surface.focus.indicator.{color,thickness,outline.offset}   md.comp.fab.surface
 *
 *   extendedFab.<small|large>.
 *       container.{height,shape}                       md.comp.extended-fab.<size>
 *       icon.size
 *       {leadingSpace,iconLabelSpace,trailingSpace}
 *       labelText.{font,size,lineHeight,tracking,weight,type}
 *
 *   extendedFab.<primaryContainer|secondaryContainer|tertiaryContainer>.
 *       container.{color,shadowColor,elevation}        md.comp.extended-fab.*
 *       labelText.color                                color sets (20 rows)
 *       icon.color
 *       hovered.{container.elevation,stateLayer.{color,opacity},
 *                labelText.color,icon.color}
 *       focused.{…} / pressed.{…}
 *
 * The rows NOT defined here are transcribed with their values and the reason
 * in ./tokens.json: the 80dp `md.comp.fab.medium` / `md.comp.extended-fab.
 * medium` sets, the baseline `md.comp.extended-fab` set, the plain color
 * styles, the hub-deprecated lowered elevations / per-set container size rows /
 * label-large typography / deprecated focus indicators, `shadow-color`'s role
 * substitute and the `surface-tint-layer.color` row.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive FAB token sets (hub
 * `components/floating-action-button/specs.md` and
 * `components/extended-fab/specs.md`, snapshots 2026-05-18), cross-checked
 * against the vendored androidx material3 v0_14_0 token files
 * (`FloatingActionButton.kt` + `tokens/Fab*Tokens.kt` +
 * `tokens/ExtendedFab*Tokens.kt`; the snapshot carries NO
 * `FabTertiaryContainerTokens.kt` and no `ExtendedFloatingActionButton.kt`).
 * The hub wins on conflicts; every delta is recorded here and in ./tokens.json:
 *
 * - **sizes**: the regular FAB 56dp / corner large / icon 24dp; the deprecated
 *   small 40 / corner medium / 24; the large 96 / corner extra-large / 36. A
 *   LABEL uses the extended-fab SIZE sets: `extendedFab.small` (56, corner
 *   large, icon 24, 16/8/16 spaces, title-medium) for the small/medium/
 *   `extended` forms and `extendedFab.large` (96, corner extra-large, icon 36,
 *   28/16/28, headline-small) for `large`. The extended container HUGS its
 *   content (the extended size sets publish no width row).
 * - **androidx v0_14_0 deltas** (hub applied): `FabLargeTokens.IconSize` and
 *   `ExtendedFabLargeTokens.IconSize` are 32dp (hub: 36dp);
 *   `ExtendedFabLargeTokens.IconLabelSpace` is 20dp (hub: 16dp);
 *   `ExtendedFabMediumTokens.IconLabelSpace` is 16dp (hub: 12dp). The two
 *   medium token files comment out `ShapeKeyTokens.CornerLargeIncreased` (the
 *   hub's large-increased is used). Every color/elevation row agrees.
 * - **the 80dp Expressive medium FAB and the 80dp extended medium have no API
 *   slot**: the API's `medium` predates the Expressive size ladder and means
 *   the REGULAR 56dp FAB. Both 80dp sets and the baseline
 *   `md.comp.extended-fab` set (label-large, 16/12/20) are transcribed in
 *   ./tokens.json `notExposed` for the data migration.
 * - **elevation**: every color set rests at `md.sys.elevation.level3`, lifts to
 *   `level4` on HOVER and stays level 3 in focus/pressed (the FAB sets KEEP the
 *   hover elevation, unlike the button sets where the hub marked it obsolete).
 *   The level-0 disabled shadow is NOT a hub token — the Button comp-set
 *   precedent, recorded in ./tokens.json `behavior.disabledElevation`.
 * - **state layers**: `hovered`/`focused`/`pressed` each publish their own
 *   `state-layer.color` (= the set's content color) and `state-layer.opacity`
 *   (`md.sys.state.<state>.state-layer-opacity`). The pressed row IS the native
 *   ripple's color+alpha. The per-state CONTENT rows (`icon.color`, and the
 *   extended sets' `label-text.color`) are consumed by the renderer's hover/
 *   focus/pressed signals (see `fabColorSources`).
 * - **focus indicator**: only the baseline `md.comp.fab.surface` set publishes
 *   non-deprecated focus-indicator rows (`secondary` + the two
 *   `md.sys.state.focus-indicator.*` rows, whose numeric values are absent from
 *   both pinned snapshots and stay addressable `null`s — no ring by default; a
 *   theme assignment is consumed through `fabFocusIndicator`). The plain
 *   primary/secondary/tertiary sets publish them marked [Deprecated]; the
 *   \*-container and extended sets publish none.
 * - **shadow-color**: every applied color set publishes `container.shadow-color`
 *   = `md.sys.color.shadow` in the hub. This repo models no `shadow` role, so
 *   the leaf references `md.sys.color.scrim` (the value the sys elevation
 *   `boxShadow` strings bake in, black) and is consumed by the renderer through
 *   `shadowWithColor(boxShadow, shadowColor)` — a themed shadow color repaints
 *   the shadow instead of being a dead node. Recorded delta in ./tokens.json.
 * - **disabled** has NO hub token rows in any FAB or extended-fab set, and hub
 *   accessibility says "Don't disable the FAB. …". The `disabled` prop stays
 *   for API compatibility (fab-menu); `disabledContainer`/`disabledContent`
 *   are the recorded md.sys.state delta (on-surface @0.12 / @0.38).
 * - **surface + label**: the hub has no `md.comp.extended-fab.surface` set, so
 *   the labeled surface form keeps the `comp.fab.surface` colors (container,
 *   icon and — having no extended label row — its `icon.color` as the label
 *   color). Recorded delta in ./tokens.json (`apiMapping["labeled.surface"]`).
 *
 * ## Type rows
 *
 * Each extended `label-text` TYPOGRAPHY row is published as its five COLUMN
 * leaves (`font`/`size`/`lineHeight`/`tracking`/`weight`, referencing
 * `md.sys.typescale.<role>.<field>`) plus the `type` aggregate DERIVED from
 * exactly those columns (`textStyleFromColumns`), so a column override and the
 * aggregate can never disagree while a direct `type` override still wins.
 *
 * ## Leaf contracts
 *
 * Every color leaf is a `StaticColor`: the containers feed pre-composited
 * `blend(...)` hover/focus backgrounds (and the AnimatedFab's JS Canvas
 * `fillStyle`), the icon/label leaves paint through the Icon's Canvas color and
 * the label Text, the state-layer colors go through `blend`/`withAlpha` (ripple
 * ink included), the shadow colors feed `shadowWithColor`, and the disabled
 * pair is a `withAlpha` derivation. The elevation rows are `ElevationRow`s read
 * through their `boxShadow` channel; geometry rows are plain numbers; shape rows
 * are the `md.sys.shape.corner.*` `CornerToken`s resolved through
 * `cornerRadius`.
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  ComponentDefaults,
  ComponentTokenNode,
  ComponentTokenTree,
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
import type { TextStyle, ViewStyle } from "nsh";

/** The hub namespace `md.comp.fab` — the registration key / override address
 * `comp.fab.*`. */
export const FAB_SPEC_TOKEN_NAME = "fab";

/** The hub namespace `md.comp.extended-fab` → `comp.extendedFab.*`. */
export const EXTENDED_FAB_TOKEN_NAME = "extendedFab";

/** The public `size` prop's rows: the three icon-only size sets plus the
 * labeled `extended` form. */
export type FabSizeToken = "small" | "medium" | "large" | "extended";

/** The public `variant` prop's values. */
export type FabVariantToken = "primary" | "secondary" | "tertiary" | "surface";

/** The hub's color-set ids under both namespaces (`md.comp.fab.<id>` /
 * `md.comp.extended-fab.<id>`, camelCased). */
export type FabColorSetName =
  | "primaryContainer"
  | "secondaryContainer"
  | "tertiaryContainer"
  | "surface";

/** The API `variant` value → the hub set it means (the Expressive rename:
 * `primary` was renamed to `primary container`; the API name predates it). */
export const FAB_COLOR_SET: Record<FabVariantToken, FabColorSetName> = {
  primary: "primaryContainer",
  secondary: "secondaryContainer",
  tertiary: "tertiaryContainer",
  surface: "surface",
};

/** One FAB interaction row (`hovered` / `focused` / `pressed` in the
 * `md.comp.fab.*` sets): the state's container elevation, its state layer and
 * the state's icon color, each its own row. */
export interface FabSpecInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow };
  readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
  readonly icon: { readonly color: StaticColor };
}

/** The baseline surface set's focus-indicator rows. `thickness`/`offset` are
 * the sys `null` rows (neither pinned snapshot publishes a number), so a read
 * of `null` means "no ring" while a theme assignment is still consumed. */
export interface FabSpecFocusIndicatorTokenContract {
  readonly color: StaticColor;
  readonly thickness: number | null;
  readonly outline: { readonly offset: number | null };
}

/** One `md.comp.fab.<…-container|surface>` color set (16 applied rows). */
export interface FabSpecColorwayTokenContract {
  readonly container: {
    readonly color: StaticColor;
    /** Hub `container.shadow-color` (md.sys.color.shadow); the repo models no
     * shadow role, so the leaf references md.sys.color.scrim — the color the
     * elevation strings bake in. */
    readonly shadowColor: StaticColor;
    readonly elevation: ElevationRow;
  };
  /** `md.comp.fab.*.icon.color` — the Icon's Canvas paint. */
  readonly icon: { readonly color: StaticColor };
  readonly hovered: FabSpecInteractionTokenContract;
  readonly focused: FabSpecInteractionTokenContract;
  readonly pressed: FabSpecInteractionTokenContract;
  /** Delta (no hub row): on-surface @0.12 — md.sys.state default. */
  readonly disabledContainer: StaticColor;
  /** Delta (no hub row): on-surface @0.38 — md.sys.state default. */
  readonly disabledContent: StaticColor;
  /** Only the baseline surface set publishes these rows (see
   * `FabSurfaceColorwayTokenContract`). */
  readonly focus?: { readonly indicator: FabSpecFocusIndicatorTokenContract };
}

/** The baseline surface set, which additionally publishes the
 * `focus.indicator.*` rows (the \*-container sets publish none, and the plain
 * primary/secondary/tertiary sets mark theirs [Deprecated]). */
export interface FabSurfaceColorwayTokenContract extends FabSpecColorwayTokenContract {
  readonly focus: { readonly indicator: FabSpecFocusIndicatorTokenContract };
}

/** One icon-only size set's LENGTH + SHAPE rows. */
export interface FabSpecSizeTokenContract {
  readonly container: {
    readonly height: number;
    readonly width: number;
    readonly shape: CornerToken;
  };
  readonly icon: { readonly size: number };
}

/** `md.comp.fab.*` — the FAB family's public value contract. */
export interface FabSpecTokenContract {
  /** `md.comp.fab.container.*` — the REGULAR 56dp set (the API's `medium`). */
  readonly container: { height: number; width: number; shape: CornerToken };
  readonly icon: { size: number };
  /** `md.comp.fab.small.*` — the hub-deprecated 40dp set. */
  readonly small: FabSpecSizeTokenContract;
  /** `md.comp.fab.large.*` — the 96dp set. */
  readonly large: FabSpecSizeTokenContract;
  readonly primaryContainer: FabSpecColorwayTokenContract;
  readonly secondaryContainer: FabSpecColorwayTokenContract;
  readonly tertiaryContainer: FabSpecColorwayTokenContract;
  readonly surface: FabSurfaceColorwayTokenContract;
}

/** One extended `md.comp.extended-fab.*` interaction row: the state's
 * container elevation, state layer and the label/icon content colors. */
export interface ExtendedFabInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow };
  readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
  readonly labelText: { readonly color: StaticColor };
  readonly icon: { readonly color: StaticColor };
}

/** One applied `md.comp.extended-fab.<…-container>` color set (20 rows). */
export interface ExtendedFabColorwayTokenContract {
  readonly container: {
    readonly color: StaticColor;
    /** Hub `container.shadow-color` — see `FabSpecColorwayTokenContract`. */
    readonly shadowColor: StaticColor;
    readonly elevation: ElevationRow;
  };
  readonly labelText: { readonly color: StaticColor };
  readonly icon: { readonly color: StaticColor };
  readonly hovered: ExtendedFabInteractionTokenContract;
  readonly focused: ExtendedFabInteractionTokenContract;
  readonly pressed: ExtendedFabInteractionTokenContract;
}

/** The extended `label-text` TYPOGRAPHY row: five columns + the derived
 * aggregate. */
export interface ExtendedFabLabelTextTokenContract {
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One `md.comp.extended-fab.<size>.*` set. The container HUGS its content —
 * the hub publishes no width row. */
export interface ExtendedFabSizeTokenContract {
  readonly container: { readonly height: number; readonly shape: CornerToken };
  readonly icon: { readonly size: number };
  readonly leadingSpace: number;
  readonly iconLabelSpace: number;
  readonly trailingSpace: number;
  readonly labelText: ExtendedFabLabelTextTokenContract;
}

/** `md.comp.extended-fab.*` — the labeled form's public value contract (the
 * two applied SIZE sets and the three applied TONAL color sets). */
export interface ExtendedFabTokenContract {
  readonly small: ExtendedFabSizeTokenContract;
  readonly large: ExtendedFabSizeTokenContract;
  readonly primaryContainer: ExtendedFabColorwayTokenContract;
  readonly secondaryContainer: ExtendedFabColorwayTokenContract;
  readonly tertiaryContainer: ExtendedFabColorwayTokenContract;
}

/** The disabled pair every colorway shares (md.sys.state defaults; no disabled
 * rows exist in any hub FAB/extended-fab set — see the header). */
const DISABLED_CONTAINER = derive((md) => withAlpha(md.sys.color.onSurface(), 0.12));
const DISABLED_CONTENT = derive((md) => withAlpha(md.sys.color.onSurface(), 0.38));

/** A reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A reference to one `md.sys.elevation.level*` row (dp + the nsh `boxShadow`
 * style channel). */
function elevationRef(level: ElevationLevel) {
  return (md: BaseTheme) => md.sys.elevation[level];
}

/** The sys typescale row node of one role (the tree is typed as a Record, so a
 * runtime-or-contract role needs the explicit row type). */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** One extended `label-text` TYPOGRAPHY row: the five spec COLUMNS over the sys
 * typescale row plus the `type` aggregate derived from exactly those columns.
 * `pick` addresses the row inside the component's own token tree
 * (`small.labelText` / `large.labelText`). */
function labelTextColumns(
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

const SMALL_LABEL_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { small: { labelText: TypeColumnNodes } }).small.labelText;
const LARGE_LABEL_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { large: { labelText: TypeColumnNodes } }).large.labelText;

/** `md.comp.extended-fab.small.label-text = md.sys.typescale.title-medium`,
 * `md.comp.extended-fab.large.label-text = headline-small` (hub rows; the
 * vendored androidx per-size token files publish no typography). */
const SMALL_LABEL_ROLE: TypeRole = "titleMedium";
const LARGE_LABEL_ROLE: TypeRole = "headlineSmall";

/** One `md.comp.fab` interaction row: the state's elevation + state layer +
 * icon color (hub rows; the icon color equals the state layer color). */
function interaction(
  content: RoleName,
  state: "hover" | "focus" | "pressed",
  level: ElevationLevel,
): ComponentDefaults<FabSpecInteractionTokenContract> {
  return {
    container: { elevation: elevationRef(level) },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    icon: { color: colorRef(content) },
  };
}

/** One `md.comp.fab` color set. `container` is the hub's container ROLE,
 * `content` the matching on-* role — `icon.color` and every
 * `state-layer.color` are the same role in a FAB set (hub States: "the state
 * layer color is the same as the icon color"). */
function colorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<FabSpecColorwayTokenContract> {
  return {
    container: {
      color: colorRef(container),
      // Hub container.shadow-color = md.sys.color.shadow; scrim is the
      // recorded role substitute (see the header).
      shadowColor: colorRef("scrim"),
      elevation: elevationRef("level3"),
    },
    icon: { color: colorRef(content) },
    // The FAB sets keep the hover elevation (L3 → L4); focus/pressed stay L3.
    hovered: interaction(content, "hover", "level4"),
    focused: interaction(content, "focus", "level3"),
    pressed: interaction(content, "pressed", "level3"),
    disabledContainer: DISABLED_CONTAINER,
    disabledContent: DISABLED_CONTENT,
  };
}

/** The baseline surface set, which additionally publishes the focus-indicator
 * rows (see the header). */
function surfaceColorway(): ComponentDefaults<FabSurfaceColorwayTokenContract> {
  return {
    ...colorway("surfaceContainerHigh", "primary"),
    focus: {
      indicator: {
        color: colorRef("secondary"),
        thickness: (md: BaseTheme) => md.sys.state.focusIndicator.thickness,
        outline: { offset: (md: BaseTheme) => md.sys.state.focusIndicator.outerOffset },
      },
    },
  };
}

/** One `md.comp.extended-fab` interaction row (label AND icon content). */
function extendedInteraction(
  content: RoleName,
  state: "hover" | "focus" | "pressed",
  level: ElevationLevel,
): ComponentDefaults<ExtendedFabInteractionTokenContract> {
  return {
    container: { elevation: elevationRef(level) },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    labelText: { color: colorRef(content) },
    icon: { color: colorRef(content) },
  };
}

/** One applied `md.comp.extended-fab.<…-container>` color set (20 rows). */
function extendedColorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<ExtendedFabColorwayTokenContract> {
  return {
    container: {
      color: colorRef(container),
      shadowColor: colorRef("scrim"),
      elevation: elevationRef("level3"),
    },
    labelText: { color: colorRef(content) },
    icon: { color: colorRef(content) },
    hovered: extendedInteraction(content, "hover", "level4"),
    focused: extendedInteraction(content, "focus", "level3"),
    pressed: extendedInteraction(content, "pressed", "level3"),
  };
}

/** `md.comp.fab.*` — the FAB family's token definitions, checked against the
 * contract above. */
export const FAB_SPEC_TOKENS: ComponentDefaults<FabSpecTokenContract> = {
  // md.comp.fab.container.{height,width,shape} = 56dp / 56dp / corner.large.
  container: { height: 56, width: 56, shape: "large" },
  // md.comp.fab.icon.size = 24dp.
  icon: { size: 24 },
  // md.comp.fab.small.* — the hub's [Deprecated] 40dp set ("Not used in
  // expressive FABs"; kept for API compatibility).
  small: { container: { height: 40, width: 40, shape: "medium" }, icon: { size: 24 } },
  // md.comp.fab.large.container.{height,width,shape} / large.icon.size.
  large: { container: { height: 96, width: 96, shape: "extraLarge" }, icon: { size: 36 } },
  // md.comp.fab.primary-container.* — the hub's DEFAULT color style.
  primaryContainer: colorway("primaryContainer", "onPrimaryContainer"),
  // md.comp.fab.secondary-container.*
  secondaryContainer: colorway("secondaryContainer", "onSecondaryContainer"),
  // md.comp.fab.tertiary-container.*
  tertiaryContainer: colorway("tertiaryContainer", "onTertiaryContainer"),
  // md.comp.fab.surface.* — baseline style; icon.color = primary.
  surface: surfaceColorway(),
};

/** `md.comp.extended-fab.*` — the labeled form's token definitions (the two
 * applied size sets + the three applied tonal color sets). */
export const EXTENDED_FAB_TOKENS: ComponentDefaults<ExtendedFabTokenContract> = {
  // md.comp.extended-fab.small.* = 56dp, corner.large, icon 24, 16/8/16,
  // label-text title-medium.
  small: {
    container: { height: 56, shape: "large" },
    icon: { size: 24 },
    leadingSpace: 16,
    iconLabelSpace: 8,
    trailingSpace: 16,
    labelText: labelTextColumns(SMALL_LABEL_ROLE, SMALL_LABEL_COLUMNS),
  },
  // md.comp.extended-fab.large.* = 96dp, corner.extra-large, icon 36, 28/16/28,
  // label-text headline-small.
  large: {
    container: { height: 96, shape: "extraLarge" },
    icon: { size: 36 },
    leadingSpace: 28,
    iconLabelSpace: 16,
    trailingSpace: 28,
    labelText: labelTextColumns(LARGE_LABEL_ROLE, LARGE_LABEL_COLUMNS),
  },
  // md.comp.extended-fab.<primary-container|secondary-container|tertiary-container>.*
  primaryContainer: extendedColorway("primaryContainer", "onPrimaryContainer"),
  secondaryContainer: extendedColorway("secondaryContainer", "onSecondaryContainer"),
  tertiaryContainer: extendedColorway("tertiaryContainer", "onTertiaryContainer"),
};

/** The resolved geometry + label style of one rendered form — the single
 * derivation both `Fab` and the tests read. A LABELED form uses the
 * `md.comp.extended-fab` size sets (56dp `small`, 96dp `large`); an icon-only
 * form uses `md.comp.fab`'s own size sets, with `extended` collapsing to the
 * REGULAR 56dp row (androidx's baseline pair: a collapsed extended FAB is the
 * regular FAB). */
export interface FabMetrics {
  readonly height: number;
  /** `null` = the labeled container hugs its content (no width row). */
  readonly width: number | null;
  readonly iconSize: number;
  readonly shape: CornerToken;
  readonly leadingSpace: number | null;
  readonly iconLabelSpace: number | null;
  readonly trailingSpace: number | null;
  /** The extended `label-text.type` aggregate; `null` for icon-only forms. */
  readonly type: TextStyle | null;
}

/** Resolves one form's metrics through the component token trees (the
 * `listItemColors` resolver pattern: read it inside a `computed` where it must
 * be reactive). */
export function fabMetrics(
  fab: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
  size: FabSizeToken,
  labeled: boolean,
): FabMetrics {
  if (labeled) {
    const row = size === "large" ? extended.large : extended.small;
    return {
      height: row.container.height(),
      width: null,
      iconSize: row.icon.size(),
      shape: row.container.shape(),
      leadingSpace: row.leadingSpace(),
      iconLabelSpace: row.iconLabelSpace(),
      trailingSpace: row.trailingSpace(),
      type: row.labelText.type(),
    };
  }
  const row = size === "small" ? fab.small : size === "large" ? fab.large : fab;
  return {
    height: row.container.height(),
    width: row.container.width(),
    iconSize: row.icon.size(),
    shape: row.container.shape(),
    leadingSpace: null,
    iconLabelSpace: null,
    trailingSpace: null,
    type: null,
  };
}

/** One interaction row's accessors (a uniform view over the two namespaces'
 * differently-shaped state rows). */
export interface FabStateAccessors {
  readonly container: { readonly elevation: () => ElevationRow };
  readonly stateLayer: { readonly color: () => StaticColor; readonly opacity: () => number };
  readonly icon: { readonly color: () => StaticColor };
  readonly label: { readonly color: () => StaticColor };
}

/** The color accessors one rendered FAB form reads — `fabColorSources`. */
export interface FabColorAccessors {
  readonly container: {
    readonly color: () => StaticColor;
    readonly shadowColor: () => StaticColor;
    readonly elevation: () => ElevationRow;
  };
  readonly icon: { readonly color: () => StaticColor };
  readonly label: { readonly color: () => StaticColor };
  readonly hovered: FabStateAccessors;
  readonly focused: FabStateAccessors;
  readonly pressed: FabStateAccessors;
  readonly disabledContainer: () => StaticColor;
  readonly disabledContent: () => StaticColor;
  /** The baseline surface set's focus indicator (the only set publishing it). */
  readonly focus: { readonly indicator: FabFocusIndicatorAccessors };
}

/** One focus-indicator row's accessors (the values are sys `null`s unless a
 * theme assigns them). */
export interface FabFocusIndicatorAccessors {
  readonly color: () => StaticColor | undefined;
  readonly thickness: () => number | null | undefined;
  readonly outline: { readonly offset: () => number | null | undefined };
}

/**
 * The color rows one rendered form reads.
 *
 * An ICON-ONLY form reads `md.comp.fab.<set>` (the API `variant` mapped through
 * `FAB_COLOR_SET`). A LABELED form reads the SEPARATE
 * `md.comp.extended-fab.<set>` color rows (container/icon/label), so an
 * extended-set override cannot leak into the icon-only form and vice versa. The
 * hub publishes NO `md.comp.extended-fab.surface` set, so the labeled surface
 * form keeps the `comp.fab.surface` colors and its `icon.color` doubles as the
 * label color (recorded delta).
 *
 * `disabledContainer`/`disabledContent` always come from the `comp.fab.<set>`
 * tree: they are the recorded md.sys.state DELTA (no disabled rows exist in
 * either hub namespace), not a hub row of either set.
 *
 * The per-state `icon`/`label` accessors exist so the renderer's hover/focus/
 * pressed signals reach the hub's per-state content rows instead of leaving
 * them as dead leaves.
 */
export function fabColorSources(
  fab: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract> | null,
  variant: FabVariantToken,
  labeled: boolean,
): FabColorAccessors {
  const setName = FAB_COLOR_SET[variant];
  const base = fab[setName];
  // No md.comp.extended-fab.surface set exists: the labeled surface form keeps
  // the fab surface colors (recorded delta).
  const ext =
    labeled && setName !== "surface" && extended !== null ? extended[setName] : null;
  const container = ext === null ? base.container : ext.container;
  const icon = ext === null ? base.icon : ext.icon;
  const label = ext === null ? base.icon : ext.labelText;
  const state = (name: "hovered" | "focused" | "pressed"): FabStateAccessors => {
    if (ext === null) {
      const row = base[name];
      return {
        container: { elevation: () => row.container.elevation() },
        stateLayer: {
          color: () => row.stateLayer.color(),
          opacity: () => row.stateLayer.opacity(),
        },
        icon: { color: () => row.icon.color() },
        label: { color: () => row.icon.color() },
      };
    }
    const row = ext[name];
    return {
      container: { elevation: () => row.container.elevation() },
      stateLayer: {
        color: () => row.stateLayer.color(),
        opacity: () => row.stateLayer.opacity(),
      },
      icon: { color: () => row.icon.color() },
      label: { color: () => row.labelText.color() },
    };
  };
  return {
    container: {
      color: () => container.color(),
      shadowColor: () => container.shadowColor(),
      elevation: () => container.elevation(),
    },
    icon: { color: () => icon.color() },
    label: { color: () => label.color() },
    hovered: state("hovered"),
    focused: state("focused"),
    pressed: state("pressed"),
    disabledContainer: () => base.disabledContainer(),
    disabledContent: () => base.disabledContent(),
    focus: { indicator: base.focus.indicator },
  };
}

/** The focus style of the hub's `focus.indicator.*` rows: no ring while the
 * sys thickness/offset rows stay `null` (the pinned snapshots publish no
 * numbers), the assigned rows otherwise. Only the baseline `surface` colorway
 * publishes the group, so the other colorways resolve to `{}` unless a theme
 * assigns one. */
export function fabFocusIndicator(indicator: {
  readonly color: () => StaticColor | undefined;
  readonly thickness: () => number | null | undefined;
  readonly outline: { readonly offset: () => number | null | undefined };
}): ViewStyle {
  const thickness = indicator.thickness();
  const offset = indicator.outline.offset();
  if (
    thickness === null ||
    thickness === undefined ||
    offset === null ||
    offset === undefined
  ) {
    return {};
  }
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: "solid",
  };
}
