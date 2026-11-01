/**
 * The Snackbar's component tokens (`md.comp.snackbar.*`).
 *
 * All 40 hub rows are DEFINITIONS here, named as the spec spells them
 * (multi-word ids camelCased):
 *
 *   md.comp.snackbar.container.{color,shadow-color,elevation,shape}
 *   md.comp.snackbar.with-single-line.container.height
 *   md.comp.snackbar.with-two-lines.container.height
 *   md.comp.snackbar.action.label-text.{type,color,font,line-height,size,
 *                                      tracking,weight}
 *   md.comp.snackbar.icon.{color,size}
 *   md.comp.snackbar.supporting-text.{type,color,font,line-height,size,
 *                                     tracking,weight}
 *   md.comp.snackbar.action.<hover|focus|pressed>.
 *       {label-text.color,state-layer.{color,opacity}}
 *   md.comp.snackbar.icon.<hover|focus|pressed>.
 *       {state-layer.{color,opacity},icon.color}
 *
 * ## Where the tables come from
 *
 * Hub `components/snackbar/specs.md` snapshot 2026-05-18 (exactly 40 rows),
 * cross-checked against androidx material3 `Snackbar.kt` + `SnackbarHost.kt` +
 * `tokens/SnackbarTokens.kt` (v0_103). The hub wins; deltas recorded:
 *
 * - **container**: `inverse-surface`, opaque; elevation level 3; shape
 *   corner-extra-small; 48dp single-line / 68dp two-line heights. Both height
 *   rows are consumed: the pill measures the supporting text's laid-out lines
 *   (`onTextLayout`) and selects `withTwoLines` past one line (androidx
 *   Snackbar.kt's `isOneLine` measurement).
 * - **container.shadow-color** is `md.sys.color.shadow`, a role this repo's
 *   baseline scheme does not carry (sys.json: the shadow color is baked into
 *   the `elevation` boxShadow strings; the scheme's `scrim` is the documented
 *   substitute). CONSUMED: `shadowWithColor(elevation.boxShadow, …)` re-tints
 *   every elevation layer's rgb channels from this row while keeping its
 *   offset/blur/spread/alpha, so a themed shadow color paints.
 * - **action label / icon**: `inverse-primary` label (all states),
 *   `inverse-on-surface` close icon (all states) with the hub's per-state
 *   state-layer color AND sys opacity rows. legacyDelta: the pre-rebuild
 *   action layered inverse-on-surface; the rebuilt action layers
 *   inverse-primary.
 * - **type rows**: action = label-large, supporting text = body-medium; each
 *   column (font/line-height/size/tracking/weight) is addressable, and the
 *   hub's `type` TYPOGRAPHY row is COMPOSED from those columns at read time
 *   (the hub defines it as their aggregate), so a column override reaches the
 *   exact TextStyle the Text consumes while a direct `type` override still
 *   wins. `font` is `null` — this repo's sys.type rows carry no font family
 *   (recorded fallback); the aggregate keeps the base style's remaining
 *   fields.
 *
 * ## Leaf contracts
 *
 * The two Text color slots (`supportingText.color`, `action.labelText.color`)
 * and the per-state `label-text.color` rows are `AnimatedColor`. The pill
 * fill, state layers and icon paint feed static composites
 * (`stateLayerBackground`, `withAlpha`, the icon Canvas), so they stay
 * `StaticColor`. `container.elevation`'s value is the nsh `ElevationRow`
 * (dp + boxShadow) so `elevationStyle` reads the themed level.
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
import data from "./tokens.json";

/** The non-color data in ./tokens.json (the single numeric source). */
interface SnackbarData {
  container: {
    shape: CornerToken;
    height: { singleLine: number; twoLines: number };
  };
  icon: { size: number };
}

const DATA = data as unknown as SnackbarData;

/** One interaction row of the action (label color + state layer). */
export interface SnackbarActionStateTokenContract {
  labelText: { color: AnimatedColor };
  stateLayer: { color: StaticColor; opacity: number };
}

/** One interaction row of the close icon. */
export interface SnackbarIconStateTokenContract {
  /** The icon's own per-state color (all rows inverse-on-surface today). */
  icon: { color: StaticColor };
  stateLayer: { color: StaticColor; opacity: number };
}

/** The hub's `label-text.*` / `supporting-text.*` type rows. */
export interface SnackbarTextTokenContract {
  color: AnimatedColor;
  /** null: this repo's sys.type rows carry no font-family value. */
  font: string | null;
  lineHeight: number;
  size: number;
  tracking: number;
  weight: NonNullable<TextStyle["fontWeight"]>;
  type: TextStyle;
}

/** `md.comp.snackbar.*` — the Snackbar's PUBLIC value contract. */
export interface SnackbarTokenContract {
  container: {
    color: StaticColor;
    shadowColor: StaticColor;
    elevation: ElevationRow;
    shape: CornerToken;
  };
  withSingleLine: { container: { height: number } };
  withTwoLines: { container: { height: number } };
  action: {
    labelText: SnackbarTextTokenContract;
    hover: SnackbarActionStateTokenContract;
    focus: SnackbarActionStateTokenContract;
    pressed: SnackbarActionStateTokenContract;
  };
  icon: {
    color: StaticColor;
    size: number;
    hover: SnackbarIconStateTokenContract;
    focus: SnackbarIconStateTokenContract;
    pressed: SnackbarIconStateTokenContract;
  };
  supportingText: SnackbarTextTokenContract;
}

/** The seven `*.label-text.*` / `*.supporting-text.*` rows for one type
 * role. `columns` selects this row from the component's own resolved tree, so
 * the `type` aggregate is built from the SAME nodes the renderer can override
 * one at a time. */
function textRow(
  role: TypeRole,
  color: "inversePrimary" | "inverseOnSurface",
  columns: (comp: unknown) => TypeColumnNodes,
): ComponentDefaults<SnackbarTextTokenContract> {
  return {
    color: (md) => md.sys.color[color],
    font: null,
    lineHeight: derive((md) => md.sys.type[role]().lineHeight as number),
    size: derive((md) => md.sys.type[role]().fontSize as number),
    tracking: derive((md) => md.sys.type[role]().letterSpacing as number),
    weight: derive(
      (md) => md.sys.type[role]().fontWeight as NonNullable<TextStyle["fontWeight"]>,
    ),
    type: derive((md, comp) => textStyleFromColumns(md.sys.type[role](), columns(comp))),
  };
}

/** The action row's columns inside `comp.snackbar.*`. */
const actionColumns = (comp: unknown) =>
  (comp as { action: { labelText: TypeColumnNodes } }).action.labelText;
/** The supporting-text row's columns inside `comp.snackbar.*`. */
const supportingColumns = (comp: unknown) =>
  (comp as { supportingText: TypeColumnNodes }).supportingText;

const STATE_KEY = { hover: "hover", focus: "focus", pressed: "pressed" } as const;

/** One action interaction row (the label stays inverse-primary; the layer
 * carries the sys opacity row). */
function actionState(state: keyof typeof STATE_KEY): ComponentDefaults<SnackbarActionStateTokenContract> {
  return {
    labelText: { color: (md) => md.sys.color.inversePrimary },
    stateLayer: {
      color: (md) => md.sys.color.inversePrimary,
      opacity: (md) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  };
}

/** One icon interaction row. */
function iconState(state: keyof typeof STATE_KEY): ComponentDefaults<SnackbarIconStateTokenContract> {
  return {
    icon: { color: (md) => md.sys.color.inverseOnSurface },
    stateLayer: {
      color: (md) => md.sys.color.inverseOnSurface,
      opacity: (md) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  };
}

/** `md.comp.snackbar.*` — the Snackbar's token definitions, CHECKED against
 * the contract above. */
export const SNACKBAR_TOKENS: ComponentDefaults<SnackbarTokenContract> = {
  container: {
    // STATIC: the hover/focus composites blend the state layers INTO this
    // fill (stateLayerBackground), so it cannot animate.
    color: (md) => md.sys.color.inverseSurface,
    // md.sys.color.shadow is not in the baseline scheme; the elevation's
    // baked shadows stand and `scrim` is the recorded substitute.
    shadowColor: (md) => md.sys.color.scrim,
    elevation: (md: BaseTheme) => md.sys.elevation.level3,
    shape: DATA.container.shape,
  },
  withSingleLine: { container: { height: DATA.container.height.singleLine } },
  withTwoLines: { container: { height: DATA.container.height.twoLines } },
  action: {
    labelText: textRow("labelLarge", "inversePrimary", actionColumns),
    hover: actionState("hover"),
    focus: actionState("focus"),
    pressed: actionState("pressed"),
  },
  icon: {
    color: (md) => md.sys.color.inverseOnSurface,
    size: DATA.icon.size,
    hover: iconState("hover"),
    focus: iconState("focus"),
    pressed: iconState("pressed"),
  },
  supportingText: textRow("bodyMedium", "inverseOnSurface", supportingColumns),
};
