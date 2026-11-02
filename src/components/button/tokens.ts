/**
 * The Button family's component tokens (md.comp.button.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.primary`, resolved in the scope that reads the
 * button) or an explicit DERIVATION
 * (`derive((md) => withAlpha(md.sys.color.onSurface(), 0.38))` → the disabled
 * content), and every non-color value is an nsh-native literal or a live
 * reference (`md.sys.shape.corner.*`, `md.sys.typescale.*`, `md.sys.motion.*`).
 *
 * ## Two token groups
 *
 * - **variant rows** (`<variant>.*`) — the color columns and, still read
 *   directly from ./tokens.json, each variant's elevation set;
 * - **size rows** (`<size>.*`, `xsmall`…`xlarge`) — the hub's LENGTH / SHAPE /
 *   TYPOGRAPHY columns: container height and corners, the padding/icon spaces,
 *   the outlined stroke width, the label TextStyle and the pressed-corner
 *   spring. Multi-word segments are camelCased (`labelText`), the repo's
 *   established spelling for spec IDs like `label-text`.
 *
 * The `size` PROP keeps its short spelling (`xs`…`xl`); BUTTON_SIZE_TOKENS is
 * the one mapping to the spec's token row names.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive button token sets (hub
 * `components/buttons/specs.md` snapshot 2026-05-21, cross-checked against
 * androidx material3 tokens v0_11_0: `ButtonTokens.kt` +
 * `{Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt` and
 * `ToggleButton.kt`). The hub wins on conflicts; deltas are recorded here,
 * never silently merged.
 *
 * - **filled/tonal/elevated**: disabled container `on-surface` @0.10, disabled
 *   content `on-surface` @0.38. androidx v0_11_0 uses `OnSurfaceVariant` @0.38
 *   for the disabled content — the hub says on-surface, hub applied.
 * - **outlined**: the border is `outline-variant` (baseline M3 used `outline`;
 *   the hub token supersedes it). A SELECTED outlined toggle fills
 *   `inverse-surface` and drops the border (androidx
 *   `OutlinedToggleButtonDefaults.border` returns null when checked); its
 *   disabled container is `on-surface` @0.10, so it FILLS when it disables
 *   selected instead of going transparent.
 * - **text**: content is `primary` (androidx v0_11_0 `TextButtonTokens` label
 *   is `OnSurfaceVariant`; the hub says primary — hub applied, a live
 *   divergence between the two sources). There is no toggle text button (the
 *   hub states it; androidx has no selected rows either), so `toggle.on` is
 *   false and `selected` is a documented no-op.
 * - **toggle rest colors differ from the default ones**: a toggle-filled button
 *   rests `surface-container` / `on-surface-variant` (androidx
 *   `ToggleButtonDefaults.colors` agrees), and toggle-tonal/elevated rest on
 *   their own default rows with `secondary`/`primary` when selected.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.button.<variant>.{container,labelText,icon,outline}.…
 *   md.comp.button.<variant>.disabled.{container,labelText,icon,outline}.…
 *   md.comp.button.<variant>.{hovered,focused,pressed}.stateLayer.{color,opacity}
 *   md.comp.button.<variant>.{hovered,focused,pressed}.{container,labelText,icon}
 *   md.comp.button.<variant>.{selected,unselected}.{container,labelText,icon,
 *                               outline,disabled,…}
 *   md.comp.button.<variant>.toggle.on                       (library switch)
 *   md.comp.button.<size>.container.{height,shape.round,shape.square}
 *   md.comp.button.<size>.selected.container.shape.{round,square}
 *   md.comp.button.<size>.pressed.container.{shape,cornerSize.motion.spring.*}
 *   md.comp.button.<size>.{leadingSpace,trailingSpace,iconLabelSpace,labelText}
 *   md.comp.button.<size>.icon.size / outlined.outline.width
 *
 * The multi-word segments are the hub ids camelCased (`label-text` →
 * `labelText`, `state-layer` → `stateLayer`); the hub prints the same row set
 * as `md.comp.button.<variant>.*`, so the variant stays the fourth segment.
 * `toggle.on` is the one library-extension leaf: it carries the hub's "there
 * is no toggle text button" fact so the renderer can ask the definition.
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contract is `ButtonTokenContract` below (declared before
 * the defaults; `BUTTON_TOKENS` is checked against it). `outline.color` is the
 * family's only ANIMATED leaf: its sole consumer is the View's `borderColor`,
 * which nsh animates, so a theme override may supply an `AnimatedNode`
 * (`null` = no border in that row). Every other color leaf stays
 * `StaticColor`: the container feeds the pre-composited `blend(...)` state
 * backgrounds, `labelText` the Text and `icon` the Canvas-drawn Icon, the
 * state layer goes through `withAlpha` (the Android ripple color), the ripple
 * ink and the loading spinner. The disabled rows keep their `.color` and
 * `.opacity` as SEPARATE tokens (the hub's shape); the renderer composes them
 * with `withAlpha` at read time.
 */

import type { TextStyle } from "nsh";

import type { ButtonSize, ButtonVariant } from "./index";
import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, ElevationRow, TokenNode } from "../../foundation/material-theme";
import { typeStyleFrom } from "../../foundation/theme";
import type {
  CornerToken,
  ElevationLevel,
  RoleName,
  SpringToken,
  TypeRole,
} from "../../foundation/theme";
import buttonData from "./tokens.json";

/** The non-color columns of one variant row in ./tokens.json — the
 * elevation set and whether the variant has a toggle at all. */
export interface VariantData {
  elevation: {
    rest: ElevationLevel;
    focus: ElevationLevel;
    pressed: ElevationLevel;
    disabled?: ElevationLevel;
  };
  hoverElevation?: { level: string; status: string };
  hasToggle: boolean;
}

/** The design data, typed (JSON values arrive widened; the cast documents the
 * schema, which the token tests review). */
export const BUTTON_VARIANTS = buttonData.variant as unknown as Record<
  ButtonVariant,
  VariantData
>;

/** One size row of ./tokens.json (`md.comp.button.<size>.*`). */
export interface ButtonSizeData {
  height: number;
  outlineWidth: number;
  typeRole: TypeRole;
  iconSize: number;
  shapeRound: CornerToken | "full";
  shapeSquare: CornerToken | "full";
  leadingSpace: number;
  trailingSpace: number;
  iconLabelSpace: number;
  pressedShape: CornerToken | "full";
  pressSpring: SpringToken;
  selectedShapeRound: CornerToken | "full";
  selectedShapeSquare: CornerToken | "full";
}

/** The design data for the five Expressive sizes. */
export const BUTTON_SIZES = buttonData.size as unknown as Record<ButtonSize, ButtonSizeData>;

/** The spec's size row names (`md.comp.button.small`), keyed by the library's
 * public `size` prop. The prop spelling stays (`xs`…`xl`); the TOKEN path
 * follows the hub. */
export type ButtonSizeToken = "xsmall" | "small" | "medium" | "large" | "xlarge";

/** `size` prop → `md.comp.button.<size>` address. */
export const BUTTON_SIZE_TOKENS: Readonly<Record<ButtonSize, ButtonSizeToken>> = {
  xs: "xsmall",
  sm: "small",
  md: "medium",
  lg: "large",
  xl: "xlarge",
};

/** One size row's PUBLIC contract: the spec's LENGTH / SHAPE / TYPOGRAPHY
 * tokens for a button size, as nsh-native values.
 *
 * - `container.height`, the spaces, `icon.size` and `outlined.outline.width`
 *   are point lengths (`LengthValue` → a number in a style).
 * - `container.shape.*` and `pressed.container.shape` are the resolved
 *   `borderRadius` numbers in pt, so the nsh style channel consumes them
 *   directly (a named `md.sys.shape.corner.*` default stays a reference, so a
 *   theme override of the sys corner still reaches the button).
 * - `labelText` is the full nsh `TextStyle` aggregate (`typeStyleFrom(md, role)`).
 * - `pressed.container.cornerSize.motion.spring.*` keeps the SPEC's damping
 *   FRACTION (androidx convention); `springTransition`/`springConfig` convert
 *   it to the channel nsh needs.
 */
export interface ButtonSizeTokenContract {
  readonly container: {
    readonly height: number;
    readonly shape: { readonly round: number; readonly square: number };
  };
  readonly selected: {
    readonly container: {
      readonly shape: { readonly round: number; readonly square: number };
    };
  };
  readonly pressed: {
    readonly container: {
      readonly shape: number;
      readonly cornerSize: {
        readonly motion: {
          readonly spring: { readonly stiffness: number; readonly damping: number };
        };
      };
    };
  };
  readonly outlined: { readonly outline: { readonly width: number } };
  readonly icon: { readonly size: number };
  readonly iconLabelSpace: number;
  readonly leadingSpace: number;
  readonly trailingSpace: number;
  readonly labelText: TextStyle;
}

/** A corner default: `full` is half the row's own container height (the
 * renderer's clamp target), a named corner stays a live `md.sys.shape.corner`
 * reference. */
function cornerDefault(
  shape: CornerToken | "full",
  height: number,
): number | ((md: BaseTheme) => TokenNode<number>) {
  if (shape === "full") return height / 2;
  return (md) => md.sys.shape.corner[shape];
}

/** The `md.comp.button.<size>.*` definition of one size row. */
function sizeTokens(size: ButtonSize): ComponentDefaults<ButtonSizeTokenContract> {
  const s = BUTTON_SIZES[size];
  return {
    container: {
      height: s.height,
      shape: {
        round: cornerDefault(s.shapeRound, s.height),
        square: cornerDefault(s.shapeSquare, s.height),
      },
    },
    selected: {
      container: {
        shape: {
          round: cornerDefault(s.selectedShapeRound, s.height),
          square: cornerDefault(s.selectedShapeSquare, s.height),
        },
      },
    },
    pressed: {
      container: {
        shape: cornerDefault(s.pressedShape, s.height),
        cornerSize: {
          motion: {
            // The hub's pressed-corner spring rows reference
            // md.sys.motion.spring.fast.spatial — the canonical hub path, one
            // live reference, never a copied number. Every size row's
            // pressSpring is fastSpatial (./tokens.json).
            spring: {
              stiffness: (md) => md.sys.motion.spring.fast.spatial.stiffness,
              damping: (md) => md.sys.motion.spring.fast.spatial.damping,
            },
          },
        },
      },
    },
    outlined: { outline: { width: s.outlineWidth } },
    icon: { size: s.iconSize },
    iconLabelSpace: s.iconLabelSpace,
    leadingSpace: s.leadingSpace,
    trailingSpace: s.trailingSpace,
    labelText: derive((md) => typeStyleFrom(md, s.typeRole)),
  };
}

/** One ENABLED row's PUBLIC contract: the spec's `container.*`, `label-text.*`,
 * `icon.*` and (variants with a border) `outline.*` leaves.
 *
 * `outline` is the family's only ANIMATED leaf: its sole consumer is the
 * View's `borderColor`, which nsh animates, so a theme override may supply an
 * `AnimatedNode`. Every other leaf is `StaticColor`: the container feeds the
 * pre-composited `blend(...)` state-layer backgrounds, and the label/icon
 * colors are read by the Text and the Canvas Icon.
 *
 * `container.elevation` is the whole `md.sys.elevation.level*` row (dp + the
 * nsh `boxShadow` channel), resolved through a live reference so a sys
 * elevation override reaches every button. */
export interface ButtonRowContract {
  readonly container: {
    /** `null` = transparent container (outlined/text). */
    readonly color: StaticColor | null;
    readonly elevation: ElevationRow;
  };
  readonly labelText: { readonly color: StaticColor };
  readonly icon: { readonly color: StaticColor };
  /** `color: null` = the variant has no border in this row. */
  readonly outline: { readonly color: AnimatedColor | null };
}

/** A DISABLED row: the spec splits the color and its `.opacity` into two
 * leaves (`disabled.container.color` + `.opacity`). Composing them is the
 * renderer's job (`withAlpha`), so the token values stay pure design data. */
export interface ButtonDisabledContract extends ButtonRowContract {
  readonly container: {
    readonly color: StaticColor | null;
    readonly elevation: ElevationRow;
    readonly opacity: number;
  };
  readonly labelText: { readonly color: StaticColor; readonly opacity: number };
  readonly icon: { readonly color: StaticColor; readonly opacity: number };
}

/** One interaction row (`hovered` / `focused` / `pressed`): the state layer's
 * color and opacity as separate tokens (the hub's shape), plus the state's
 * container elevation. */
export interface ButtonInteractionContract {
  readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
  readonly container: { readonly elevation: ElevationRow };
  readonly labelText: { readonly color: StaticColor };
  readonly icon: { readonly color: StaticColor };
}

/** The enabled state set: the base row plus its three interaction rows. The
 * `selected` / `unselected` toggle sets use the same shape. */
export interface ButtonStateSetContract extends ButtonRowContract {
  readonly hovered: ButtonInteractionContract;
  readonly focused: ButtonInteractionContract;
  readonly pressed: ButtonInteractionContract;
}

/** A toggle state set. Its disabled row is built from the set's own border
 * rule, so the outlined SELECTED toggle fills and drops the border (hub
 * `md.comp.button.outlined.selected.disabled.*`) while the other sets reduce
 * to the variant's own disabled row. */
export interface ButtonToggleStateContract extends ButtonStateSetContract {
  readonly disabled: ButtonDisabledContract;
}

/** One variant's `md.comp.button.<variant>.*` contract: the enabled row, its
 * interactions, the disabled row and the two toggle sets. `toggle.on` is the
 * library's own switch for "this variant has toggle rows" (the hub states
 * there is no toggle text button) — it is not a spec token. */
export interface ButtonVariantContract extends ButtonStateSetContract {
  readonly disabled: ButtonDisabledContract;
  readonly selected: ButtonToggleStateContract;
  readonly unselected: ButtonToggleStateContract;
  readonly toggle: { readonly on: boolean };
}

/** `md.comp.button.*` — the Button family's PUBLIC value contract, the single
 * source for the component read (`useCompTokens<ButtonTokenContract>`), the
 * resolver tree (`ComponentTokenTree<ButtonTokenContract>`), the app's
 * `md.comp.button.*` and its overrides. Never derived from `typeof
 * BUTTON_TOKENS`. */
export interface ButtonTokenContract {
  filled: ButtonVariantContract;
  tonal: ButtonVariantContract;
  elevated: ButtonVariantContract;
  outlined: ButtonVariantContract;
  text: ButtonVariantContract;
  xsmall: ButtonSizeTokenContract;
  small: ButtonSizeTokenContract;
  medium: ButtonSizeTokenContract;
  large: ButtonSizeTokenContract;
  xlarge: ButtonSizeTokenContract;
}

/** The color roles of one row's definition (the design data is the values;
 * this is only the shape the builders share). */
interface RowSpec {
  container: RoleName | null;
  labelText: RoleName;
  icon: RoleName;
  stateLayer: RoleName;
  outline: RoleName | null;
  elevation: ElevationLevel;
}

/** A reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A reference to one `md.sys.elevation.level*` row. */
function elevationRef(level: ElevationLevel) {
  return (md: BaseTheme) => md.sys.elevation[level];
}

/** The enabled row of an interaction set. */
function row(spec: RowSpec): ComponentDefaults<ButtonRowContract> {
  return {
    container: {
      color: spec.container === null ? null : colorRef(spec.container),
      elevation: elevationRef(spec.elevation),
    },
    labelText: { color: colorRef(spec.labelText) },
    icon: { color: colorRef(spec.icon) },
    outline: {
      color: spec.outline === null ? null : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  };
}

/** The disabled row: on-surface at the spec's 0.10 / 0.38 opacities, keeping
 * the variant's own border and (level0) elevation. `filled` is false for the
 * OUTLINED (unselected) row — the hub lists its `.opacity` 0.1 but no
 * `.container.color`, i.e. the container stays transparent and only the
 * border remains; every other disabled row fills on-surface @0.10. */
function disabledRow(
  spec: RowSpec,
  level: ElevationLevel,
  filled = true,
): ComponentDefaults<ButtonDisabledContract> {
  return {
    container: {
      color: filled ? colorRef("onSurface") : null,
      elevation: elevationRef(level),
      opacity: 0.1,
    },
    labelText: { color: colorRef("onSurface"), opacity: 0.38 },
    icon: { color: colorRef("onSurface"), opacity: 0.38 },
    outline: {
      color: spec.outline === null ? null : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  };
}

/** The hub's state name for an interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: "hover", focused: "focus", pressed: "pressed" } as const;

/** One interaction row: the state layer is a color + an opacity TOKEN (read
 * from `md.sys.state.<state>.stateLayerOpacity`), so a theme can restyle one
 * state without touching the others. */
function interaction(
  spec: RowSpec,
  state: keyof typeof STATE_KEY,
): ComponentDefaults<ButtonInteractionContract> {
  return {
    stateLayer: {
      color: colorRef(spec.stateLayer),
      opacity: (md) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    container: { elevation: elevationRef(spec.elevation) },
    labelText: { color: colorRef(spec.labelText) },
    icon: { color: colorRef(spec.icon) },
  };
}

/** The enabled state set of one row. `hovered` elevation follows the rest
 * level: the hub marks its hovered elevation row "No longer part of the design
 * spec", so the resting depth is used rather than inventing a lift. */
function stateSet(
  spec: RowSpec,
  elev: VariantData["elevation"],
): ComponentDefaults<ButtonStateSetContract> {
  return {
    ...row(spec),
    hovered: interaction({ ...spec, elevation: elev.rest }, "hovered"),
    focused: interaction({ ...spec, elevation: elev.focus }, "focused"),
    pressed: interaction({ ...spec, elevation: elev.pressed }, "pressed"),
  };
}

/** The enabled state set of one row for a SPECIFIC variant's elevation set. */
function stateSetFor(
  spec: RowSpec,
  elev: VariantData["elevation"],
): ComponentDefaults<ButtonStateSetContract> {
  return stateSet(spec, elev);
}

/** One variant whose elevation set comes from `BUTTON_VARIANTS[variant]`. */
function variantFor(
  variant: ButtonVariant,
  spec: RowSpec,
  unselected: RowSpec,
  selected: RowSpec,
  outlinedDisabled = true,
): ComponentDefaults<ButtonVariantContract> {
  const elev = BUTTON_VARIANTS[variant].elevation;
  return {
    ...stateSetFor(spec, elev),
    disabled: disabledRow(spec, elev.disabled ?? "level0", outlinedDisabled),
    unselected: toggleSetFor(unselected, elev, outlinedDisabled),
    // A SELECTED outlined toggle fills on-surface when it disables, so its
    // disabled container is always filled.
    selected: toggleSetFor(selected, elev),
    toggle: { on: BUTTON_VARIANTS[variant].hasToggle },
  };
}

/** One toggle set: its enabled/interaction rows plus a disabled row built from
 * the set's own border rule. */
function toggleSetFor(
  spec: RowSpec,
  elev: VariantData["elevation"],
  disabledFilled = true,
): ComponentDefaults<ButtonToggleStateContract> {
  return {
    ...stateSetFor(spec, elev),
    disabled: disabledRow(spec, elev.disabled ?? "level0", disabledFilled),
  };
}

/** The role sets of the five variants, transcribed from the hub color tables
 * (see the header for the source rulings on every divergent row). */
const FILLED = { container: "primary", labelText: "onPrimary", icon: "onPrimary", stateLayer: "onPrimary", outline: null } as const;
const FILLED_UNSELECTED = { container: "surfaceContainer", labelText: "onSurfaceVariant", icon: "onSurfaceVariant", stateLayer: "onSurfaceVariant", outline: null } as const;
const TONAL = { container: "secondaryContainer", labelText: "onSecondaryContainer", icon: "onSecondaryContainer", stateLayer: "onSecondaryContainer", outline: null } as const;
const TONAL_SELECTED = { container: "secondary", labelText: "onSecondary", icon: "onSecondary", stateLayer: "onSecondary", outline: null } as const;
const ELEVATED = { container: "surfaceContainerLow", labelText: "primary", icon: "primary", stateLayer: "primary", outline: null } as const;
const ELEVATED_SELECTED = { container: "primary", labelText: "onPrimary", icon: "onPrimary", stateLayer: "onPrimary", outline: null } as const;
const OUTLINED = { container: null, labelText: "onSurfaceVariant", icon: "onSurfaceVariant", stateLayer: "onSurfaceVariant", outline: "outlineVariant" } as const;
const OUTLINED_SELECTED = { container: "inverseSurface", labelText: "inverseOnSurface", icon: "inverseOnSurface", stateLayer: "inverseOnSurface", outline: null } as const;
const TEXT = { container: null, labelText: "primary", icon: "primary", stateLayer: "primary", outline: null } as const;

/** `md.comp.button.*` — the Button family's token definitions, CHECKED
 * against the contract above (a wrong or missing default is a compile
 * error; the public type never comes from `typeof BUTTON_TOKENS`). */
export const BUTTON_TOKENS: ComponentDefaults<ButtonTokenContract> = {
  xsmall: sizeTokens("xs"),
  small: sizeTokens("sm"),
  medium: sizeTokens("md"),
  large: sizeTokens("lg"),
  xlarge: sizeTokens("xl"),
  filled: variantFor(
    "filled",
    { ...FILLED, elevation: "level0" },
    { ...FILLED_UNSELECTED, elevation: "level0" },
    { ...FILLED, elevation: "level0" },
  ),
  tonal: variantFor(
    "tonal",
    { ...TONAL, elevation: "level0" },
    { ...TONAL, elevation: "level0" },
    { ...TONAL_SELECTED, elevation: "level0" },
  ),
  elevated: variantFor(
    "elevated",
    { ...ELEVATED, elevation: "level1" },
    { ...ELEVATED, elevation: "level1" },
    { ...ELEVATED_SELECTED, elevation: "level1" },
  ),
  outlined: variantFor(
    "outlined",
    { ...OUTLINED, elevation: "level0" },
    { ...OUTLINED, elevation: "level0" },
    { ...OUTLINED_SELECTED, elevation: "level0" },
    false, // outlined disabled: transparent container, border remains
  ),
  // The hub: "There is no toggle text button". The rows exist so the tree's
  // shape is uniform; `toggle.on` is false, so they are never read.
  text: variantFor(
    "text",
    { ...TEXT, elevation: "level0" },
    { ...TEXT, elevation: "level0" },
    { ...TEXT, elevation: "level0" },
  ),
};
