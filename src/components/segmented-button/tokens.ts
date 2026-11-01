/**
 * The Segmented Button's component tokens
 * (`md.comp.outlinedSegmentedButton.*`).
 *
 * The hub ships ONE token set, `md.comp.outlined-segmented-button` (46
 * tokens); the registration name camelCases the multi-word namespace the same
 * way `iconButton` / `radioButton` do (`outlinedSegmentedButton`).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.secondaryContainer`, resolved in the scope that
 * reads the segment) and every typescale column is a reference to
 * `md.sys.typescale.labelLarge.<field>`. Typography is the hub's five-column
 * row: `labelText.{font,size,lineHeight,tracking,weight}` are the columns and
 * `labelText.type` is DERIVED from exactly those columns (see
 * `textStyleFromColumns`), so a column override and the aggregate can never
 * disagree.
 *
 * ## Rows (the hub's table)
 *
 *   md.comp.outlinedSegmentedButton.<sm|md>.container.{height,shape}
 *   md.comp.outlinedSegmentedButton.<sm|md>.withIcon.icon.size
 *   md.comp.outlinedSegmentedButton.outline.{color,width}
 *   md.comp.outlinedSegmentedButton.labelText.{font,size,lineHeight,tracking,weight,type}
 *   md.comp.outlinedSegmentedButton.<selected|unselected>.{container,labelText,icon}.color
 *   md.comp.outlinedSegmentedButton.<selected|unselected>.<hover|focus|pressed>.
 *       {labelText,icon,stateLayer}.color
 *   md.comp.outlinedSegmentedButton.<hover|focus|pressed>.stateLayer.opacity
 *   md.comp.outlinedSegmentedButton.focus.indicator.{color,thickness,outline.offset}
 *   md.comp.outlinedSegmentedButton.disabled.outline.{color,opacity}
 *   md.comp.outlinedSegmentedButton.disabled.labelText.{color,opacity}
 *   md.comp.outlinedSegmentedButton.disabled.icon.{color,opacity}
 *   md.comp.outlinedSegmentedButton.disabled.container.color   (androidx extension)
 *
 * The size rows follow the Button pilot's shape: the hub publishes a single
 * container height (40dp), which is the `sm` row; `md` (56dp, the API's
 * default) is API-only legacy data with every other value mirrored from the
 * hub set (see ./tokens.json's apiMapping). `container.shape` is the hub's
 * `md.sys.shape.corner.full` resolved against the row's own height (full is
 * container-relative — `md.sys.shape.corner` has no numeric `full` entry, so
 * the row derives half of its container height rather than fabricating a
 * radius).
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/segmented-buttons/specs.md` snapshot
 * (2026-05-18, `md.comp.outlined-segmented-button`, 46 tokens, plus the
 * Measurements table) and cross-checked against androidx material3 v0_11_0
 * `OutlinedSegmentedButtonTokens.kt` + `SegmentedButton.kt`
 * (`SegmentedButtonDefaults` v0_162: ContentPadding, IconSpacing, IconSize).
 * The hub wins on conflicts; deltas are recorded here, never silently merged.
 *
 * - **selected**: container `secondary-container`; label text and icon
 *   `on-secondary-container`; every hover/focus/pressed row repeats the same
 *   colors, so only the state layer changes.
 * - **unselected**: label text and icon `on-surface`; there is NO unselected
 *   container token (androidx draws `Color.Transparent`) → `container.color`
 *   is `null`. The legacy group `surface` fill had no token row and is dropped.
 * - **state-layer opacities** are the sys rows
 *   (`md.sys.state.<state>.state-layer-opacity`); the hub's pressed row cites
 *   the FOCUS opacity (numerically equal at 0.1) — the pressed sys row is used.
 * - **disabled**: global rows (not per selection) — outline on-surface @0.12,
 *   label text on-surface @0.38, icon on-surface @0.38. The colors and their
 *   `.opacity` stay SEPARATE leaves (the hub's shape); the renderer composes
 *   them with `withAlpha`. The hub publishes no disabled CONTAINER row:
 *   androidx keeps the selected fill at full opacity (`DisabledActiveContainerColor
 *   = SelectedContainerColor`) and draws the unselected one transparent, so
 *   `disabled.container.color` is the androidx extension (secondary-container)
 *   and null means transparent. The legacy whole-segment 38% fade is replaced
 *   by these rows; a caller-owned ELEMENT icon still fades at the disabled
 *   icon opacity because it owns its color.
 * - **focus indicator**: the hub's color row (`md.sys.color.secondary`) plus
 *   thickness / outline.offset rows referencing
 *   `md.sys.state.focus-indicator.*`. The pinned snapshots publish NO numeric
 *   thickness/offset, so those leaves resolve to the sys `null` defaults (a
 *   theme may assign them); a null read means the component draws no ring and
 *   the focus state layer remains the cue. No number is invented.
 * - **dividers**: not a hub token. androidx draws each segment's own 1dp
 *   outline-colored border and overlaps adjacent segments, which reads as a
 *   1dp divider; the renderer uses the same `outline` row for the group border
 *   and the inter-segment border (the disabled row applies to a disabled
 *   segment), so the former non-spec `divider` row is gone.
 * - **deprecation (recorded, not applied)**: the hub marks segmented buttons
 *   "no longer recommended in the Material 3 Expressive update … use the
 *   connected button group instead"; this 46-token set is nevertheless the
 *   component's only/active design data.
 * - **projection note (recorded approximation)**: the group's shared outer
 *   border dims to on-surface @0.12 only when EVERY segment is disabled (the
 *   border follows the enabled majority), while each segment's own border dims
 *   for that segment — androidx dims the per-segment borders it draws.
 *
 * ## Leaf contracts
 *
 * `SegmentedButtonTokenContract` below (declared BEFORE the defaults) is the
 * per-leaf slot classification. `outline.color` is the family's only ANIMATED
 * leaf (the group View's `borderColor`); every other color feeds a static
 * channel (the Canvas-drawn icons, the label Text, the pre-composited
 * `stateLayerBackground` blends, the `withAlpha` ripple ink), so it stays
 * `StaticColor`. The `disabled.*.color`/`.opacity` pairs are composed at read
 * time — the tokens stay pure design data.
 */

import type { TextStyle } from "nsh";

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode, TypescaleRow } from "../../foundation/material-theme";
import { typeStyleFrom } from "../../foundation/theme";
import type { RoleName, TypeRole } from "../../foundation/theme";

/** The disabled content opacity of the hub's label-text / icon rows (0.38).
 * Kept as a literal in BOTH the composed color and the exposed opacity leaf so
 * a caller-owned element icon can fade at the same value. */
const DISABLED_CONTENT_OPACITY = 0.38;

/** The disabled outline opacity (0.12). */
const DISABLED_OUTLINE_OPACITY = 0.12;

/** One size row's PUBLIC contract (the hub's LENGTH / SHAPE columns). */
export interface SegmentedButtonSizeTokenContract {
  readonly container: {
    readonly height: number;
    /** The hub's `md.sys.shape.corner.full` resolved against this row's own
     * container height (full is container-relative; see the header). */
    readonly shape: number;
  };
  readonly withIcon: { readonly icon: { readonly size: number } };
}

/** One interaction row (`hovered` / `focused` / `pressed`): the state layer's
 * color plus the label/icon colors of that state. */
export interface SegmentedButtonInteractionTokenContract {
  readonly labelText: { readonly color: StaticColor };
  readonly icon: { readonly color: StaticColor };
  readonly stateLayer: { readonly color: StaticColor };
}

/** One selection state's enabled rows. `container.color: null` is the
 * unselected transparent row (absence of a fill is data, not a locked type). */
export interface SegmentedButtonStateTokenContract {
  /** Static: the fill also feeds the `stateLayerBackground(...)` composites. */
  readonly container: { readonly color: StaticColor | null };
  /** Static: the label Text. */
  readonly labelText: { readonly color: StaticColor };
  /** Static: the named Icon and the Canvas check. */
  readonly icon: { readonly color: StaticColor };
  readonly hover: SegmentedButtonInteractionTokenContract;
  readonly focus: SegmentedButtonInteractionTokenContract;
  readonly pressed: SegmentedButtonInteractionTokenContract;
}

/** The global disabled rows (the hub publishes them once, not per selection).
 * Colors and opacities stay separate leaves; the renderer composes them. */
export interface SegmentedButtonDisabledTokenContract {
  readonly outline: { readonly color: StaticColor; readonly opacity: number };
  readonly labelText: { readonly color: StaticColor; readonly opacity: number };
  readonly icon: { readonly color: StaticColor; readonly opacity: number };
  /** androidx extension (the hub has no disabled container row): the selected
   * segment keeps secondary-container at full opacity, unselected is null. */
  readonly container: { readonly color: StaticColor | null };
}

/** `md.comp.outlinedSegmentedButton.*` — the Segmented Button's PUBLIC value
 * contract, the single source for the component read, the resolver tree, the
 * app's `md.comp.outlinedSegmentedButton.*` and its overrides. Never derived
 * from `typeof SEGMENTED_BUTTON_TOKENS`. */
export interface SegmentedButtonTokenContract {
  readonly sm: SegmentedButtonSizeTokenContract;
  readonly md: SegmentedButtonSizeTokenContract;
  readonly outline: { readonly color: AnimatedColor; readonly width: number };
  /** The hub's five TYPOGRAPHY columns plus the aggregate they define. */
  readonly labelText: {
    readonly font: string | null;
    readonly size: number;
    readonly lineHeight: number;
    readonly tracking: number;
    readonly weight: NonNullable<TextStyle["fontWeight"]>;
    readonly type: TextStyle;
  };
  readonly hover: { readonly stateLayer: { readonly opacity: number } };
  readonly focus: {
    readonly stateLayer: { readonly opacity: number };
    readonly indicator: {
      readonly color: StaticColor;
      /** `null` = the pinned sys row has no value → no ring is drawn. */
      readonly thickness: number | null;
      readonly outline: { readonly offset: number | null };
    };
  };
  readonly pressed: { readonly stateLayer: { readonly opacity: number } };
  readonly selected: SegmentedButtonStateTokenContract;
  readonly unselected: SegmentedButtonStateTokenContract;
  readonly disabled: SegmentedButtonDisabledTokenContract;
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** The sys typescale row node of one role. The tree is typed as a Record, so
 * indexing with a runtime role needs the explicit row type. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** The label-text columns as token DEFAULTS (references), read from the sys
 * typescale row (the hub's `md.sys.typescale.label-large.*`). */
function labelColumns(role: TypeRole) {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
  };
}

/** One enabled selection row's colors (the hub's selected / unselected
 * groups). Every interaction row repeats the rest colors — only the state
 * layer moves. */
function stateRow(roles: {
  container: RoleName | null;
  labelText: RoleName;
  icon: RoleName;
  stateLayer: RoleName;
}): ComponentDefaults<SegmentedButtonStateTokenContract> {
  const interaction: ComponentDefaults<SegmentedButtonInteractionTokenContract> = {
    labelText: { color: colorRef(roles.labelText) },
    icon: { color: colorRef(roles.icon) },
    stateLayer: { color: colorRef(roles.stateLayer) },
  };
  return {
    container: { color: roles.container === null ? null : colorRef(roles.container) },
    labelText: { color: colorRef(roles.labelText) },
    icon: { color: colorRef(roles.icon) },
    hover: interaction,
    focus: interaction,
    pressed: interaction,
  };
}

/** One size row: the hub's container height + the corner-full resolution + the
 * with-icon size. */
function sizeTokens(
  size: "sm" | "md",
  height: number,
  iconSize: number,
): ComponentDefaults<SegmentedButtonSizeTokenContract> {
  return {
    container: {
      height,
      // full = half the container's smaller side; deriving from the row's own
      // height keeps a height override flowing into the radius. `comp` is the
      // WHOLE component tree, so the row is addressed by its size key.
      shape: derive((md, comp) => {
        const rows = comp as unknown as Record<
          "sm" | "md",
          { container: { height: () => number } }
        >;
        return rows[size].container.height() / 2;
      }),
    },
    withIcon: { icon: { size: iconSize } },
  };
}

/** `md.comp.outlinedSegmentedButton.*` — the Segmented Button's token
 * definitions, CHECKED against the contract above. */
export const SEGMENTED_BUTTON_TOKENS: ComponentDefaults<SegmentedButtonTokenContract> = {
  sm: sizeTokens("sm", 40, 18),
  md: sizeTokens("md", 56, 18),
  outline: {
    color: colorRef("outline") as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>,
    width: 1,
  },
  labelText: {
    ...labelColumns("labelLarge"),
    type: derive((md, comp) => {
      // The derive argument is the component's OWN tree, typed open
      // (`TokenNode<Record<string, unknown>>`); narrow it to this row.
      const cols = comp as unknown as {
        labelText: import("../../foundation/component-tokens").TypeColumnNodes;
      };
      return textStyleFromColumns(typeStyleFrom(md, "labelLarge"), {
        font: cols.labelText.font,
        size: cols.labelText.size,
        lineHeight: cols.labelText.lineHeight,
        tracking: cols.labelText.tracking,
        weight: cols.labelText.weight,
      });
    }),
  },
  hover: { stateLayer: { opacity: (md) => md.sys.state.hover.stateLayerOpacity } },
  focus: {
    stateLayer: { opacity: (md) => md.sys.state.focus.stateLayerOpacity },
    indicator: {
      color: colorRef("secondary"),
      // The pinned snapshots publish no numeric thickness/offset: the sys rows
      // are addressable null defaults (a theme may assign them).
      thickness: (md) => md.sys.state.focusIndicator.thickness,
      outline: { offset: (md) => md.sys.state.focusIndicator.outerOffset },
    },
  },
  pressed: { stateLayer: { opacity: (md) => md.sys.state.pressed.stateLayerOpacity } },
  selected: stateRow({
    container: "secondaryContainer",
    labelText: "onSecondaryContainer",
    icon: "onSecondaryContainer",
    stateLayer: "onSecondaryContainer",
  }),
  unselected: stateRow({
    container: null,
    labelText: "onSurface",
    icon: "onSurface",
    stateLayer: "onSurface",
  }),
  disabled: {
    outline: {
      color: colorRef("onSurface"),
      opacity: DISABLED_OUTLINE_OPACITY,
    },
    labelText: {
      color: colorRef("onSurface"),
      opacity: DISABLED_CONTENT_OPACITY,
    },
    icon: {
      color: colorRef("onSurface"),
      opacity: DISABLED_CONTENT_OPACITY,
    },
    // androidx DisabledActiveContainerColor = SelectedContainerColor; the hub
    // publishes no disabled container row (see the header).
    container: { color: colorRef("secondaryContainer") },
  },
};
