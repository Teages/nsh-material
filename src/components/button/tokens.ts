/**
 * The Button family's component tokens (md.comp.button.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.primary`, resolved in the scope that reads the
 * button) or an explicit DERIVATION
 * (`derive((md) => withAlpha(md.sys.color.onSurface(), 0.38))` → the disabled
 * content), and every non-color value is an nsh-native literal or a live
 * reference (`md.sys.shape.corner.*`, `md.sys.type.*`, `md.sys.motion.*`).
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
 *   md.comp.button.<variant>.{container,content,stateLayer,outline}
 *   md.comp.button.<variant>.disabled.{…}
 *   md.comp.button.<size>.container.{height,shape.round,shape.square}
 *   md.comp.button.<size>.selected.container.shape.{round,square}
 *   md.comp.button.<size>.pressed.container.{shape,cornerSize.motion.spring.*}
 *   md.comp.button.<size>.{leadingSpace,trailingSpace,iconLabelSpace,labelText}
 *   md.comp.button.<size>.icon.size / outlined.outline.width
 *   md.comp.button.<variant>.toggle.{on,unselected,unselectedDisabled,
 *                                   selected,selectedDisabled}
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contract is `ButtonTokenContract` below (declared before
 * the defaults; `BUTTON_TOKENS` is checked against it). `outline` is the
 * family's only ANIMATED leaf: its sole consumer is the View's `borderColor`,
 * which nsh animates, so a theme override may supply an `AnimatedNode`. Every
 * other leaf stays `StaticColor`: the container (DISABLED rows included —
 * the hover/focus blend reads whatever row `buttonColors` returns) feeds the
 * pre-composited `blend(...)` state-layer backgrounds, the content feeds the
 * Canvas-drawn Icon beside the label Text, and the state layer goes through
 * `withAlpha` (the Android ripple color), the ripple ink and the loading
 * spinner.
 */

import type { TextStyle } from "nsh";

import type { ButtonSize, ButtonVariant } from "./index";
import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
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
 * - `labelText` is the full nsh `TextStyle` fragment (`md.sys.type.<role>`).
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
            // md.sys.motion.spring.<scheme>.fastSpatial — one live reference,
            // never a copied number.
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
    iconLabelSpace: s.iconLabelSpace,
    leadingSpace: s.leadingSpace,
    trailingSpace: s.trailingSpace,
    labelText: (md) => md.sys.type[s.typeRole],
  };
}

/** One color row's PUBLIC value contract (the override surface of
 * `md.comp.button.<variant>.<row>.*`). Declared BEFORE the defaults; see the
 * header's leaf-contracts note for the per-slot classification. */
export interface ButtonRowContract {
  /** Static: `layeredBackground` passes it through `blend(...)`/`withAlpha`
   * for the hover/focus layers (disabled rows included). `null` =
   * transparent container (outlined/text). */
  container: StaticColor | null;
  /** Static: the Canvas-drawn Icon color beside the label Text. */
  content: StaticColor;
  /** Static: `withAlpha` (Android ripple), the ink ripple and the loading
   * spinner color. */
  stateLayer: StaticColor;
  /** The row's only animated slot → View `borderColor`; `null` = no
   * border. */
  outline: AnimatedColor | null;
}

/** The toggle rows of one variant (`<variant>.toggle.*`): `on` carries the
 * hub's "there is no toggle text button" fact, and the four rows are the
 * unselected/selected × enabled/disabled color sets. */
export interface ButtonToggleContract {
  on: boolean;
  unselected: ButtonRowContract;
  unselectedDisabled: ButtonRowContract;
  selected: ButtonRowContract;
  selectedDisabled: ButtonRowContract;
}

/** One variant's own row plus its disabled row and toggle rows. */
export interface ButtonVariantContract extends ButtonRowContract {
  disabled: ButtonRowContract;
  toggle: ButtonToggleContract;
}

/** `md.comp.button.*` — the Button family's PUBLIC value contract, the single
 * source for the component read (`useCompTokens<ButtonTokenContract>`), the
 * resolver tree (`ComponentTokenTree<ButtonTokenContract>`), the app's `md.comp.button.*` and its
 * overrides. Never derived from `typeof BUTTON_TOKENS`. */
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

/** The disabled container/content pair every variant shares
 * (md.comp.button.*.disabled.container/content). */
const DISABLED_CONTAINER = derive((md) => withAlpha(md.sys.color.onSurface(), 0.1));
const DISABLED_CONTENT = derive((md) => withAlpha(md.sys.color.onSurface(), 0.38));

/** A row whose container/content are the shared disabled pair, with that
 * variant's own state layer and (outlined only) border. */
function disabledRow(stateLayer: RoleName, outline: RoleName | null): ComponentDefaults<ButtonRowContract> {
  return {
    container: DISABLED_CONTAINER,
    content: DISABLED_CONTENT,
    stateLayer: (md) => md.sys.color[stateLayer],
    outline: outline === null ? null : (md) => md.sys.color[outline],
  };
}

/** A disabled row whose container is the shared pair instead of transparent
 * (the selected outlined toggle fills when it disables selected). */
function filledDisabledRow(stateLayer: RoleName): ComponentDefaults<ButtonRowContract> {
  return {
    container: DISABLED_CONTAINER,
    content: DISABLED_CONTENT,
    stateLayer: (md) => md.sys.color[stateLayer],
    outline: null,
  };
}

/** `md.comp.button.*` — the Button family's token definitions, CHECKED
 * against the contract above (a wrong or missing default is a compile
 * error; the public type never comes from `typeof BUTTON_TOKENS`). */
export const BUTTON_TOKENS: ComponentDefaults<ButtonTokenContract> = {
  xsmall: sizeTokens("xs"),
  small: sizeTokens("sm"),
  medium: sizeTokens("md"),
  large: sizeTokens("lg"),
  xlarge: sizeTokens("xl"),
  filled: {
    container: (md) => md.sys.color.primary,
    content: (md) => md.sys.color.onPrimary,
    stateLayer: (md) => md.sys.color.onPrimary,
    outline: null,
    disabled: disabledRow("onPrimary", null),
    toggle: {
      on: BUTTON_VARIANTS.filled.hasToggle,
      // A toggle-filled button RESTS surface-container/on-surface-variant.
      unselected: {
        container: (md) => md.sys.color.surfaceContainer,
        content: (md) => md.sys.color.onSurfaceVariant,
        stateLayer: (md) => md.sys.color.onSurfaceVariant,
        outline: null,
      },
      unselectedDisabled: disabledRow("onSurfaceVariant", null),
      selected: {
        container: (md) => md.sys.color.primary,
        content: (md) => md.sys.color.onPrimary,
        stateLayer: (md) => md.sys.color.onPrimary,
        outline: null,
      },
      selectedDisabled: filledDisabledRow("onPrimary"),
    },
  },
  tonal: {
    container: (md) => md.sys.color.secondaryContainer,
    content: (md) => md.sys.color.onSecondaryContainer,
    stateLayer: (md) => md.sys.color.onSecondaryContainer,
    outline: null,
    disabled: disabledRow("onSecondaryContainer", null),
    toggle: {
      on: BUTTON_VARIANTS.tonal.hasToggle,
      unselected: {
        container: (md) => md.sys.color.secondaryContainer,
        content: (md) => md.sys.color.onSecondaryContainer,
        stateLayer: (md) => md.sys.color.onSecondaryContainer,
        outline: null,
      },
      unselectedDisabled: disabledRow("onSecondaryContainer", null),
      selected: {
        container: (md) => md.sys.color.secondary,
        content: (md) => md.sys.color.onSecondary,
        stateLayer: (md) => md.sys.color.onSecondary,
        outline: null,
      },
      selectedDisabled: filledDisabledRow("onSecondary"),
    },
  },
  elevated: {
    container: (md) => md.sys.color.surfaceContainerLow,
    content: (md) => md.sys.color.primary,
    stateLayer: (md) => md.sys.color.primary,
    outline: null,
    disabled: disabledRow("primary", null),
    toggle: {
      on: BUTTON_VARIANTS.elevated.hasToggle,
      unselected: {
        container: (md) => md.sys.color.surfaceContainerLow,
        content: (md) => md.sys.color.primary,
        stateLayer: (md) => md.sys.color.primary,
        outline: null,
      },
      unselectedDisabled: disabledRow("primary", null),
      selected: {
        container: (md) => md.sys.color.primary,
        content: (md) => md.sys.color.onPrimary,
        stateLayer: (md) => md.sys.color.onPrimary,
        outline: null,
      },
      selectedDisabled: filledDisabledRow("onPrimary"),
    },
  },
  outlined: {
    container: null,
    content: (md) => md.sys.color.onSurfaceVariant,
    stateLayer: (md) => md.sys.color.onSurfaceVariant,
    outline: (md) => md.sys.color.outlineVariant,
    // A disabled outlined button keeps its border (its container stays
    // transparent, so the border is what remains).
    disabled: disabledRow("onSurfaceVariant", "outlineVariant"),
    toggle: {
      on: BUTTON_VARIANTS.outlined.hasToggle,
      unselected: {
        container: null,
        content: (md) => md.sys.color.onSurfaceVariant,
        stateLayer: (md) => md.sys.color.onSurfaceVariant,
        outline: (md) => md.sys.color.outlineVariant,
      },
      unselectedDisabled: disabledRow("onSurfaceVariant", "outlineVariant"),
      // Selected fills inverse-surface and drops the border.
      selected: {
        container: (md) => md.sys.color.inverseSurface,
        content: (md) => md.sys.color.inverseOnSurface,
        stateLayer: (md) => md.sys.color.inverseOnSurface,
        outline: null,
      },
      selectedDisabled: filledDisabledRow("inverseOnSurface"),
    },
  },
  text: {
    container: null,
    content: (md) => md.sys.color.primary,
    stateLayer: (md) => md.sys.color.primary,
    outline: null,
    disabled: disabledRow("primary", null),
    toggle: {
      // The hub: "There is no toggle text button".
      on: BUTTON_VARIANTS.text.hasToggle,
      // The rows exist so the tree's shape is uniform; `toggle.on` is false so
      // they are never read (and `selected` is a documented no-op).
      unselected: {
        container: null,
        content: (md) => md.sys.color.primary,
        stateLayer: (md) => md.sys.color.primary,
        outline: null,
      },
      unselectedDisabled: disabledRow("primary", null),
      selected: {
        container: null,
        content: (md) => md.sys.color.primary,
        stateLayer: (md) => md.sys.color.primary,
        outline: null,
      },
      selectedDisabled: filledDisabledRow("primary"),
    },
  },
};
