/**
 * The rich Tooltip's component tokens
 * (`md.comp.rich-tooltip.*` → the `comp.richTooltip` namespace).
 *
 * All 34 PUBLISHABLE hub rows are DEFINITIONS here, named as the spec spells
 * them (multi-word ids camelCased: `label-text` → `labelText`,
 * `shadow-color` → `shadowColor`):
 *
 *   md.comp.rich-tooltip.container.color
 *   md.comp.rich-tooltip.container.elevation
 *   md.comp.rich-tooltip.container.shadow-color
 *   md.comp.rich-tooltip.container.shape
 *   md.comp.rich-tooltip.subhead.{color,font,line-height,size,tracking,weight,
 *                                 type}
 *   md.comp.rich-tooltip.supporting-text.{color,font,line-height,size,
 *                                         tracking,weight,type}
 *   md.comp.rich-tooltip.action.label-text.{color,font,line-height,size,
 *                                           tracking,weight,type}
 *   md.comp.rich-tooltip.action.<hover|focus|pressed>.
 *       {label-text.color,state-layer.{color,opacity}}
 *
 * The 35th row, `md.comp.rich-tooltip.container.surface-tint-layer.color`, is
 * hub-DEPRECATED and deliberately NOT published — "Deprecated as part of the
 * update from opacity based surfaces to tonal surfaces. Surfaces no longer use
 * surface-tint layers for tinting, please use the desired surface role
 * directly as the container color." It is recorded in ./tokens.json's
 * `notExposed.surfaceTintLayer`, not turned into a dead leaf.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/tooltips/specs.md` snapshot
 * (md.comp.rich-tooltip, 35 rows, lastmod 2026-01-30), cross-checked against
 * androidx material3 `tokens/RichTooltipTokens.kt` (VERSION v0_210, snapshot
 * fee45fa42) + `Tooltip.kt` `RichTooltipColors`. The hub wins on conflicts;
 * deltas are recorded here and in ./tokens.json, never silently merged.
 *
 * - **container**: `…container.color` = `md.sys.color.surface-container` =
 *   androidx `RichTooltipTokens.ContainerColor SurfaceContainer` (agree);
 *   `…container.elevation` = `md.sys.elevation.level2` = androidx
 *   `ContainerElevation ElevationTokens.Level2` (agree); `…container.shape` =
 *   `md.sys.shape.corner.medium` = androidx `ContainerShape CornerMedium`
 *   (agree).
 * - **container.shadow-color** = `md.sys.color.shadow`. This repo's baseline
 *   scheme has no `shadow` role (sys.json: the elevation boxShadow strings bake
 *   the shadow colors; `md.sys.color.scrim` — black — is the documented
 *   substitute), so the leaf publishes `scrim` and the component RE-TINTS the
 *   elevation's baked layers from it through theme `shadowWithColor` (exactly
 *   the md.comp.snackbar pattern). Recorded in ./tokens.json
 *   `naming.fallbacks`.
 * - **subhead / supporting-text / action label type rows** =
 *   `md.sys.typescale.{title-small,body-medium,label-large}` = androidx
 *   `SubheadFont TitleSmall` / `SupportingTextFont BodyMedium` /
 *   `ActionLabelTextFont LabelLarge` (agree). Every column
 *   (font/line-height/size/tracking/weight) is addressable and the hub's `type`
 *   TYPOGRAPHY row is COMPOSED from those columns at read time, so a column
 *   override reaches the exact TextStyle the Text consumes while a direct
 *   `type` override still wins. `font` is `null` — this repo's sys.type rows
 *   carry no font family (recorded fallback).
 * - **action interaction rows**: the four label-color rows are ALL primary
 *   (androidx `ActionLabelTextColor` / `ActionHoverLabelTextColor` /
 *   `ActionFocusLabelTextColor` / `ActionPressedLabelTextColor` agree — the
 *   label never changes hue, but the rows are separate leaves so a theme CAN
 *   differentiate them), and the six state-layer rows are primary at
 *   `md.sys.state.(hover|focus|pressed).state-layer-opacity` (0.08 / 0.1 / 0.1).
 *
 * `legacyDelta.richPalette` (spec-forced visual change, NOT an androidx delta):
 * the pre-rebuild pill used inverse-surface / inverse-on-surface /
 * inverse-primary; the CURRENT hub set and androidx v0_210 both publish
 * surface-container / on-surface-variant / primary.
 *
 * ## Leaf contracts
 *
 * The three Text color slots (subhead/supportingText/action.labelText) and the
 * per-state `label-text.color` rows are `AnimatedColor`. The container feeds
 * the pill's View `backgroundColor` and the caret's animatable paint, but ALSO
 * the `stateLayerBackground(...)` hover/focus composites over the action row,
 * and the action state layer feeds those composites plus the `withAlpha`
 * pressed ripple and the ink — so the container and the state-layer colors stay
 * `StaticColor`. `container.elevation`'s value is the nsh `ElevationRow`
 * (dp + boxShadow) so the component can re-tint the themed level; the
 * state-layer `opacity` leaves are the sys rows.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type { BaseTheme, ElevationRow } from "../../foundation/material-theme";
import type { CornerToken, TypeRole } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub's `label-text.*` / `subhead.*` / `supporting-text.*` type rows. */
export interface RichTooltipTextTokenContract {
  color: AnimatedColor;
  /** null: this repo's sys.type rows carry no font-family value. */
  font: string | null;
  lineHeight: number;
  size: number;
  tracking: number;
  weight: NonNullable<TextStyle["fontWeight"]>;
  type: TextStyle;
}

/** One interaction row of the action (label color + state layer). */
export interface RichTooltipActionStateTokenContract {
  labelText: { color: AnimatedColor };
  stateLayer: { color: StaticColor; opacity: number };
}

/** `md.comp.rich-tooltip.*` — the rich Tooltip's PUBLIC value contract. */
export interface RichTooltipTokenContract {
  container: {
    color: StaticColor;
    elevation: ElevationRow;
    shadowColor: StaticColor;
    shape: CornerToken;
  };
  subhead: RichTooltipTextTokenContract;
  supportingText: RichTooltipTextTokenContract;
  action: {
    labelText: RichTooltipTextTokenContract;
    hover: RichTooltipActionStateTokenContract;
    focus: RichTooltipActionStateTokenContract;
    pressed: RichTooltipActionStateTokenContract;
  };
}

/** The seven `*.label-text.*` / `subhead.*` / `supporting-text.*` rows for one
 * type role. `columns` selects this row from the component's own resolved
 * tree, so the `type` aggregate is built from the SAME nodes a theme can
 * override one at a time. */
function textRow(
  role: TypeRole,
  color: "onSurfaceVariant" | "primary",
  columns: (comp: unknown) => TypeColumnNodes,
): ComponentDefaults<RichTooltipTextTokenContract> {
  return {
    // STATIC role reference, resolved in the scope that reads the row.
    color: (md) => md.sys.color[color],
    // No font family in sys.type (recorded fallback).
    font: null,
    lineHeight: derive((md) => md.sys.type[role]().lineHeight as number),
    size: derive((md) => md.sys.type[role]().fontSize as number),
    tracking: derive((md) => md.sys.type[role]().letterSpacing as number),
    weight: derive(
      (md) => md.sys.type[role]().fontWeight as NonNullable<TextStyle["fontWeight"]>,
    ),
    // The hub's TYPOGRAPHY row: its own five columns, read back from this
    // component's tree.
    type: derive((md, comp) => textStyleFromColumns(md.sys.type[role](), columns(comp))),
  };
}

/** The subhead row's columns inside `comp.richTooltip.*`. */
const subheadColumns = (comp: unknown) =>
  (comp as { subhead: TypeColumnNodes }).subhead;
/** The supporting-text row's columns inside `comp.richTooltip.*`. */
const supportingColumns = (comp: unknown) =>
  (comp as { supportingText: TypeColumnNodes }).supportingText;
/** The action label row's columns inside `comp.richTooltip.*`. */
const actionColumns = (comp: unknown) =>
  (comp as { action: { labelText: TypeColumnNodes } }).action.labelText;

/** One action interaction row (the label stays primary in every state; the
 * layer carries the sys opacity row). */
function actionState(
  state: "hover" | "focus" | "pressed",
): ComponentDefaults<RichTooltipActionStateTokenContract> {
  return {
    labelText: { color: (md) => md.sys.color.primary },
    stateLayer: {
      color: (md) => md.sys.color.primary,
      opacity: (md) => md.sys.state[state].stateLayerOpacity,
    },
  };
}

/** `md.comp.rich-tooltip.*` — the rich Tooltip's token definitions, CHECKED
 * against the contract above. */
export const RICH_TOOLTIP_TOKENS: ComponentDefaults<RichTooltipTokenContract> = {
  container: {
    // STATIC: the hover/focus composites blend the state layers INTO this
    // fill (stateLayerBackground), so it cannot animate.
    color: (md) => md.sys.color.surfaceContainer,
    // md.sys.elevation.level2 — the ROW (dp + boxShadow), so the component can
    // re-tint the baked shadow layers with container.shadowColor.
    elevation: (md: BaseTheme) => md.sys.elevation.level2,
    // md.sys.color.shadow is not in the baseline scheme; `scrim` (black) is the
    // documented substitute — shadowWithColor re-tints the elevation from it.
    shadowColor: (md) => md.sys.color.scrim,
    shape: "medium",
  },
  // title-small, on-surface-variant.
  subhead: textRow("titleSmall", "onSurfaceVariant", subheadColumns),
  // body-medium (legacyDelta.richBodyType: the pre-rebuild body-small),
  // on-surface-variant.
  supportingText: textRow("bodyMedium", "onSurfaceVariant", supportingColumns),
  action: {
    // label-large, primary; the four label-color rows agree on primary in the
    // hub's values, but stay separate leaves (enabled here, per-state below).
    labelText: textRow("labelLarge", "primary", actionColumns),
    hover: actionState("hover"),
    focus: actionState("focus"),
    pressed: actionState("pressed"),
  },
};
