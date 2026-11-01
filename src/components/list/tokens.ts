/**
 * The List family's component tokens — the hub's `md.comp.list` sets,
 * namespace `comp.list.*`.
 *
 * The hub ships two sets that compose into one tree:
 *
 * - "List - Common" (`md.comp.list`, 171 rows) — the baseline AND expressive
 *   list rows (`list-item.*`, `container.shape`, `segmented.gap`, the retired
 *   `divider.*` rows and `focus.indicator.*`).
 * - "List - Expand" (`md.comp.list.expand`, 8 rows) — the folder-like expand
 *   interaction.
 *
 * The set id `list` is the registration key (`LIST_TOKEN_NAME`), so the
 * override addresses are `md.comp.list.*`. Multi-word segments camelCase
 * exactly like `nav-bar`/`carousel-item`: `list-item` → `listItem`,
 * `label-text` → `labelText`, `trailing-supporting-text` →
 * `trailingSupportingText`, `between-space` → `betweenSpace`,
 * `with-outline` → `withOutline`, and `line-height` → `lineHeight`.
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   container.shape
 *   segmented.gap
 *   focus.indicator.{color,thickness,outline.offset}
 *
 *   listItem.container.{color,elevation}
 *   listItem.container.expressive.shape
 *   listItem.oneLine.container.height
 *   listItem.twoLine.container.height
 *   listItem.threeLine.container.height
 *   listItem.labelText.{font,size,lineHeight,tracking,weight,type}
 *   listItem.supportingText.{font,size,lineHeight,tracking,weight,type}
 *   listItem.overline.{font,size,lineHeight,tracking,weight,type}
 *   listItem.trailingSupportingText.{font,size,lineHeight,tracking,weight,type}
 *   listItem.leadingIcon.{color,expressive.size}
 *   listItem.trailingIcon.{color,expressive.size}
 *   listItem.{leadingSpace,trailingSpace,topSpace,bottomSpace,betweenSpace}
 *
 *   listItem.hover.{stateLayer.{color,opacity},labelText.color,
 *                  leadingIcon.icon.color,trailingIcon.icon.color}
 *   listItem.hovered.container.expressive.shape
 *   listItem.focus.{stateLayer.{color,opacity},labelText.color,
 *                  leadingIcon.icon.color,trailingIcon.icon.color}
 *   listItem.focused.container.expressive.shape
 *   listItem.pressed.{stateLayer.{color,opacity},labelText.color,
 *                    leadingIcon.icon.color,trailingIcon.icon.color,
 *                    container.expressive.shape}
 *   listItem.disabled.{stateLayer.{color,opacity},
 *                     labelText|supportingText|overline|leadingIcon|trailingIcon.{color,opacity},
 *                     container.expressive.shape}
 *
 *   listItem.selected.container.color
 *   listItem.selected.container.expressive.shape
 *   listItem.selected.{labelText,supportingText,overline,trailingSupportingText}.color
 *   listItem.selected.{leadingIcon,trailingIcon}.color
 *   listItem.selected.hover.{stateLayer.{color,opacity},labelText.color,
 *                           leadingIcon.color,trailingIcon.color}
 *   listItem.selected.hovered.container.expressive.shape
 *   listItem.selected.focus.{…} / listItem.selected.focused.container.expressive.shape
 *   listItem.selected.pressed.{…,container.expressive.shape}
 *   listItem.selected.disabled.{container.{color,opacity,expressive.shape},
 *                              labelText|supportingText|trailingSupportingText|overline|leadingIcon|trailingIcon.{color,opacity},
 *                              stateLayer.{color,opacity}}
 *
 *   expand.container.shape
 *   expand.trailingIcon.shape
 *   expand.collapsed.listItem.trailingIcon.{container.color,icon.color}
 *   expand.expanded.listItem.container.color
 *   expand.expanded.listItem.trailingIcon.{container.color,icon.color}
 *
 * The rows NOT defined here are transcribed with their values and the reason
 * in ./tokens.json:
 *
 * - `deprecated.baseline` — the non-expressive rows the expressive variant
 *   supersedes (item/selected corner shapes, the 24dp icon sizes).
 * - `deprecated.singleHeightRow` — `list-item.container.height` (the hub
 *   removes it "in favor of distinct height values for 1, 2, or 3 line list
 *   items").
 * - `deprecated.typoRows` — the hub's `md.comp.list.md.comp.list.…` duplicate
 *   height rows ("Typo in token name").
 * - `deprecated.divider` — `divider.color`/`height` and its four spaces; the
 *   hub deprecates every nested divider token in favor of `md.comp.divider`.
 * - `notExposed.leadingAvatar` / `leadingImage` / `leadingVideo` — media/avatar
 *   sub-components compose through the caller's leading slot (no primitive).
 * - `notExposed.unselectedTrailingIcon` — the hub row contradicts the applied
 *   trailing-icon row and androidx never reads it (see the JSON).
 * - `notExposed.dragged` — drag/reorder interaction is out of scope.
 * - `notExposed.segmentedContainer` — `list-item.segmented.container.color`
 *   (surface, identical to the standard row); ListItem has no segmented
 *   channel (the List variant only adds the 2dp gap).
 * - `focus.indicator.*` — WIRED through the native outline channel
 *   (`listFocusIndicator` → `outlineWidth/outlineColor/outlineOffset`): the
 *   color row is published and the two sys thickness/offset rows are the
 *   pinned `null`s, so the default draws no ring (the focus state layer is
 *   the cue) and a theme that assigns both rows renders a real one.
 *
 * ## Where the tables come from
 *
 * Hub `components/lists/specs.md` snapshot 2026-05-18 ("List - Common" 171 rows
 * + "List - Expand" 8 rows), cross-checked against androidx material3
 * `ListItem.kt` / `ListItemDefaults.kt` / `tokens/ListTokens.kt` (v29.0.0).
 * The hub wins on conflicts; the androidx deltas are recorded here and in
 * ./tokens.json.
 *
 * - **enabled**: container surface, elevation level0; label on-surface;
 *   supporting/overline/trailing-supporting and both icon slots
 *   on-surface-variant (androidx `Item*Color` agrees on every pair).
 * - **selected**: container secondary-container with ALL content
 *   on-secondary-container (androidx `ItemSelected*` agrees on every pair).
 * - **state layers**: on-surface in every selection state at the three sys
 *   interaction opacities (androidx ripples with the default content color ≈
 *   on-surface — agree). Each interaction state owns its color AND opacity
 *   leaf; the pressed row IS the ink ripple. The interaction CONTENT rows are
 *   applied verbatim: selected hover/focus/pressed icons read on-surface (an
 *   apparent hub inconsistency against the selected rest
 *   on-secondary-container pair, kept because the hub is authoritative and
 *   recorded as an androidxDelta in ./tokens.json).
 * - **disabled**: content on-surface @0.38; a SELECTED disabled container also
 *   goes on-surface @0.38 (androidx `ItemDisabled*` agrees on the content
 *   pairs, but its `defaultListItemColors` keeps the container surface — the
 *   delta is recorded). An unselected disabled container keeps surface. No
 *   interaction rows are reachable while disabled (the engine skips
 *   hover/focus/active), but the hub's disabled state-layer rows are still
 *   published and feed the resolver's ripple composite.
 * - **expressive variant ruling**: every row with an `.expressive.` form is
 *   applied from the expressive value (the shape ladder, the 20dp icon rows);
 *   the baseline counterparts are transcribed under `deprecated.baseline`.
 *   The hub keeps baseline lists "available" but recommends the expressive
 *   variant for new designs.
 *
 * ## Type rows
 *
 * The hub prints each `*.type` row as TYPOGRAPHY over a `md.sys.typescale.*`
 * role. Every row is published as its five COLUMN leaves
 * (`font`/`size`/`lineHeight`/`tracking`/`weight`, referencing
 * `md.sys.typescale.<role>.<field>`) plus the `type` aggregate DERIVED from
 * exactly those columns (`textStyleFromColumns`), so a column override and the
 * aggregate can never disagree while a direct `type` override still wins.
 *
 * ## Leaf contracts
 *
 * Text `color` slots are `AnimatedColor` (nsh animates Text color); the
 * icon paints, the state-layer colors (`withAlpha`/`blend` inputs), the ripple
 * ink and the disabled projections are `StaticColor`. Containers feed both a
 * View `backgroundColor` AND the hover/focus `blend(...)` composites, so they
 * stay `StaticColor` (a mixed leaf stays static). Geometry rows are plain
 * numbers; `shape` rows are `md.sys.shape.corner.*` `CornerToken`s resolved
 * through `cornerRadius`.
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

/** The hub's registration key / override address (`md.comp.list.*`). */
export const LIST_TOKEN_NAME = "list";

/** One hub text row: the group's COLOR row plus its TYPOGRAPHY columns. The
 * hub nests both under the same name (`label-text.color` and
 * `label-text.type`/`font`/…), so one group carries both. */
export interface ListTypeTokenContract {
  /** `label-text.color` etc. — an animatable Text `color`. */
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
export interface ListStateLayerTokenContract {
  /** Static: the hover/focus blends and the pressed ripple input. */
  readonly color: StaticColor;
  /** The sys `state.<state>.stateLayerOpacity` row. */
  readonly opacity: number;
}

/** One disabled content channel: the hub's color + opacity PAIR. */
export interface ListDisabledContentTokenContract {
  /** Static: feeds the Text color, the icon paint and `withAlpha`. */
  readonly color: StaticColor;
  /** The hub's per-channel disabled opacity (0.38). */
  readonly opacity: number;
}

/** One selection state's interaction CONTENT rows plus its state layer
 * (unselected rows spell `leading-icon.icon.color`; see the selected twin). */
export interface ListInteractionTokenContract {
  readonly stateLayer: ListStateLayerTokenContract;
  readonly labelText: { readonly color: AnimatedColor };
  readonly leadingIcon: { readonly icon: { readonly color: StaticColor } };
  readonly trailingIcon: { readonly icon: { readonly color: StaticColor } };
}

/** The SELECTED interaction rows use `leading-icon.color` (no `.icon`
 * segment) — the hub's own spelling difference. */
export interface ListSelectedInteractionTokenContract {
  readonly stateLayer: ListStateLayerTokenContract;
  readonly labelText: { readonly color: AnimatedColor };
  readonly leadingIcon: { readonly color: StaticColor };
  readonly trailingIcon: { readonly color: StaticColor };
}

/** The pressed row also carries the pressed container shape
 * (`pressed.container.expressive.shape`). */
export interface ListPressedTokenContract extends ListInteractionTokenContract {
  readonly container: { readonly expressive: { readonly shape: CornerToken } };
}

/** The selected pressed row's shape spelling. */
export interface ListSelectedPressedTokenContract
  extends ListSelectedInteractionTokenContract {
  readonly container: { readonly expressive: { readonly shape: CornerToken } };
}

/** A container whose shape row is the expressive one (`container.expressive
 * .shape`); the enabled item also carries color + elevation. */
export interface ListItemContainerTokenContract {
  /** Static: the View fill AND the hover/focus `blend(...)` base. */
  readonly color: StaticColor;
  readonly elevation: ElevationRow;
  readonly expressive: { readonly shape: CornerToken };
}

/** One selection state's rest content rows. */
export interface ListContentTokenContract {
  readonly labelText: { readonly color: AnimatedColor };
  readonly supportingText: { readonly color: AnimatedColor };
  readonly overline: { readonly color: AnimatedColor };
  readonly trailingSupportingText: { readonly color: AnimatedColor };
  readonly leadingIcon: { readonly color: StaticColor };
  readonly trailingIcon: { readonly color: StaticColor };
}

/** The disabled content rows: each is a color + opacity pair, and the
 * container carries only the `container.expressive.shape` row. */
export interface ListDisabledTokenContract {
  readonly stateLayer: ListStateLayerTokenContract;
  readonly labelText: ListDisabledContentTokenContract;
  readonly supportingText: ListDisabledContentTokenContract;
  readonly overline: ListDisabledContentTokenContract;
  readonly leadingIcon: ListDisabledContentTokenContract;
  readonly trailingIcon: ListDisabledContentTokenContract;
  readonly container: { readonly expressive: { readonly shape: CornerToken } };
}

/** The selected disabled rows add the translucent container and the
 * trailing-supporting-text pair to the disabled shape. */
export interface ListSelectedDisabledTokenContract extends ListDisabledTokenContract {
  readonly container: {
    readonly color: StaticColor;
    readonly opacity: number;
    readonly expressive: { readonly shape: CornerToken };
  };
  readonly trailingSupportingText: ListDisabledContentTokenContract;
}

/** The selected state's rest rows plus its three interaction rows. */
export interface ListSelectedTokenContract extends ListContentTokenContract {
  readonly container: {
    /** Static: the fill AND the hover/focus `blend(...)` base. */
    readonly color: StaticColor;
    readonly expressive: { readonly shape: CornerToken };
  };
  readonly hover: ListSelectedInteractionTokenContract;
  readonly focus: ListSelectedInteractionTokenContract;
  readonly pressed: ListSelectedPressedTokenContract;
  /** The hub spells the hover/focus SHAPE rows `hovered`/`focused`. */
  readonly hovered: { readonly container: { readonly expressive: { readonly shape: CornerToken } } };
  readonly focused: { readonly container: { readonly expressive: { readonly shape: CornerToken } } };
  readonly disabled: ListSelectedDisabledTokenContract;
}

/** One list row (`md.comp.list.list-item.*`). */
export interface ListItemTokenContract {
  readonly container: ListItemContainerTokenContract;
  readonly oneLine: { readonly container: { readonly height: number } };
  readonly twoLine: { readonly container: { readonly height: number } };
  readonly threeLine: { readonly container: { readonly height: number } };
  readonly labelText: ListTypeTokenContract;
  readonly supportingText: ListTypeTokenContract;
  readonly overline: ListTypeTokenContract;
  readonly trailingSupportingText: ListTypeTokenContract;
  readonly leadingIcon: {
    readonly color: StaticColor;
    readonly expressive: { readonly size: number };
  };
  readonly trailingIcon: {
    readonly color: StaticColor;
    readonly expressive: { readonly size: number };
  };
  readonly leadingSpace: number;
  readonly trailingSpace: number;
  readonly topSpace: number;
  readonly bottomSpace: number;
  readonly betweenSpace: number;
  readonly hover: ListInteractionTokenContract;
  readonly hovered: { readonly container: { readonly expressive: { readonly shape: CornerToken } } };
  readonly focus: ListInteractionTokenContract;
  readonly focused: { readonly container: { readonly expressive: { readonly shape: CornerToken } } };
  readonly pressed: ListPressedTokenContract;
  readonly disabled: ListDisabledTokenContract;
  readonly selected: ListSelectedTokenContract;
}

/** `md.comp.list.*` — the List family's PUBLIC value contract, declared
 * BEFORE its defaults. */
export interface ListTokenContract {
  /** `md.comp.list.container.shape` — the grouping surface's corner. */
  readonly container: { readonly shape: CornerToken };
  /** `md.comp.list.segmented.gap` — the segmented variant's row gap. */
  readonly segmented: { readonly gap: number };
  /** `md.comp.list.focus.indicator.*` — the color row plus the two
   * unpublished sys rows (addressable `null`s; no ring is drawn). */
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor;
      readonly thickness: number | null;
      readonly outline: { readonly offset: number | null };
    };
  };
  readonly listItem: ListItemTokenContract;
  /** `md.comp.list.expand.*` — the expand interaction's rows. */
  readonly expand: {
    readonly container: { readonly shape: CornerToken };
    readonly trailingIcon: { readonly shape: CornerToken | "full" };
    readonly collapsed: {
      readonly listItem: {
        readonly trailingIcon: {
          readonly container: { readonly color: StaticColor };
          readonly icon: { readonly color: StaticColor };
        };
      };
    };
    readonly expanded: {
      readonly listItem: {
        readonly container: { readonly color: AnimatedColor };
        readonly trailingIcon: {
          readonly container: { readonly color: AnimatedColor };
          readonly icon: { readonly color: StaticColor };
        };
      };
    };
  };
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color reference in an ANIMATABLE slot (a Text `color`). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** The hub's state-row name for a sys interaction row (`hover` → `hover`). */
const STATE_KEY = { hover: "hover", focus: "focus", pressed: "pressed" } as const;

/** One interaction row: the on-surface sys color ref plus its own sys rate. */
function stateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef("onSurface"),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  };
}

/** The disabled state layer: on-surface @ the hub's 0.1 (no sys rate row is
 * published for the disabled state). */
function disabledStateLayer() {
  return { color: colorRef("onSurface"), opacity: 0.1 };
}

/** One disabled content channel: on-surface at the hub's 0.38. */
function disabledContent() {
  return { color: colorRef("onSurface"), opacity: 0.38 };
}

/** A TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. */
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

const LIST_ITEM = (comp: ComponentTokenNode) =>
  (comp as unknown as { listItem: Record<string, TypeColumnNodes> }).listItem;
const LABEL_COLUMNS = (comp: ComponentTokenNode) => LIST_ITEM(comp).labelText;
const SUPPORTING_COLUMNS = (comp: ComponentTokenNode) => LIST_ITEM(comp).supportingText;
const OVERLINE_COLUMNS = (comp: ComponentTokenNode) => LIST_ITEM(comp).overline;
const TRAILING_COLUMNS = (comp: ComponentTokenNode) => LIST_ITEM(comp).trailingSupportingText;

/** The four hub text rows reference four sys roles. */
const LABEL_ROLE: TypeRole = "bodyLarge";
const SUPPORTING_ROLE: TypeRole = "bodyMedium";
const OVERLINE_ROLE: TypeRole = "labelSmall";
const TRAILING_ROLE: TypeRole = "labelSmall";

/** One unselected interaction row (the hub spells icon rows
 * `leading-icon.icon.color` here). */
function interaction(
  kind: "hover" | "focus" | "pressed",
  labelRole: RoleName,
  iconRole: RoleName,
): ComponentDefaults<ListInteractionTokenContract> {
  return {
    stateLayer: stateLayer(kind),
    labelText: { color: animatedColorRef(labelRole) },
    leadingIcon: { icon: { color: colorRef(iconRole) } },
    trailingIcon: { icon: { color: colorRef(iconRole) } },
  };
}

/** One selected interaction row (the hub drops the `.icon` segment). */
function selectedInteraction(
  kind: "hover" | "focus" | "pressed",
  labelRole: RoleName,
  iconRole: RoleName,
): ComponentDefaults<ListSelectedInteractionTokenContract> {
  return {
    stateLayer: stateLayer(kind),
    labelText: { color: animatedColorRef(labelRole) },
    leadingIcon: { color: colorRef(iconRole) },
    trailingIcon: { color: colorRef(iconRole) },
  };
}

/** `md.comp.list.*` — the List's token definitions, CHECKED against the
 * public contract above. */
export const LIST_TOKENS: ComponentDefaults<ListTokenContract> = {
  // md.comp.list.container.shape = md.sys.shape.corner.large (androidx
  // ListTokens.ContainerShape agrees).
  container: { shape: "large" },
  // md.comp.list.segmented.gap = 2dp (androidx SegmentedGap agrees).
  segmented: { gap: 2 },
  // md.comp.list.focus.indicator.* — the color row; the two sys rows are
  // addressable nulls (no published numbers — see ./tokens.json).
  focus: {
    indicator: {
      color: colorRef("secondary"),
      thickness: (md) => md.sys.state.focusIndicator.thickness,
      // The hub's `inner-offset`; the vendored sys tree models `outerOffset`.
      outline: { offset: (md) => md.sys.state.focusIndicator.outerOffset },
    },
  },
  listItem: {
    // md.comp.list.list-item.container.{color,elevation} + the expressive
    // rest shape. androidx ListTokens.ItemContainerColor / Elevation /
    // ItemContainerExpressiveShape agree.
    container: {
      // STATIC: the hover/focus backgrounds blend their layers INTO this fill.
      color: colorRef("surface"),
      elevation: (md) => md.sys.elevation.level0,
      expressive: { shape: "extraSmall" },
    },
    // md.comp.list.list-item.one-line|two-line|three-line.container.height
    oneLine: { container: { height: 56 } },
    twoLine: { container: { height: 72 } },
    threeLine: { container: { height: 88 } },
    // md.comp.list.list-item.{label-text,supporting-text,overline,
    // trailing-supporting-text}.* — five columns + the derived aggregate.
    labelText: { color: animatedColorRef("onSurface"), ...typescaleColumns(LABEL_ROLE, LABEL_COLUMNS) },
    supportingText: {
      color: animatedColorRef("onSurfaceVariant"),
      ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
    },
    overline: {
      color: animatedColorRef("onSurfaceVariant"),
      ...typescaleColumns(OVERLINE_ROLE, OVERLINE_COLUMNS),
    },
    trailingSupportingText: {
      color: animatedColorRef("onSurfaceVariant"),
      ...typescaleColumns(TRAILING_ROLE, TRAILING_COLUMNS),
    },
    // md.comp.list.list-item.{leading,trailing}-icon.{color,expressive.size}
    leadingIcon: { color: colorRef("onSurfaceVariant"), expressive: { size: 20 } },
    trailingIcon: { color: colorRef("onSurfaceVariant"), expressive: { size: 20 } },
    // md.comp.list.list-item.{leading,trailing,top,bottom,between}-space
    leadingSpace: 16,
    trailingSpace: 16,
    topSpace: 10,
    bottomSpace: 10,
    betweenSpace: 12,
    // md.comp.list.list-item.hover.* — unselected content keeps its rest
    // colors; the layer is on-surface at the sys hover rate.
    hover: interaction("hover", "onSurface", "onSurfaceVariant"),
    // md.comp.list.list-item.hovered.container.expressive.shape = medium
    hovered: { container: { expressive: { shape: "medium" } } },
    focus: interaction("focus", "onSurface", "onSurfaceVariant"),
    // md.comp.list.list-item.focused.container.expressive.shape = large
    focused: { container: { expressive: { shape: "large" } } },
    // md.comp.list.list-item.pressed.* + pressed.container.expressive.shape
    pressed: {
      ...interaction("pressed", "onSurface", "onSurfaceVariant"),
      container: { expressive: { shape: "large" } },
    },
    // md.comp.list.list-item.disabled.* — the content pairs at 0.38, the
    // state layer at 0.1, and the disabled shape (same as rest: no morph).
    disabled: {
      stateLayer: disabledStateLayer(),
      labelText: disabledContent(),
      supportingText: disabledContent(),
      overline: disabledContent(),
      leadingIcon: disabledContent(),
      trailingIcon: disabledContent(),
      container: { expressive: { shape: "extraSmall" } },
    },
    selected: {
      // md.comp.list.list-item.selected.container.{color,expressive.shape}
      container: {
        color: colorRef("secondaryContainer"),
        expressive: { shape: "large" },
      },
      // md.comp.list.list-item.selected.{label-text,supporting-text,overline,
      // trailing-supporting-text,leading-icon,trailing-icon}.color
      labelText: { color: animatedColorRef("onSecondaryContainer") },
      supportingText: { color: animatedColorRef("onSecondaryContainer") },
      overline: { color: animatedColorRef("onSecondaryContainer") },
      trailingSupportingText: { color: animatedColorRef("onSecondaryContainer") },
      leadingIcon: { color: colorRef("onSecondaryContainer") },
      trailingIcon: { color: colorRef("onSecondaryContainer") },
      // md.comp.list.list-item.selected.hover.* — the hub's selected icon
      // interaction rows read on-surface (kept verbatim; see the header).
      hover: selectedInteraction("hover", "onSecondaryContainer", "onSurface"),
      // md.comp.list.list-item.selected.hovered.container.expressive.shape
      hovered: { container: { expressive: { shape: "large" } } },
      focus: selectedInteraction("focus", "onSecondaryContainer", "onSurface"),
      focused: { container: { expressive: { shape: "large" } } },
      pressed: {
        ...selectedInteraction("pressed", "onSecondaryContainer", "onSurface"),
        container: { expressive: { shape: "large" } },
      },
      // md.comp.list.list-item.selected.disabled.*
      disabled: {
        container: {
          color: colorRef("onSurface"),
          opacity: 0.38,
          expressive: { shape: "large" },
        },
        labelText: disabledContent(),
        supportingText: disabledContent(),
        trailingSupportingText: disabledContent(),
        overline: disabledContent(),
        leadingIcon: disabledContent(),
        trailingIcon: disabledContent(),
        stateLayer: disabledStateLayer(),
      },
    },
  },
  expand: {
    // md.comp.list.expand.container.shape = corner.large
    container: { shape: "large" },
    // md.comp.list.expand.trailing-icon.shape = corner.full (the chip circle)
    trailingIcon: { shape: "full" },
    collapsed: {
      listItem: {
        trailingIcon: {
          // md.comp.list.expand.collapsed.list-item.trailing-icon.container.color
          container: { color: colorRef("surface") },
          // …trailing-icon.icon.color = on-surface
          icon: { color: colorRef("onSurface") },
        },
      },
    },
    expanded: {
      listItem: {
        // md.comp.list.expand.expanded.list-item.container.color = surface
        container: { color: animatedColorRef("surface") },
        trailingIcon: {
          // …trailing-icon.container.color = surface-container
          container: { color: animatedColorRef("surfaceContainer") },
          // …trailing-icon.icon.color = on-surface
          icon: { color: colorRef("onSurface") },
        },
      },
    },
  },
};
