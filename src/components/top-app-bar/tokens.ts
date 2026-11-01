/**
 * The TopAppBar family's component tokens — the hub's `md.comp.app-bar` sets,
 * namespace `comp.appBar.*`.
 *
 * The hub ships the Expressive app bar as ONE common set plus three size sets:
 * "App bar - Common" (`md.comp.app-bar`, 19 rows), "App bar - Size - Small"
 * (`md.comp.app-bar.small`, 7 rows — the expressive small AND search app bar),
 * "App bar - Size - Medium Flexible" (`md.comp.app-bar.medium-flexible`, 4 rows)
 * and "App bar - Size - Large Flexible" (`md.comp.app-bar.large-flexible`,
 * 4 rows). The multi-word hub ids are camelCased exactly like
 * `carousel-item`/`outlined-segmented-button`:
 * `md.comp.app-bar` → `comp.appBar`, `medium-flexible` → `mediumFlexible`,
 * `with-subtitle` → `withSubtitle`; `TOP_APP_BAR_TOKEN_NAME` is the
 * registration key / override address.
 *
 * The legacy API's `size` prop maps onto these sets unchanged: `small` → the
 * small set, `medium` → medium-flexible, `large` → large-flexible. The BASELINE
 * `md.comp.app-bar.medium` / `.large` sets are marked "consider using the
 * flexible set instead" and stay transcribed-not-applied in ./tokens.json's
 * `deprecated.baseline` (androidx AppBarMediumTokens / AppBarLargeTokens).
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   container.{color,elevation,shape}
 *   onScroll.container.{color,elevation}
 *   title.color
 *   subtitle.color
 *   leadingIcon.color
 *   trailingIcon.color
 *   leadingSpace
 *   trailingSpace
 *   iconButtonSpace
 *   icon.size
 *   small.container.height
 *   small.title.{font,size,lineHeight,tracking,weight,type}
 *   small.subtitle.{font,size,lineHeight,tracking,weight,type}
 *   small.icon.size
 *   mediumFlexible.container.height
 *   mediumFlexible.withSubtitle.container.height
 *   mediumFlexible.title.{font,size,lineHeight,tracking,weight,type}
 *   mediumFlexible.subtitle.{font,size,lineHeight,tracking,weight,type}
 *   largeFlexible.container.height
 *   largeFlexible.withSubtitle.container.height
 *   largeFlexible.title.{font,size,lineHeight,tracking,weight,type}
 *   largeFlexible.subtitle.{font,size,lineHeight,tracking,weight,type}
 *
 * The rows NOT defined here (every one recorded in ./tokens.json):
 *
 * - the SEARCH app bar rows of the common/small sets
 *   (`search.{container.color,onScroll.container.color,label.color,
 *   leadingSpace,trailingSpace}` + `small.search.container.{height,shape}` +
 *   `small.search.labelText.font`) → `notExposed.searchAppBar`: the search app
 *   bar is its own component surface (this library's SearchBar/SearchView), and
 *   the legacy TopAppBar API has no search variant.
 * - `avatar.size` (32dp) → `notExposed.avatar`: the API has no avatar slot.
 * - the BASELINE medium/large sets → `deprecated.baseline`: the hub says
 *   "consider using the flexible set instead"; the API maps medium/large onto
 *   the flexible sets.
 * - the deprecated `md.comp.top-app-bar.*` sets → `deprecated.deprecatedSets`
 *   (their surface-tint and shadow-color rows are deprecated/bug rows).
 *
 * ## Where the tables come from
 *
 * Hub `components/app-bars/specs.md` snapshot 2026-05-18 (`md.comp.app-bar` +
 * `.small` + `.medium-flexible` + `.large-flexible`), cross-checked against
 * androidx material3 `AppBar.kt` + `tokens/AppBar{,Small,MediumFlexible,
 * LargeFlexible}Tokens.kt` (VERSION 14_0_0). The hub wins on conflicts; the
 * androidx deltas are recorded here and in ./tokens.json.
 *
 * - **container**: `surface` fill, `corner.none`, elevation `level0` at rest;
 *   `on-scroll.container.color` = `surfaceContainer` and
 *   `on-scroll.container.elevation` = `level2` once scrolled (the M3
 *   separation is the tonal fill; the level-2 row rides with it).
 * - **content**: title `onSurface`, subtitle `onSurfaceVariant`, leading icon
 *   `onSurface`, trailing icons `onSurfaceVariant`.
 * - **spacing**: the common `leading-space`/`trailing-space` 4dp and
 *   `icon-button-space` 0dp rows; the icon row is 24dp.
 * - **sizes**: small 64dp; medium-flexible 112dp (136dp with a subtitle);
 *   large-flexible 120dp (152dp with a subtitle). The small set publishes no
 *   with-subtitle height (the small bar stays 64 with a subtitle).
 * - **typography**: small title `title-large` / subtitle `label-medium`;
 *   medium-flexible title `headline-medium` / subtitle `label-large`;
 *   large-flexible title `display-small` / subtitle `title-medium`.
 * - **small.icon.size**: the hub repeats the common 24dp row with the note
 *   "Please use icon size token in the common app bar set". The set row is the
 *   leaf the chrome row reads and its default DERIVES from the common
 *   `icon.size` row, so an override at either level stays live.
 *
 * ## Type rows
 *
 * Every `*.title.font` / `*.subtitle.font` row is a TYPOGRAPHY row referencing
 * an `md.sys.typescale.<role>`. Each is published as its five COLUMN leaves
 * (`font`/`size`/`lineHeight`/`tracking`/`weight`, referencing
 * `md.sys.typescale.<role>.<field>`) plus the `type` aggregate DERIVED from
 * exactly those columns (`textStyleFromColumns`), so a column override and the
 * aggregate can never disagree while a direct `type` override still wins.
 *
 * ## Leaf contracts
 *
 * Both container fills are `StaticColor`: the rest fill is also the FIRST end
 * of the scroll-linked `interpolate({ outputRange })` string pair (a JS-sampled
 * string, not an animatable View field), and both are read through
 * `backgroundColor`. The title/subtitle leaves land only in Text `color` slots
 * (`AnimatedColor`); the slot icons paint through the Icon's Canvas color
 * (`StaticColor`). Geometry rows are plain numbers, `container.shape` is the
 * `md.sys.shape.corner.*` `CornerToken`, and the two elevation rows are
 * `ElevationRow`s (`dp` + the nsh `boxShadow` channel).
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

/** The hub's namespace `md.comp.app-bar`, camelCased. The registration key IS
 * the override address: `md.comp.appBar.*`. */
export const TOP_APP_BAR_TOKEN_NAME = "appBar";

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Text. */
export interface AppBarTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** `md.comp.app-bar.small` — the expressive small app bar (no with-subtitle
 * container-height row exists in this set). */
export interface AppBarSmallTokenContract {
  readonly container: {
    readonly height: number;
  };
  readonly title: AppBarTypeTokenContract;
  readonly subtitle: AppBarTypeTokenContract;
  /** The set's repeated icon row; its default derives from the common
   * `icon.size` row (see the header). */
  readonly icon: {
    readonly size: number;
  };
}

/** A flexible size set: medium-flexible or large-flexible (the two share the
 * with-subtitle row shape). */
export interface AppBarFlexibleTokenContract {
  readonly container: {
    readonly height: number;
  };
  readonly withSubtitle: {
    readonly container: {
      readonly height: number;
    };
  };
  readonly title: AppBarTypeTokenContract;
  readonly subtitle: AppBarTypeTokenContract;
}

/** `md.comp.appBar.*` — the app bar's PUBLIC value contract. */
export interface TopAppBarTokenContract {
  readonly container: {
    /** Static: also the first end of the scroll-linked interpolate pair. */
    readonly color: StaticColor;
    readonly elevation: ElevationRow;
    readonly shape: CornerToken;
  };
  readonly onScroll: {
    readonly container: {
      /** Static: the second end of the scroll-linked interpolate pair. */
      readonly color: StaticColor;
      readonly elevation: ElevationRow;
    };
  };
  readonly title: {
    readonly color: AnimatedColor;
  };
  readonly subtitle: {
    readonly color: AnimatedColor;
  };
  readonly leadingIcon: {
    readonly color: StaticColor;
  };
  readonly trailingIcon: {
    readonly color: StaticColor;
  };
  readonly leadingSpace: number;
  readonly trailingSpace: number;
  readonly iconButtonSpace: number;
  readonly icon: {
    readonly size: number;
  };
  readonly small: AppBarSmallTokenContract;
  readonly mediumFlexible: AppBarFlexibleTokenContract;
  readonly largeFlexible: AppBarFlexibleTokenContract;
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color reference in an ANIMATABLE slot (a Text `color`). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. The tree is typed as a Record, so
 * indexing with a runtime-or-contract role needs the explicit row type. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. `pick` addresses
 * the row inside the component's own token tree
 * (`small.title` / `mediumFlexible.subtitle` / …). */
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

/** The column-node picks: each addresses the row in the component's own
 * resolved tree, so a column override reaches the aggregate. */
const SMALL_TITLE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { small: { title: TypeColumnNodes } }).small.title;
const SMALL_SUBTITLE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { small: { subtitle: TypeColumnNodes } }).small.subtitle;
const MEDIUM_TITLE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { mediumFlexible: { title: TypeColumnNodes } }).mediumFlexible.title;
const MEDIUM_SUBTITLE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { mediumFlexible: { subtitle: TypeColumnNodes } }).mediumFlexible.subtitle;
const LARGE_TITLE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { largeFlexible: { title: TypeColumnNodes } }).largeFlexible.title;
const LARGE_SUBTITLE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { largeFlexible: { subtitle: TypeColumnNodes } }).largeFlexible.subtitle;

/** The common `icon.size` row, read from the component's own tree so the
 * small set's repeated row stays a live derivation over it. */
const commonIconSize = (comp: ComponentTokenNode) =>
  (comp as unknown as { icon: { size: TokenNode<number> } }).icon.size();

/** `md.comp.appBar.*` — the app bar's token definitions, checked against the
 * contract above. */
export const TOP_APP_BAR_TOKENS: ComponentDefaults<TopAppBarTokenContract> = {
  // md.comp.app-bar.container.{color,elevation,shape}
  container: {
    // STATIC: also the first end of the scroll-linked interpolate pair.
    color: colorRef("surface"),
    // md.sys.elevation.level0 — no shadow at rest (the tonal fill carries
    // the scrolled separation).
    elevation: (md) => md.sys.elevation.level0,
    shape: "none",
  },
  // md.comp.app-bar.on-scroll.container.{color,elevation} — the scrolled
  // tonal fill and its level-2 elevation.
  onScroll: {
    container: {
      color: colorRef("surfaceContainer"),
      elevation: (md) => md.sys.elevation.level2,
    },
  },
  // md.comp.app-bar.title.color — ANIMATED: the Text `color` slot.
  title: { color: animatedColorRef("onSurface") },
  // md.comp.app-bar.subtitle.color — ANIMATED: the Text `color` slot.
  subtitle: { color: animatedColorRef("onSurfaceVariant") },
  // The name-rendered slot icons (elements own their own colors): leading
  // navigation icon on-surface, decorative trailing actions
  // on-surface-variant. STATIC: both paint through the Icon's Canvas color.
  leadingIcon: { color: colorRef("onSurface") },
  trailingIcon: { color: colorRef("onSurfaceVariant") },
  // md.comp.app-bar.leading-space / trailing-space / icon-button-space
  leadingSpace: 4,
  trailingSpace: 4,
  iconButtonSpace: 0,
  // md.comp.app-bar.icon.size = 24dp (androidx AppBarTokens.IconSize).
  icon: { size: 24 },
  // md.comp.app-bar.small.*
  small: {
    container: { height: 64 },
    // md.comp.app-bar.small.title.font = title-large.
    title: typescaleColumns("titleLarge", SMALL_TITLE_COLUMNS),
    // md.comp.app-bar.small.subtitle.font = label-medium.
    subtitle: typescaleColumns("labelMedium", SMALL_SUBTITLE_COLUMNS),
    // md.comp.app-bar.small.icon.size — the hub repeats the common 24dp row
    // ("Please use icon size token in the common app bar set"); the chrome
    // row reads THIS leaf, its default derives from the common row.
    icon: { size: derive((md, comp) => commonIconSize(comp)) },
  },
  // md.comp.app-bar.medium-flexible.*
  mediumFlexible: {
    container: { height: 112 },
    // md.comp.app-bar.medium-flexible.with-subtitle.container.height.
    withSubtitle: { container: { height: 136 } },
    // md.comp.app-bar.medium-flexible.title.font = headline-medium.
    title: typescaleColumns("headlineMedium", MEDIUM_TITLE_COLUMNS),
    // md.comp.app-bar.medium-flexible.subtitle.font = label-large.
    subtitle: typescaleColumns("labelLarge", MEDIUM_SUBTITLE_COLUMNS),
  },
  // md.comp.app-bar.large-flexible.*
  largeFlexible: {
    container: { height: 120 },
    // md.comp.app-bar.large-flexible.with-subtitle.container.height.
    withSubtitle: { container: { height: 152 } },
    // md.comp.app-bar.large-flexible.title.font = display-small.
    title: typescaleColumns("displaySmall", LARGE_TITLE_COLUMNS),
    // md.comp.app-bar.large-flexible.subtitle.font = title-medium.
    subtitle: typescaleColumns("titleMedium", LARGE_SUBTITLE_COLUMNS),
  },
};
