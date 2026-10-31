/**
 * The Button family's component tokens (md.comp.button.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primary")` → `sys.color.primary`, resolved in the scope that
 * reads the button) or an explicit DERIVATION (`layer("onSurface", 0.38)` → the
 * disabled content). Sizes, shapes, elevation and springs are not tokens yet —
 * ./button reads them from ./tokens.json.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive button token sets (hub
 * `components/buttons/specs.md` snapshot 2026-05-21, cross-checked against
 * androidx material3 tokens v0_11_0: `ButtonTokens.kt` +
 * `{Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt` and
 * `ToggleButton.kt`). The hub wins on conflicts; deltas are recorded here and
 * in docs/tokens.md, never silently merged.
 *
 * - **filled/tonal/elevated**: disabled container `on-surface` @0.10, disabled
 *   content `on-surface` @0.38. androidx v0_11_0 uses `OnSurfaceVariant` @0.38
 *   for the disabled content — the hub says on-surface, hub applied.
 * - **outlined**: the border is `outline-variant` (baseline M3 used `md-outline`;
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
 *   md.comp.button.<variant>.toggle.{on,unselected,unselectedDisabled,
 *                                   selected,selectedDisabled}
 *
 * ## Animated slots (AnimatedNode-capable leaves)
 *
 * `outline` is the family's only ANIMATED leaf: its sole consumer is the
 * View's `borderColor`, which nsh animates, so a theme override may supply
 * an `AnimatedNode` (`TokenNode<AnimatedColor>`). Every other leaf stays
 * static (`string`): the container feeds the pre-composited `blend(...)`
 * hover/focus state-layer backgrounds, the content feeds the Canvas-drawn
 * Icon beside the label Text, and the state layer goes through `withAlpha`
 * (the Android ripple color), the ripple ink and the loading spinner.
 */

import type { ButtonVariant } from "./index";
import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  Derive,
  TokenDefault,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { ElevationLevel, RoleName } from "../../foundation/theme";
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

/** A color token default: a literal, a reference, or a derivation. */
type ColorDefault = TokenDefault<string | null>;

/** One row's four color slots (content and the state layer are never
 * transparent, so only the container and the outline admit null). The
 * outline is the row's animated slot (its `borderColor` consumer); the
 * rest are static (see the header's animated-slots note). */
interface Row {
  container: ColorDefault;
  content: TokenDefault<string>;
  stateLayer: TokenDefault<string>;
  outline: TokenDefault<AnimatedColor | null>;
}

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is the View's `borderColor` — nsh
 * animates that field, so the node passes through unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens. */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The disabled container/content pair every variant shares
 * (md.comp.button.*.disabled.container/content). */
const DISABLED_CONTAINER = layer("onSurface", 0.1);
const DISABLED_CONTENT = layer("onSurface", 0.38);

/** A row whose container/content are the shared disabled pair, with that
 * variant's own state layer and (outlined only) border. */
function disabledRow(stateLayer: RoleName, outline: RoleName | null): Row {
  return {
    container: DISABLED_CONTAINER,
    content: DISABLED_CONTENT,
    stateLayer: color(stateLayer),
    outline: outline === null ? null : animatedColor(outline),
  };
}

/** A disabled row whose container is the shared pair instead of transparent
 * (the selected outlined toggle fills when it disables selected). */
function filledDisabledRow(stateLayer: RoleName): Row {
  return {
    container: DISABLED_CONTAINER,
    content: DISABLED_CONTENT,
    stateLayer: color(stateLayer),
    outline: null,
  };
}

/** `md.comp.button.*` — the Button family's token definitions. */
export const BUTTON_TOKENS = {
  filled: {
    container: color("primary"),
    content: color("onPrimary"),
    stateLayer: color("onPrimary"),
    outline: null,
    disabled: disabledRow("onPrimary", null),
    toggle: {
      on: BUTTON_VARIANTS.filled.hasToggle,
      // A toggle-filled button RESTS surface-container/on-surface-variant.
      unselected: {
        container: color("surfaceContainer"),
        content: color("onSurfaceVariant"),
        stateLayer: color("onSurfaceVariant"),
        outline: null,
      },
      unselectedDisabled: disabledRow("onSurfaceVariant", null),
      selected: {
        container: color("primary"),
        content: color("onPrimary"),
        stateLayer: color("onPrimary"),
        outline: null,
      },
      selectedDisabled: filledDisabledRow("onPrimary"),
    },
  },
  tonal: {
    container: color("secondaryContainer"),
    content: color("onSecondaryContainer"),
    stateLayer: color("onSecondaryContainer"),
    outline: null,
    disabled: disabledRow("onSecondaryContainer", null),
    toggle: {
      on: BUTTON_VARIANTS.tonal.hasToggle,
      unselected: {
        container: color("secondaryContainer"),
        content: color("onSecondaryContainer"),
        stateLayer: color("onSecondaryContainer"),
        outline: null,
      },
      unselectedDisabled: disabledRow("onSecondaryContainer", null),
      selected: {
        container: color("secondary"),
        content: color("onSecondary"),
        stateLayer: color("onSecondary"),
        outline: null,
      },
      selectedDisabled: filledDisabledRow("onSecondary"),
    },
  },
  elevated: {
    container: color("surfaceContainerLow"),
    content: color("primary"),
    stateLayer: color("primary"),
    outline: null,
    disabled: disabledRow("primary", null),
    toggle: {
      on: BUTTON_VARIANTS.elevated.hasToggle,
      unselected: {
        container: color("surfaceContainerLow"),
        content: color("primary"),
        stateLayer: color("primary"),
        outline: null,
      },
      unselectedDisabled: disabledRow("primary", null),
      selected: {
        container: color("primary"),
        content: color("onPrimary"),
        stateLayer: color("onPrimary"),
        outline: null,
      },
      selectedDisabled: filledDisabledRow("onPrimary"),
    },
  },
  outlined: {
    container: null,
    content: color("onSurfaceVariant"),
    stateLayer: color("onSurfaceVariant"),
    outline: animatedColor("outlineVariant"),
    // A disabled outlined button keeps its border (its container stays
    // transparent, so the border is what remains).
    disabled: disabledRow("onSurfaceVariant", "outlineVariant"),
    toggle: {
      on: BUTTON_VARIANTS.outlined.hasToggle,
      unselected: {
        container: null,
        content: color("onSurfaceVariant"),
        stateLayer: color("onSurfaceVariant"),
        outline: animatedColor("outlineVariant"),
      },
      unselectedDisabled: disabledRow("onSurfaceVariant", "outlineVariant"),
      // Selected fills inverse-surface and drops the border.
      selected: {
        container: color("inverseSurface"),
        content: color("inverseOnSurface"),
        stateLayer: color("inverseOnSurface"),
        outline: null,
      },
      selectedDisabled: filledDisabledRow("inverseOnSurface"),
    },
  },
  text: {
    container: null,
    content: color("primary"),
    stateLayer: color("primary"),
    outline: null,
    disabled: disabledRow("primary", null),
    toggle: {
      // The hub: "There is no toggle text button".
      on: BUTTON_VARIANTS.text.hasToggle,
      // The rows exist so the tree's shape is uniform; `toggle.on` is false so
      // they are never read (and `selected` is a documented no-op).
      unselected: {
        container: null,
        content: color("primary"),
        stateLayer: color("primary"),
        outline: null,
      },
      unselectedDisabled: disabledRow("primary", null),
      selected: {
        container: null,
        content: color("primary"),
        stateLayer: color("primary"),
        outline: null,
      },
      selectedDisabled: filledDisabledRow("primary"),
    },
  },
};

/** The Button token tree's type (what ./button's color resolver reads). */
export type ButtonTokenTree = import("../../foundation/component-tokens").ComponentTokenTree<
  typeof BUTTON_TOKENS
>;
