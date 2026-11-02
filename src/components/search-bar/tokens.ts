/**
 * The SearchBar's component tokens — the hub's `md.comp.search-bar` set
 * (49 rows), namespace `comp.searchBar.*`.
 *
 * The hub ships the search family as ONE component with two STYLES
 * (Contained / Divided) but TWO independent token SETS; this file owns
 * `md.comp.search-bar` ("For baseline search bar and expressive search") and
 * `../search-view/tokens.ts` owns `md.comp.search-view` (the activated
 * surface). The set id is camelCased exactly like `nav-bar` → `navBar`:
 * `md.comp.search-bar` → `comp.searchBar`, and `SEARCH_BAR_TOKEN_NAME` is the
 * registration key / override address. Every row keeps the hub's OWN name
 * (only the hyphenated segments are camelCased: `leading-icon` →
 * `leadingIcon`, `state-layer` → `stateLayer`, `supporting-text` →
 * `supportingText`, `input-text` → `inputText`, `no-actions` → `noActions`,
 * `icon-label` → `iconLabel`, `trailing-actions` → `trailingActions`,
 * `leading-icon-label-space` → `leadingIconLabelSpace`, …).
 *
 * ## Rows (the hub's table, 49 rows)
 *
 *   container.{color,elevation,height,shape}
 *   container.surface-tint-layer.color            DEPRECATED (see "Not here")
 *   hover.{state-layer.color,state-layer.opacity,supporting-text.color}
 *   pressed.{state-layer.color,state-layer.opacity,supporting-text.color}
 *   focus.indicator.{color,thickness,outline.offset}
 *   leading-icon.{color,leading-icon-label-space}
 *   trailing-icon.{color,label-trailing-icon-space}
 *   icon.size
 *   avatar.{size,shape}
 *   supporting-text.{color,font,size,line-height,tracking,weight,type}
 *   input-text.{color,font,size,line-height,tracking,weight,type}
 *   leading-space / trailing-space
 *   contained.{leading-margin,trailing-margin,leading-space,trailing-space,
 *              no-actions.leading-space,no-actions.trailing-space,
 *              icon-label.gap,avatar.target-size,trailing-actions.gap,
 *              trailing-actions.leading-space,
 *              trailing-actions.trailing-space,motion.spring}
 *
 * `container.surface-tint-layer.color` is DEPRECATED by the hub ("Surfaces no
 * longer use surface-tint layers for tinting, please use the desired surface
 * role directly as the container color"). It has no applied consumer and is
 * recorded in the JSON source notes, never published here.
 *
 * ## Not component rows (kept in ./tokens.json)
 *
 * - `focus.marginMorph.{unfocused,focused}` — the guidelines' Anatomy /
 *   Measurements pair (24dp unfocused, 12dp focused). The FOCUSED number is
 *   the `md.comp.search-view.contained.leading-margin` row (the view set owns
 *   the activated surface: "The search view set contains all other tokens when
 *   interacting with search"); the bar set is "only … the unfocused search
 *   bar". It stays a recorded measurement in the JSON — duplicating the view
 *   row into this set would break the single-source rule, and reading the view
 *   token here would create a family cycle (search-view already embeds this
 *   component).
 * - `baseline.actionTarget.size` — the 48dp action target. The hub is silent
 *   for the divided style; the sys a11y minimum (`md.sys.state` minimum touch
 *   target, androidx `InteractiveComponentSize`) is the source. Engineering
 *   measurement, recorded in the JSON.
 * - The motion PROJECTION note (the spring row is a token here; the
 *   LayoutAnimation projection is nsh engineering).
 *
 * ## Where the tables come from
 *
 * Hub `components/search/specs.md` snapshot 2026-05-21 (`md.comp.search-bar`,
 * 49 rows), cross-checked against androidx material3 `SearchBar.kt` +
 * `tokens/SearchBarTokens.kt` (v0_210). The hub wins on conflicts; deltas:
 *
 * - **container**: surface-container-high, level3, 56dp, `corner.full` — the
 *   ONE elevation row for the enabled bar (androidx `ContainerElevation` =
 *   Level3), so the legacy `hint` prop has no row to switch.
 * - **leading icon**: on-surface (the legacy build drew on-surface-variant;
 *   hub + androidx agree on on-surface).
 * - **trailing icon / supporting text**: on-surface-variant; input text
 *   on-surface; both body-large (the five hub columns + the derived `type`).
 * - **state layers**: on-surface at the sys rates. The BAR is not a press
 *   target (it hosts a live input), so the pressed rows render on its
 *   interactive CHILDREN; per the sys state-layer rule the children's layer
 *   uses their CONTENT color (on-surface-variant) — recorded in ./tokens.json
 *   `pressed.applied`. The OPACITY rows are consumed (the actions' ripple /
 *   hover / focus layers).
 * - **focus indicator**: secondary + the two sys rows, whose numeric values
 *   are absent from both snapshots (`null` here). The renderer draws a ring
 *   only when a theme assigns them (`searchBarFocusIndicator`), so the
 *   defaults render exactly as before; the platform input carries the focus
 *   expression.
 * - **avatar**: 30dp, `corner.full`, contained target 48dp.
 * - **spacing**: the baseline 16dp rows vs the contained 4dp-from-target rows
 *   (with the 16dp no-actions pair and the 0dp trailing-actions gap).
 * - **motion**: `contained.motion.spring` = `md.sys.motion.spring.fast
 *   .spatial` — published as the whole sys row (stiffness + damping fraction),
 *   resolved live, and projected by the renderer onto ONE LayoutAnimation
 *   config (damping + the ±2% settle duration).
 *
 * ## Leaf contracts
 *
 * `inputText.color` is the only ANIMATED leaf — its consumer is the Input's
 * Text `color` (`AnimatedColor`; an override may supply an AnimatedNode).
 * Everything else is static: `container.color` feeds the View fill AND the
 * hover `blend(...)` input; the icons draw on the Canvas paint; the state
 * layers feed `withAlpha` / ripple / ink; the placeholder reads the
 * non-animatable `placeholderTextColor`; the focus indicator feeds an outline.
 * `shape` rows are `md.sys.shape.corner.*` tokens (or `"full"`, which
 * `cornerRadius` resolves against the container height); `elevation` is the
 * whole `md.sys.elevation.level*` row (dp + nsh boxShadow); lengths/opacities
 * are plain numbers; the type rows publish the five columns plus the `type`
 * aggregate DERIVED from exactly those columns.
 *
 * ## Published but with no independent channel
 *
 * - `pressed.supportingText.color` repeats the enabled on-surface-variant row
 *   (androidx agrees: the hint never re-colors) and has NO consumer: the bar
 *   root is not pressable (it hosts a live input), so no bar-level press can
 *   pick a pressed row (./tokens.json `notExposed.pressedSupportingText`). The
 *   HOVER sibling IS consumed — the bar's hover edges drive the placeholder's
 *   `placeholderColor` through `searchBarPlaceholderColor`.
 * - `supportingText.{font,size,lineHeight,tracking,weight,type}` — the
 *   placeholder's typography. nsh's Input exposes `placeholderColor` only;
 *   the placeholder inherits the input's text style, so these columns are
 *   addressable but have no independent render channel (the input-text row is
 *   the placeholder's effective type). Recorded in ./tokens.json
 *   `notExposed.supportingTextType`.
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
import type { CornerToken, RoleName, SpringSpec, TypeRole } from "../../foundation/theme";
import { typeStyleFrom } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub's registration key / override address (`md.comp.searchBar.*`). */
export const SEARCH_BAR_TOKEN_NAME = "searchBar";

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Input. */
export interface SearchBarTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One interaction row (`hover.*` / `pressed.*`): its state layer plus the
 * supporting-text row the hub repeats for that state. */
export interface SearchBarInteractionTokenContract {
  readonly stateLayer: {
    /** Static: the hover `blend(...)` / ripple / ink input. */
    readonly color: StaticColor;
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number;
  };
  /** Static: the placeholder is not animatable. */
  readonly supportingText: { readonly color: StaticColor };
}

/** The hub's `focus.indicator.*` ring. `null` thickness/offset = the
 * unpublished sys rows (no ring by default; a theme assignment is consumed
 * through `searchBarFocusIndicator`). */
export interface SearchBarFocusIndicatorTokenContract {
  /** Static: the outline color. */
  readonly color: StaticColor;
  readonly thickness: number | null;
  readonly outline: { readonly offset: number | null };
}

/** `md.comp.searchBar.*` — the SearchBar's PUBLIC value contract, declared
 * BEFORE its defaults. The single source for the component read
 * (`useCompTokens<SearchBarTokenContract>`), the resolver tree
 * (`ComponentTokenTree<SearchBarTokenContract>`), the app's
 * `md.comp.searchBar.*` and its overrides; the defaults below are CHECKED
 * against it, never inferred back from `typeof SEARCH_BAR_TOKENS`. */
export interface SearchBarTokenContract {
  readonly container: {
    /** Static: the View fill AND the hover `blend(...)` base. */
    readonly color: StaticColor;
    /** The whole `md.sys.elevation.level3` row (dp + boxShadow). */
    readonly elevation: ElevationRow;
    readonly height: number;
    /** `md.sys.shape.corner.full` — container-relative (28 at 56dp). */
    readonly shape: CornerToken | "full";
  };
  readonly hover: SearchBarInteractionTokenContract;
  readonly pressed: SearchBarInteractionTokenContract;
  readonly focus: { readonly indicator: SearchBarFocusIndicatorTokenContract };
  readonly leadingIcon: {
    /** Static: the Canvas-drawn Icon paint. */
    readonly color: StaticColor;
    /** The baseline `leading-icon-label-space` row (16dp). */
    readonly leadingIconLabelSpace: number;
  };
  readonly trailingIcon: {
    /** Static: the Icon paint AND the actions' ripple / ink layers. */
    readonly color: StaticColor;
    /** The baseline `label-trailing-icon-space` row (16dp). */
    readonly labelTrailingIconSpace: number;
  };
  readonly icon: { readonly size: number };
  readonly avatar: {
    readonly size: number;
    readonly shape: CornerToken | "full";
  };
  readonly supportingText: SearchBarTypeTokenContract & {
    /** Static: the query placeholder (`placeholderTextColor`). */
    readonly color: StaticColor;
  };
  readonly inputText: SearchBarTypeTokenContract & {
    /** The query text — the Input's animatable Text `color`. */
    readonly color: AnimatedColor;
  };
  readonly leadingSpace: number;
  readonly trailingSpace: number;
  readonly contained: {
    readonly leadingMargin: number;
    readonly trailingMargin: number;
    readonly leadingSpace: number;
    readonly trailingSpace: number;
    readonly noActions: { readonly leadingSpace: number; readonly trailingSpace: number };
    readonly iconLabel: { readonly gap: number };
    readonly avatar: { readonly targetSize: number };
    readonly trailingActions: {
      readonly gap: number;
      readonly leadingSpace: number;
      readonly trailingSpace: number;
    };
    /** `md.sys.motion.spring.fast.spatial` — the whole sys row. */
    readonly motion: { readonly spring: SpringSpec };
  };
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color reference in an ANIMATABLE slot (the Input's Text `color`). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** The hub's state-row name for a sys interaction row (`hover` → `hover`). */
const STATE_KEY = { hover: "hover", pressed: "pressed" } as const;

/** One interaction row: the on-surface sys color ref plus its own sys rate,
 * and the hub's repeated supporting-text row. */
function interaction(
  state: keyof typeof STATE_KEY,
): ComponentDefaults<SearchBarInteractionTokenContract> {
  return {
    stateLayer: {
      color: colorRef("onSurface"),
      opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    supportingText: { color: colorRef("onSurfaceVariant") },
  };
}

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. `pick` addresses
 * the row inside the component's own token tree (`inputText` /
 * `supportingText`). */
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

/** `md.comp.search-bar.input-text.font = body-large`. */
const INPUT_ROLE: TypeRole = "bodyLarge";
/** `md.comp.search-bar.supporting-text.font = body-large`. */
const SUPPORTING_ROLE: TypeRole = "bodyLarge";

/** `md.comp.searchBar.*` — the SearchBar's token definitions, CHECKED against
 * the contract above (a wrong or missing default is a compile error; the
 * public type never comes from `typeof SEARCH_BAR_TOKENS`). */
export const SEARCH_BAR_TOKENS: ComponentDefaults<SearchBarTokenContract> = {
  // md.comp.search-bar.container.* — the Common-token rows shared by both
  // styles (androidx ContainerColor/Elevation/Shape/Height agree).
  container: {
    // STATIC: the fill and the hover blend base.
    color: colorRef("surfaceContainerHigh"),
    // md.sys.elevation.level3 — the ONE enabled elevation row.
    elevation: (md) => md.sys.elevation.level3,
    height: 56,
    // md.sys.shape.corner.full → 28 at the 56dp height.
    shape: "full",
  },
  // md.comp.search-bar.hover.*
  hover: interaction("hover"),
  // md.comp.search-bar.pressed.*
  pressed: interaction("pressed"),
  // md.comp.search-bar.focus.indicator.*
  focus: {
    indicator: {
      color: colorRef("secondary"),
      // md.sys.state.focus-indicator.thickness (null in the pinned snapshot).
      thickness: (md) => md.sys.state.focusIndicator.thickness,
      outline: {
        // md.sys.state.focus-indicator.outer-offset (null too).
        offset: (md) => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  // md.comp.search-bar.leading-icon.*
  leadingIcon: {
    // md.sys.color.on-surface (androidx LeadingIconColor).
    color: colorRef("onSurface"),
    // md.comp.search-bar.leading-icon.leading-icon-label-space = 16dp.
    leadingIconLabelSpace: 16,
  },
  // md.comp.search-bar.trailing-icon.*
  trailingIcon: {
    // md.sys.color.on-surface-variant (androidx TrailingIconColor) — the
    // Icon paint and the actions' ripple / ink content color.
    color: colorRef("onSurfaceVariant"),
    // md.comp.search-bar.trailing-icon.label-trailing-icon-space = 16dp.
    labelTrailingIconSpace: 16,
  },
  // md.comp.search-bar.icon.size = 24dp.
  icon: { size: 24 },
  // md.comp.search-bar.avatar.*
  avatar: {
    size: 30,
    // md.sys.shape.corner.full → a 15dp circle at the 30dp size.
    shape: "full",
  },
  // md.comp.search-bar.supporting-text.* = on-surface-variant + body-large.
  supportingText: {
    color: colorRef("onSurfaceVariant"),
    ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
  },
  // md.comp.search-bar.input-text.* = on-surface + body-large.
  inputText: {
    // The Input's animatable Text color.
    color: animatedColorRef("onSurface"),
    ...typescaleColumns(INPUT_ROLE, INPUT_COLUMNS),
  },
  // md.comp.search-bar.leading-space / trailing-space = 16dp (baseline).
  leadingSpace: 16,
  trailingSpace: 16,
  // md.comp.search-bar.contained.* — the recommended expressive style.
  contained: {
    // The outer margins (the focus morph lands on the view set's 12dp).
    leadingMargin: 24,
    trailingMargin: 24,
    // The 4dp-from-target rows.
    leadingSpace: 4,
    trailingSpace: 4,
    // The 16dp rows when no action sits on that side.
    noActions: { leadingSpace: 16, trailingSpace: 16 },
    // contained.icon-label.gap = 4dp.
    iconLabel: { gap: 4 },
    // contained.avatar.target-size = 48dp.
    avatar: { targetSize: 48 },
    // contained.trailing-actions.*
    trailingActions: { gap: 0, leadingSpace: 4, trailingSpace: 4 },
    motion: {
      // md.comp.search-bar.contained.motion.spring =
      // md.sys.motion.spring.fast.spatial — one live reference.
      spring: (md) => md.sys.motion.spring.fast.spatial,
    },
  },
};

/**
 * The hint's color for the bar's current POINTER state: the resting
 * `supportingText.color` row, or `hover.supportingText.color` while the pointer
 * rests on the bar. The hint is the platform input's placeholder — a native
 * slot whose color no headless read can see — so this pure read is also the
 * evidence channel for the row: the renderer's whole part is passing the
 * current state in. The two rows carry the same value in the set
 * (on-surface-variant; androidx's hint never re-colors), so nothing changes by
 * default and a theme override of either row paints what it says.
 *
 * `pressed.supportingText.color` has NO consumer: the bar's root is not
 * pressable (it hosts a live input, see ./tokens.json
 * `notExposed.collapsedBarPress`), so there is no bar-level press whose state
 * could pick that row.
 */
export function searchBarPlaceholderColor(
  tokens: {
    supportingText: { color: () => StaticColor };
    hover: { supportingText: { color: () => StaticColor } };
  },
  hovered: boolean,
): StaticColor {
  return hovered ? tokens.hover.supportingText.color() : tokens.supportingText.color();
}

/** The hub's `focus.indicator.*` ring as an nsh OUTLINE. The thickness/offset
 * defaults are the unpublished sys gap (`null` → no ring, so the default
 * rendering is unchanged); a theme assignment at either row is consumed through
 * this helper. */
export function searchBarFocusIndicator(tokens: {
  focus: {
    indicator: {
      color: () => StaticColor;
      thickness: () => number | null;
      outline: { offset: () => number | null };
    };
  };
}): import("nsh").ViewStyle {
  const thickness = tokens.focus.indicator.thickness();
  const offset = tokens.focus.indicator.outline.offset();
  if (thickness === null || offset === null) return {};
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: "solid",
  };
}
