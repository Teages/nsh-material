/**
 * The SearchView's component tokens — the hub's `md.comp.search-view` set
 * (36 rows), namespace `comp.searchView.*`.
 *
 * The hub ships the search family as TWO independent token sets; this file
 * owns `md.comp.search-view` ("For baseline search view and expressive search
 * when activated") — the FOCUSED-SEARCH surface, i.e. the docked / full-screen
 * layouts plus the activated header rows. `../search-bar/tokens.ts` owns
 * `md.comp.search-bar` (the unfocused entry pill), which this view embeds.
 * The set id is camelCased (`search-view` → `searchView`, `full-screen` →
 * `fullScreen`, `bar-results` → `barResults`), and `SEARCH_VIEW_TOKEN_NAME` is
 * the registration key / override address. Every row keeps the hub's OWN name.
 *
 * ## Rows (the hub's table, 36 rows)
 *
 *   container.{color,elevation}
 *   container.surface-tint-layer.color        DEPRECATED (see "Not here")
 *   contained.background.color
 *   header.supporting-text.{color,font,size,line-height,tracking,weight,type}
 *   header.input-text.{color,font,size,line-height,tracking,weight,type}
 *   header.leading-icon.color / header.trailing-icon.color
 *   divider.color
 *   docked.container.shape / docked.header.container.height
 *   full-screen.container.shape / full-screen.header.container.height
 *   leading-space / trailing-space
 *   leading-icon.leading-icon-label-space / trailing-icon.label-trailing-icon-space
 *   contained.{leading-margin,trailing-margin,icon-label.gap,
 *              docked.bar-results.gap,docked.results.shape,docked.bar.shape,
 *              full-screen.bar.container.height}
 *
 * ANDROIDX EXTENSION (recorded, not a hub row): `scrim.{color,opacity}` — the
 * docked layout's scrim. The hub token set carries NO scrim row (the
 * requirement is behavioral: "Docked opens a list below the search bar, with a
 * scrim covering main content"); androidx's `dockedDropdownScrimColor =
 * ScrimTokens.ContainerColor.copy(alpha = ContainerOpacity)` = scrim @ 0.32
 * (ScrimTokens.kt v0_117). Published like the navigation drawer's scrim so a
 * theme can retune it.
 *
 * ## Not token rows (kept in ./tokens.json)
 *
 * - `divider.thickness` — borrowed from the divider module's shared 1dp row
 *   (`md.comp.divider.thickness`, androidx `DividerTokens.Thickness`); nsh has
 *   no hairline unit, so it is 1 logical point. The search-view set publishes
 *   only `divider.color`.
 * - `docked.widthMin/widthMax/heightMin/heightMaxFraction` — the guidelines'
 *   Measurements budget (width min 360 / max 720dp; height min 240dp / max 2/3
 *   of the screen height). Design measurements, not token rows.
 * - `motion.*` — the show/hide projection follows the library's overlay
 *   precedent (the hub set has NO motion rows).
 * - `consumed.*` — the rows the embedded SearchBar owns (its container rows,
 *   icon size, action target); they are read from `comp.searchBar` by
 *   reference, never duplicated here.
 *
 * ## Where the tables come from
 *
 * Hub `components/search/specs.md` snapshot 2026-05-21 (`md.comp.search-view`,
 * 36 rows), cross-checked against androidx material3
 * `tokens/SearchViewTokens.kt` + `SearchBar.kt` (v0_210: ExpandedFullScreen /
 * ExpandedDocked surfaces). The hub wins on conflicts; deltas:
 *
 * - **container**: surface-container-high at level3 (the header bar stage and
 *   the docked panels); the full-screen surface itself casts no shadow (it
 *   fills the screen, so the row's edges are never visible).
 * - **contained background**: surface-container-low behind the bar in the
 *   contained full-screen style (the results area).
 * - **header rows**: input text on-surface, supporting text
 *   on-surface-variant, leading icon on-surface, trailing icon
 *   on-surface-variant — the view set's OWN rows (both body-large), mirroring
 *   the bar set.
 * - **divider**: outline (the divided/baseline style's bar/results separator).
 * - **shapes**: baseline docked panel `extraLarge`, contained docked results
 *   `medium`, contained docked bar `full`, full-screen surface `none`.
 * - **heights**: baseline full-screen header 72dp, baseline docked header
 *   56dp, contained full-screen bar 56dp.
 * - **spacing**: the view set's common 16dp leading/trailing spaces and 16dp
 *   icon↔label spaces; the contained 4dp icon-label gap and 12dp stage
 *   margins.
 * - **deprecated surface tint**: `container.surface-tint-layer.color` is
 *   deprecated (tonal surfaces); the container color is the applied treatment.
 *
 * ## Leaf contracts
 *
 * The stage/panel fill, the results area and the query text land in animatable
 * View/Text color slots (`AnimatedColor` — an override may supply an
 * AnimatedNode). The divider lands on View `backgroundColor` (animatable too).
 * The header icons draw on the static `Icon` paint (the trailing one also feeds
 * the action targets' `withAlpha`/ripple/ink state machinery), the placeholder
 * reads the non-animatable `placeholderTextColor`, and the scrim leaf is
 * `withAlpha`-composited at read time — all `StaticColor`. Shape rows are
 * `md.sys.shape.corner.*` tokens (or `"full"`, container-relative), elevation
 * is the whole `md.sys.elevation.level*` row, and the type rows publish the
 * five hub columns plus the `type` aggregate DERIVED from exactly those
 * columns.
 *
 * ## Published but with no independent channel
 *
 * `header.supportingText.{font,size,lineHeight,tracking,weight,type}` — the
 * header placeholder's typography. nsh's Input exposes `placeholderColor`
 * only; the placeholder inherits the input's text style, so these columns are
 * addressable but have no independent render channel (the header.inputText row
 * is the placeholder's effective type). Recorded in ./tokens.json
 * `notExposed.headerSupportingTextType`.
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

/** The hub's registration key / override address (`md.comp.searchView.*`). */
export const SEARCH_VIEW_TOKEN_NAME = "searchView";

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate. */
export interface SearchViewTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** `md.comp.searchView.*` — the SearchView's PUBLIC value contract, declared
 * BEFORE its defaults. The single source for the component read
 * (`useCompTokens<SearchViewTokenContract>`), the resolver tree
 * (`ComponentTokenTree<SearchViewTokenContract>`), the app's
 * `md.comp.searchView.*` and its overrides; the defaults below are CHECKED
 * against it, never inferred back from `typeof SEARCH_VIEW_TOKENS`. */
export interface SearchViewTokenContract {
  readonly container: {
    /** The header stage / docked panel fill → View `backgroundColor`. */
    readonly color: AnimatedColor;
    /** The whole `md.sys.elevation.level3` row (dp + boxShadow). */
    readonly elevation: ElevationRow;
  };
  /** `md.comp.search-view.divider.color` — the divided style's separator. */
  readonly divider: { readonly color: AnimatedColor };
  readonly header: {
    /** The query text — the Input's animatable Text `color`. */
    readonly inputText: SearchViewTypeTokenContract & { readonly color: AnimatedColor };
    /** Static: the query placeholder reads `placeholderColor`. */
    readonly supportingText: SearchViewTypeTokenContract & { readonly color: StaticColor };
    /** Static: the back affordance's Icon paint. */
    readonly leadingIcon: { readonly color: StaticColor };
    /** Static: the default clear Icon paint + the action targets' layers. */
    readonly trailingIcon: { readonly color: StaticColor };
  };
  /** `md.comp.search-view.leading-space` (the divided baseline rows). */
  readonly leadingSpace: number;
  /** `md.comp.search-view.trailing-space`. */
  readonly trailingSpace: number;
  /** `md.comp.search-view.leading-icon.leading-icon-label-space`. */
  readonly leadingIcon: { readonly leadingIconLabelSpace: number };
  /** `md.comp.search-view.trailing-icon.label-trailing-icon-space`. */
  readonly trailingIcon: { readonly labelTrailingIconSpace: number };
  /** `md.comp.search-view.full-screen.*` — the full-screen layout. */
  readonly fullScreen: {
    readonly container: { readonly shape: CornerToken | "full" };
    readonly header: { readonly container: { readonly height: number } };
  };
  /** `md.comp.search-view.docked.*` — the docked layout. */
  readonly docked: {
    readonly container: { readonly shape: CornerToken | "full" };
    readonly header: { readonly container: { readonly height: number } };
  };
  /** `md.comp.search-view.contained.*` — the expressive focused geometry. */
  readonly contained: {
    /** `contained.background.color` — the full-screen results area. */
    readonly background: { readonly color: AnimatedColor };
    readonly leadingMargin: number;
    readonly trailingMargin: number;
    readonly iconLabel: { readonly gap: number };
    readonly docked: {
      readonly barResults: { readonly gap: number };
      readonly results: { readonly shape: CornerToken | "full" };
      readonly bar: { readonly shape: CornerToken | "full" };
    };
    readonly fullScreen: { readonly bar: { readonly container: { readonly height: number } } };
  };
  /** ANDROIDX EXTENSION: the docked layout's scrim (the hub set has no scrim
   * row; see the header). */
  readonly scrim: {
    /** Static: composed with the opacity below via `withAlpha`. */
    readonly color: StaticColor;
    readonly opacity: number;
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

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. `pick` addresses
 * the row inside the component's own token tree. */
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

const INPUT_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { inputText: TypeColumnNodes }).inputText;
const SUPPORTING_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { supportingText: TypeColumnNodes }).supportingText;

/** `md.comp.search-view.header.input-text.font = body-large`. */
const INPUT_ROLE: TypeRole = "bodyLarge";
/** `md.comp.search-view.header.supporting-text.font = body-large`. */
const SUPPORTING_ROLE: TypeRole = "bodyLarge";

/** `md.comp.searchView.*` — the SearchView's token definitions, CHECKED
 * against the contract above. */
export const SEARCH_VIEW_TOKENS: ComponentDefaults<SearchViewTokenContract> = {
  // md.comp.search-view.container.*
  container: {
    // md.sys.color.surface-container-high (androidx ContainerColor).
    color: animatedColorRef("surfaceContainerHigh"),
    // md.sys.elevation.level3 (androidx ContainerElevation).
    elevation: (md) => md.sys.elevation.level3,
  },
  // md.comp.search-view.divider.color = md.sys.color.outline.
  divider: { color: animatedColorRef("outline") },
  // md.comp.search-view.header.* — the view set's own input-row anatomy.
  header: {
    // body-large + on-surface.
    inputText: {
      color: animatedColorRef("onSurface"),
      ...typescaleColumns(INPUT_ROLE, INPUT_COLUMNS),
    },
    // body-large + on-surface-variant (the placeholder).
    supportingText: {
      color: colorRef("onSurfaceVariant"),
      ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
    },
    // Static: the Icon paints / the actions' layer input.
    leadingIcon: { color: colorRef("onSurface") },
    trailingIcon: { color: colorRef("onSurfaceVariant") },
  },
  // md.comp.search-view.leading-space / trailing-space = 16dp.
  leadingSpace: 16,
  trailingSpace: 16,
  // md.comp.search-view.leading-icon.leading-icon-label-space = 16dp.
  leadingIcon: { leadingIconLabelSpace: 16 },
  // md.comp.search-view.trailing-icon.label-trailing-icon-space = 16dp.
  trailingIcon: { labelTrailingIconSpace: 16 },
  // md.comp.search-view.full-screen.*
  fullScreen: {
    // md.sys.shape.corner.none (androidx FullScreenContainerShape).
    container: { shape: "none" },
    // 72dp (androidx FullScreenHeaderContainerHeight).
    header: { container: { height: 72 } },
  },
  // md.comp.search-view.docked.*
  docked: {
    // md.sys.shape.corner.extra-large (androidx DockedContainerShape).
    container: { shape: "extraLarge" },
    // 56dp (androidx DockedHeaderContainerHeight).
    header: { container: { height: 56 } },
  },
  // md.comp.search-view.contained.*
  contained: {
    // contained.background.color = surface-container-low (the results area).
    background: { color: animatedColorRef("surfaceContainerLow") },
    // The focused stage margins (the bar's morph landing value).
    leadingMargin: 12,
    trailingMargin: 12,
    // contained.icon-label.gap = 4dp.
    iconLabel: { gap: 4 },
    docked: {
      // contained.docked.bar-results.gap = 2dp.
      barResults: { gap: 2 },
      // md.sys.shape.corner.medium (the dropdown).
      results: { shape: "medium" },
      // md.sys.shape.corner.full (the pill, container-relative).
      bar: { shape: "full" },
    },
    fullScreen: {
      // contained.full-screen.bar.container.height = 56dp.
      bar: { container: { height: 56 } },
    },
  },
  // ANDROIDX EXTENSION: androidx ScrimTokens — md.sys.color.scrim @ 0.32.
  scrim: {
    color: colorRef("scrim"),
    opacity: 0.32,
  },
};
