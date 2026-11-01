/**
 * The IconButton family's component tokens (`md.comp.icon-button.*`).
 *
 * They live in ONE namespace, exactly as the hub spells it: every variant
 * (`standard|filled|tonal|outlined`) and every size (`xsmall`…`xlarge`) is a
 * child of `md.comp.icon-button.*`, i.e. the TS path `comp.iconButton.<row>.*`.
 * `tinted` is the component-owned fifth variant (see ./index.tsx), not a hub
 * set.
 *
 * ## Names = the hub's rows
 *
 * The color groups follow the spec's OWN row names and nesting:
 *
 *   md.comp.icon-button.<variant>.{container,icon,outline}.color
 *   md.comp.icon-button.<variant>.{hovered,focused,pressed}.stateLayer.{color,opacity}
 *   md.comp.icon-button.<variant>.{hovered,focused,pressed}.icon.color
 *   md.comp.icon-button.<variant>.disabled.{container.{color,opacity},icon.{color,opacity},outline.color}
 *   md.comp.icon-button.<variant>.<unselected|selected>.{container,icon,outline}.color
 *   md.comp.icon-button.<variant>.<unselected|selected>.{hovered,focused,pressed}.stateLayer.color
 *   md.comp.icon-button.<variant>.<unselected|selected>.disabled.{container,icon,outline}.*
 *   md.comp.icon-button.<size>.container.{height,shape.round,shape.square}
 *   md.comp.icon-button.<size>.icon.size
 *   md.comp.icon-button.<size>.<narrow|default|wide>.{leadingSpace,trailingSpace}
 *   md.comp.icon-button.<size>.selected.container.shape.{round,square}
 *   md.comp.icon-button.<size>.pressed.container.{shape,cornerSize.motion.spring.*}
 *   md.comp.icon-button.<size>.outlined.outline.width
 *
 * Multi-word hub ids are camelCased (`state-layer` → `stateLayer`,
 * `corner-size` → `cornerSize`, `leading-space` → `leadingSpace`); the mapping
 * is recorded in ./icon-button.json's `naming` block (the canonical table, so
 * a reviewer can diff TS paths against the hub without guessing).
 *
 * Rows the hub prints at VARIANT level are the nontoggle default
 * (`filled.container.color = primary`); the `unselected` / `selected` sets are
 * the TOGGLE rows (`filled.unselected.container.color = surface-container`),
 * so a caller that never passes `selected` gets the default row, not the
 * toggle-unselected one. Every toggle set also carries a `disabled` row with
 * the same shape as the variant's disabled row: the hub prints the disabled
 * rows at variant level, but the disabled value must switch with `selected`
 * (outlined's selected toggle fills while its unselected state keeps the
 * transparent container + border). ./icon-button.json's `naming.fallbacks`
 * lists exactly which of those leaves have no dedicated hub row and WHY
 * (a reuse of the variant's row), so no leaf pretends to be a spec token.
 *
 * ## Where the tables come from
 *
 * Hub `components/icon-buttons/specs.md` (snapshot 2026-05-21), cross-checked
 * against androidx material3 tokens v0_11_0
 * (`{Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt` +
 * `IconButton.kt`). The hub wins on conflicts:
 *
 * - **standard** has NO container rows (the container is invisible; only the
 *   state layer is painted) and NO disabled container row — the previous
 *   implementation's on-surface@0.10 disabled container came from a states
 *   CAPTION, not a token; it is retired. androidx also renders a transparent
 *   disabled container.
 * - **filled** default container is `primary` (icon `on-primary`); the
 *   surface-container/on-surface-variant pair is the toggle-UNSELECTED row.
 *   The deprecated `md.comp.filled-icon-button` set (the old implementation's
 *   source) is not used.
 * - **tonal** agrees with androidx on every row.
 * - **outlined** default row = transparent + `outline-variant` border; the
 *   UNSELECTED toggle repeats that, the SELECTED toggle fills
 *   `inverse-surface` and drops the border (the fill replaces it). The
 *   disabled outline stays `outline-variant` at FULL opacity per the hub
 *   token — androidx dims it to 38% (delta recorded, hub applied).
 * - **tinted** is COMPONENT-OWNED: the hub publishes four color styles, so
 *   there are no tinted rows to transcribe. The androidx-documented sample
 *   (`TintedIconButtonSample`: standard icon button with a tinted container)
 *   is transcribed as primary-container / on-primary-container unselected,
 *   primary / on-primary selected.
 *
 * ## Leaf contracts
 *
 * `outline.color` is the family's only ANIMATED leaf (View `borderColor`);
 * every other color is `StaticColor` (containers feed `blend`/`withAlpha`,
 * icons are Canvas paints, the state layer feeds `withAlpha` ripple ink).
 * Disabled rows keep `.color` and `.opacity` as separate leaves — the
 * renderer composes them with `withAlpha` at read time. State-layer
 * `opacity` is a live `md.sys.state.<state>.stateLayerOpacity` reference; the
 * hub prints it only at variant level, and each toggle set references the SAME
 * sys token (recorded as a fallback row, never a copied number).
 *
 * The size leaves are nsh-native: heights/spaces/icon sizes/stroke widths are
 * numbers from ./icon-button.json (the single numeric source, like
 * button/tokens.json), the shapes are resolved `borderRadius` numbers
 * (`full` = the row's own height / 2; a named corner stays a live
 * `md.sys.shape.corner.*` reference), and the pressed-corner spring keeps the
 * spec's two rows as live references to
 * `md.sys.motion.spring.expressive.fastSpatial`.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { CornerToken, RoleName, SpringToken } from "../../foundation/theme";
import type { IconButtonSize, IconButtonVariant } from "./index";
import data from "./icon-button.json";

/** One variant's enabled row (`container` / `icon` / `outline`). */
export interface IconButtonColorRowContract {
  container: { color: StaticColor | null };
  icon: { color: StaticColor };
  outline: { color: AnimatedColor | null };
}

/** One interaction row (`hovered` / `focused` / `pressed`): the state layer's
 * color AND opacity as separate tokens, plus the state's icon color (the hub
 * prints `hovered.icon.color` etc.; every set's state icon equals its rest
 * icon, which the tests pin). */
export interface IconButtonInteractionContract {
  stateLayer: { color: StaticColor; opacity: number };
  icon: { color: StaticColor };
}

/** The disabled row: both channels the hub splits into color + opacity, plus
 * the (possibly absent) border. */
export interface IconButtonDisabledContract {
  container: { color: StaticColor | null; opacity: number };
  icon: { color: StaticColor; opacity: number };
  outline: { color: AnimatedColor | null };
}

/** One toggle set (`unselected` / `selected`): the enabled row, its three
 * interaction rows and its disabled row (the disabled value must follow
 * `selected`). */
export interface IconButtonToggleContract extends IconButtonColorRowContract {
  hovered: IconButtonInteractionContract;
  focused: IconButtonInteractionContract;
  pressed: IconButtonInteractionContract;
  disabled: IconButtonDisabledContract;
}

/** One variant's full row set: the nontoggle default row, the three toggle
 * sets' rows and the disabled row. */
export interface IconButtonVariantContract extends IconButtonColorRowContract {
  hovered: IconButtonInteractionContract;
  focused: IconButtonInteractionContract;
  pressed: IconButtonInteractionContract;
  disabled: IconButtonDisabledContract;
  unselected: IconButtonToggleContract;
  selected: IconButtonToggleContract;
}

/** One size row's PUBLIC contract: the spec's LENGTH / SHAPE / MOTION columns
 * as nsh-native values (see the header's "Leaf contracts"). */
export interface IconButtonSizeContract {
  container: { height: number; shape: { round: number; square: number } };
  selected: { container: { shape: { round: number; square: number } } };
  pressed: {
    container: {
      shape: number;
      cornerSize: {
        motion: { spring: { stiffness: number; damping: number } };
      };
    };
  };
  outlined: { outline: { width: number } };
  icon: { size: number };
  narrow: { leadingSpace: number; trailingSpace: number };
  default: { leadingSpace: number; trailingSpace: number };
  wide: { leadingSpace: number; trailingSpace: number };
}

/** `md.comp.icon-button.*` — the IconButton family's PUBLIC value contract,
 * the single source for the component read
 * (`useCompTokens<IconButtonTokenContract>`), the resolver tree, the app's
 * `md.comp.iconButton.*` and its overrides. Never derived from `typeof
 * ICON_BUTTON_TOKENS`. */
export interface IconButtonTokenContract {
  standard: IconButtonVariantContract;
  filled: IconButtonVariantContract;
  tonal: IconButtonVariantContract;
  outlined: IconButtonVariantContract;
  tinted: IconButtonVariantContract;
  xsmall: IconButtonSizeContract;
  small: IconButtonSizeContract;
  medium: IconButtonSizeContract;
  large: IconButtonSizeContract;
  xlarge: IconButtonSizeContract;
}

/** The variants, in token order (the renderer's union). */
export const ICON_BUTTON_VARIANTS = [
  "standard",
  "filled",
  "tonal",
  "outlined",
  "tinted",
] as const satisfies readonly IconButtonVariant[];

/** The spec's size row names, keyed by the library's `size` prop. */
export type IconButtonSizeToken = "xsmall" | "small" | "medium" | "large" | "xlarge";

/** `size` prop → `md.comp.icon-button.<size>` address. */
export const ICON_BUTTON_SIZE_TOKENS: Readonly<Record<IconButtonSize, IconButtonSizeToken>> = {
  xs: "xsmall",
  sm: "small",
  md: "medium",
  lg: "large",
  xl: "xlarge",
};

/** One size row of ./icon-button.json (flat, the single numeric source). */
interface IconButtonSizeData {
  height: number;
  iconSize: number;
  narrowLeadingSpace: number;
  narrowTrailingSpace: number;
  defaultLeadingSpace: number;
  defaultTrailingSpace: number;
  wideLeadingSpace: number;
  wideTrailingSpace: number;
  shapeRound: CornerToken | "full";
  shapeSquare: CornerToken | "full";
  selectedShapeRound: CornerToken | "full";
  selectedShapeSquare: CornerToken | "full";
  pressedShape: CornerToken | "full";
  pressSpring: SpringToken;
  outlineWidth: number;
}

/** The design data, typed (JSON values arrive widened; the cast documents
 * the schema, which the token tests review). */
const SIZES = data.size as unknown as Record<IconButtonSizeToken, IconButtonSizeData>;

/** A reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A corner default: `full` resolves to half the row's own height (the nsh
 * clamp target), a named corner stays a live `md.sys.shape.corner` reference. */
function cornerDefault(
  shape: CornerToken | "full",
  height: number,
): number | ((md: BaseTheme) => TokenNode<number>) {
  if (shape === "full") return height / 2;
  return (md) => md.sys.shape.corner[shape];
}

/** The hub's state name for an interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: "hover", focused: "focus", pressed: "pressed" } as const;

/** The color roles of one row (the design data; the builders below only add
 * the spec's nesting and the shared tokens). */
interface RowSpec {
  container: RoleName | null;
  icon: RoleName;
  outline: RoleName | null;
}

/** One enabled row. The state layer references the same role the spec gives
 * that row's `state-layer.color` (identical to the icon role in every hub set). */
function row(spec: RowSpec): ComponentDefaults<IconButtonColorRowContract> {
  return {
    container: { color: spec.container === null ? null : colorRef(spec.container) },
    icon: { color: colorRef(spec.icon) },
    outline: {
      color: spec.outline === null ? null : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  };
}

/** One interaction row. The hub prints `hovered|focused|pressed.icon.color`;
 * in every set it equals that set's rest icon (pinned by the tests), so the
 * definition references the same role and keeps all four rows addressable. */
function interaction(spec: RowSpec, state: keyof typeof STATE_KEY): ComponentDefaults<IconButtonInteractionContract> {
  return {
    stateLayer: {
      color: colorRef(spec.icon),
      opacity: (md) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    icon: { color: colorRef(spec.icon) },
  };
}

/** The shared disabled CONTENT row (on-surface @0.38, hub `disabled.icon.*`). */
const DISABLED_ICON: ComponentDefaults<IconButtonDisabledContract["icon"]> = {
  color: colorRef("onSurface"),
  opacity: 0.38,
};

/** A disabled row. `container` is the hub's `disabled.container.color`:
 * on-surface@0.10 for the contained sets, `null` where the set has no
 * container row (standard, outlined unselected). `outline` is the border that
 * survives the disabled state (outlined: outline-variant at full opacity). */
function disabledRow(
  container: RoleName | null,
  outline: RoleName | null,
): ComponentDefaults<IconButtonDisabledContract> {
  return {
    container: {
      color: container === null ? null : colorRef(container),
      opacity: container === null ? 0 : 0.1,
    },
    icon: DISABLED_ICON,
    outline: {
      color: outline === null ? null : (md: BaseTheme) => md.sys.color[outline],
    },
  };
}

/** One enabled row + its interaction rows. */
function stateSet(spec: RowSpec): ComponentDefaults<
  IconButtonColorRowContract & {
    hovered: IconButtonInteractionContract;
    focused: IconButtonInteractionContract;
    pressed: IconButtonInteractionContract;
  }
> {
  return {
    ...row(spec),
    hovered: interaction(spec, "hovered"),
    focused: interaction(spec, "focused"),
    pressed: interaction(spec, "pressed"),
  };
}

/** One toggle set: its enabled/interaction rows plus a disabled row whose
 * container/border follow that toggle state. */
function toggleSet(
  spec: RowSpec,
  disabled: { container: RoleName | null; outline: RoleName | null },
): ComponentDefaults<IconButtonToggleContract> {
  return {
    ...stateSet(spec),
    disabled: disabledRow(disabled.container, disabled.outline),
  };
}

/** One variant: the nontoggle default row, the toggle sets and the disabled
 * row. `disabled` is the hub's variant-level disabled row; the toggle sets
 * repeat the same content/container roles (see the header's fallback note). */
function variant(
  spec: RowSpec,
  disabled: { container: RoleName | null; outline: RoleName | null },
  unselected: { spec: RowSpec; disabled: { container: RoleName | null; outline: RoleName | null } },
  selected: { spec: RowSpec; disabled: { container: RoleName | null; outline: RoleName | null } },
): ComponentDefaults<IconButtonVariantContract> {
  return {
    ...stateSet(spec),
    disabled: disabledRow(disabled.container, disabled.outline),
    unselected: toggleSet(unselected.spec, unselected.disabled),
    selected: toggleSet(selected.spec, selected.disabled),
  };
}

/** The role sets of the five variants, transcribed from the hub color tables
 * (see the header for the source rulings on every divergent row). */
const STANDARD = { container: null, icon: "onSurfaceVariant", outline: null } as const;
const FILLED = { container: "primary", icon: "onPrimary", outline: null } as const;
const FILLED_UNSELECTED = { container: "surfaceContainer", icon: "onSurfaceVariant", outline: null } as const;
const TONAL = { container: "secondaryContainer", icon: "onSecondaryContainer", outline: null } as const;
const TONAL_SELECTED = { container: "secondary", icon: "onSecondary", outline: null } as const;
const OUTLINED = { container: null, icon: "onSurfaceVariant", outline: "outlineVariant" } as const;
const OUTLINED_SELECTED = { container: "inverseSurface", icon: "inverseOnSurface", outline: null } as const;
const TINTED = { container: "primaryContainer", icon: "onPrimaryContainer", outline: null } as const;

/** The contained sets' disabled row: on-surface@0.10 fill (hub
 * `disabled.container.*`), no border. */
const DISABLED_CONTAINED = { container: "onSurface", outline: null } as const;
/** The standard/variant rows that keep a transparent disabled container. */
const DISABLED_TRANSPARENT = { container: null, outline: null } as const;
/** The outlined UNSELECTED disabled row: transparent container, the border
 * survives (hub `unselected.disabled.outline.color` = outline-variant). */
const DISABLED_OUTLINED = { container: null, outline: "outlineVariant" } as const;

/** One size row's definition, built from ./icon-button.json — the spec's
 * LENGTH / SHAPE / MOTION rows as nsh-native nodes. */
function sizeTokens(size: IconButtonSizeToken): ComponentDefaults<IconButtonSizeContract> {
  const s = SIZES[size];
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
            // The hub's pressed-corner rows both reference
            // md.sys.motion.spring.fast.spatial.* — one live reference each.
            spring: {
              stiffness: (md) => md.sys.motion.spring.expressive[s.pressSpring].stiffness,
              damping: (md) => md.sys.motion.spring.expressive[s.pressSpring].damping,
            },
          },
        },
      },
    },
    outlined: { outline: { width: s.outlineWidth } },
    icon: { size: s.iconSize },
    narrow: { leadingSpace: s.narrowLeadingSpace, trailingSpace: s.narrowTrailingSpace },
    default: { leadingSpace: s.defaultLeadingSpace, trailingSpace: s.defaultTrailingSpace },
    wide: { leadingSpace: s.wideLeadingSpace, trailingSpace: s.wideTrailingSpace },
  };
}

/** `md.comp.icon-button.*` — the IconButton family's token definitions,
 * CHECKED against the contract above (a wrong or missing default is a
 * compile error; the public type never comes from `typeof
 * ICON_BUTTON_TOKENS`). */
export const ICON_BUTTON_TOKENS: ComponentDefaults<IconButtonTokenContract> = {
  xsmall: sizeTokens("xsmall"),
  small: sizeTokens("small"),
  medium: sizeTokens("medium"),
  large: sizeTokens("large"),
  xlarge: sizeTokens("xlarge"),
  standard: variant(
    STANDARD,
    DISABLED_TRANSPARENT,
    { spec: STANDARD, disabled: DISABLED_TRANSPARENT },
    { spec: { container: null, icon: "primary", outline: null }, disabled: DISABLED_TRANSPARENT },
  ),
  filled: variant(
    FILLED,
    DISABLED_CONTAINED,
    { spec: FILLED_UNSELECTED, disabled: DISABLED_CONTAINED },
    { spec: FILLED, disabled: DISABLED_CONTAINED },
  ),
  tonal: variant(
    TONAL,
    DISABLED_CONTAINED,
    { spec: TONAL, disabled: DISABLED_CONTAINED },
    { spec: TONAL_SELECTED, disabled: DISABLED_CONTAINED },
  ),
  outlined: variant(
    OUTLINED,
    DISABLED_OUTLINED,
    { spec: OUTLINED, disabled: DISABLED_OUTLINED },
    { spec: OUTLINED_SELECTED, disabled: DISABLED_CONTAINED },
  ),
  tinted: variant(
    TINTED,
    DISABLED_CONTAINED,
    { spec: TINTED, disabled: DISABLED_CONTAINED },
    { spec: FILLED, disabled: DISABLED_CONTAINED },
  ),
};
