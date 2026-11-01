/**
 * The Card family's component tokens (`md.comp.<variant>Card.*`).
 *
 * The hub spells the variant as a PREFIX (`md.comp.filled-card`,
 * `md.comp.elevated-card`, `md.comp.outlined-card`), so each set is its own
 * component-token namespace (CARD_TOKEN_NAMES) rather than a child of one
 * `comp.card` tree. A theme registers/overrides them under those three names.
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.surfaceContainerHighest`, resolved in the scope
 * that reads the card), and every dimension leaf is nsh-native: the container
 * shape is a live `md.sys.shape.corner.medium` reference (a `borderRadius`
 * number), each elevation is a whole `md.sys.elevation.level*` row (dp +
 * `boxShadow`), and the state-layer / disabled opacities are numbers composed
 * with `withAlpha` at read time. `./tokens.json` keeps only the elevation
 * level rows, the border width and the (measurement, not token) paddings.
 *
 * Leaf contracts: `outline.color` (enabled / focus / pressed / disabled) is
 * `AnimatedColor | null` — its every consumer is a View `borderColor` slot,
 * which nsh animates, so a theme may override it with an `AnimatedNode`; the
 * disabled container/outline colors are `StaticColor` because the renderer
 * composes them with their `.opacity` token via `withAlpha`. Every other leaf
 * stays static: the containers and state layers feed `blend(...)` composites
 * and the ripple/`withAlpha` pressed ink.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 card token sets (hub
 * `components/cards/specs.md` snapshot 2026-05-18, cross-checked against
 * androidx material3: `Card.kt` — defaultCardColors / defaultElevatedCardColors
 * / defaultOutlinedCardColors composites, outlinedCardBorder,
 * CardElevation.shadowElevation — plus `tokens/FilledCardTokens.kt` v0_210,
 * `tokens/ElevatedCardTokens.kt` v0_210 and `tokens/OutlinedCardTokens.kt`
 * v0_192). The hub sets the requirements; androidx deltas are recorded here,
 * never silently merged.
 *
 * - **state layers**: `md.comp.*-card.(hover|focus|pressed).state-layer.color`
 *   is `md.sys.color.on-surface` in every set — the layer color is CONSTANT
 *   across interaction states (no checkbox/radio-style swapped pressed pairs).
 *   Opacities resolve through `md.sys.state.<state>.stateLayerOpacity` (hover
 *   0.08 / focus 0.1 / pressed 0.1) in the reading scope; hover/focus render as flat blends on the element
 *   and pressed renders as the ripple.
 * - **elevated disabled**: container `surface` @0.38. androidx composites that
 *   row over `DisabledContainerColor` ITSELF (surface@0.38 over surface — a
 *   self-composite; compositing a color over itself is that color, so
 *   `withAlpha(surface, 0.38)` is pixel-equal). No conflict.
 * - **filled disabled**: container `surface-variant` @0.38 (the exact hub row;
 *   `surfaceVariant` joined the baseline data + ROLE_TOKEN on the coordinator's
 *   2026-10-30 ruling, so the interim whole-card-opacity fallback is retired).
 *   androidx's `defaultCardColors` composites surfaceVariant@0.38 OVER the
 *   enabled container (surface-container-highest); the hub row itself is the
 *   applied value.
 * - **outlined**: the border is `outline-variant` at rest/hover/pressed and
 *   `on-surface` in FOCUS (the set's one per-state outline change); there is no
 *   outlined disabled.container row (the container stays the enabled `surface`)
 *   and the disabled border is `outline` @0.12. Two androidx quirks are
 *   recorded, not merged: `outlinedCardBorder` composites the disabled border
 *   over ELEVATEDCardTokens.ContainerColor (`surface-container-low` — the
 *   ELEVATED card's container; presumably a copy/paste, the outlined container
 *   is `surface`), and androidx keeps the enabled container when disabled
 *   (agreeing with the hub's absent row).
 * - The hub defines NO Expressive card forms beyond the classic trio
 *   (guidelines name only the container-transform motion pattern).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.<variant>Card.container.{color,elevation,shape}
 *   md.comp.<variant>Card.outline.{color,width}
 *   md.comp.<variant>Card.{hover,focus,pressed}.stateLayer.{color,opacity}
 *   md.comp.<variant>Card.{hover,focus,pressed}.container.elevation
 *   md.comp.<variant>Card.{hover,focus,pressed}.outline.color
 *   md.comp.<variant>Card.disabled.container.{color,elevation,opacity}
 *   md.comp.<variant>Card.disabled.outline.{color,opacity}
 */

import type { AnimatedColor, ComponentDefaults, StaticColor } from "../../foundation/component-tokens";
import type { BaseTheme, ElevationRow } from "../../foundation/material-theme";
import type { CornerToken, ElevationLevel, RoleName } from "../../foundation/theme";
import data from "./tokens.json";

/** One interaction row of a card set (`hover` / `focus` / `pressed`): the
 * state layer's color and opacity as SEPARATE tokens (the hub's shape) plus
 * the state's container elevation and border color. */
export interface CardStateTokenContract {
  stateLayer: { color: StaticColor; opacity: number };
  container: { elevation: ElevationRow };
  outline: { color: AnimatedColor | null };
}

/** One card set's PUBLIC contract (`md.comp.<variant>Card.*`): the hub's
 * container color/elevation/shape, the border, the three interaction rows and
 * the disabled rows.
 *
 * Value channels: `container.color`/`stateLayer.color` are `StaticColor`
 * because the card blends them for the flat hover/focus layers and the
 * `withAlpha` ripple/ink; `outline.color` (and the disabled border) is
 * `AnimatedColor | null` because it lands only in View `borderColor`;
 * `container.shape` is the resolved `borderRadius` number in pt, a live
 * reference to `md.sys.shape.corner.medium`; every elevation leaf is the
 * whole `md.sys.elevation.level*` row (dp + the nsh `boxShadow` channel).
 * `disabled.container.color: null` keeps the enabled container (the outlined
 * row's hub value). */
export interface CardVariantTokenContract {
  container: { color: StaticColor; elevation: ElevationRow; shape: number };
  outline: { color: AnimatedColor | null; width: number };
  hover: CardStateTokenContract;
  focus: CardStateTokenContract;
  pressed: CardStateTokenContract;
  disabled: {
    container: { color: StaticColor | null; elevation: ElevationRow; opacity: number };
    outline: { color: AnimatedColor | null; opacity: number };
  };
}

/** `md.comp.{filled,elevated,outlined}Card.*` — one contract per hub set. */
export interface CardTokenContract {
  elevated: CardVariantTokenContract;
  filled: CardVariantTokenContract;
  outlined: CardVariantTokenContract;
}

/** The non-color design data of one variant row in ./tokens.json. */
interface VariantData {
  elevation: {
    rest: ElevationLevel;
    hover: ElevationLevel;
    focus: ElevationLevel;
    pressed: ElevationLevel;
    disabled: ElevationLevel;
  };
  outlineWidth: number;
}

const VARIANTS = data.variant as unknown as Record<keyof CardTokenContract, VariantData>;
const CORNER = data.geometry.corner.shape as CornerToken;

/** The token namespace names of the three hub sets. The hub spells the
 * variant as a PREFIX (`md.comp.filled-card`), so each set is its own
 * component-token namespace rather than a child of `comp.card`. */
export const CARD_TOKEN_NAMES = {
  elevated: "elevatedCard",
  filled: "filledCard",
  outlined: "outlinedCard",
} as const;

function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

function elevationRef(level: ElevationLevel) {
  return (md: BaseTheme) => md.sys.elevation[level];
}

/** One card set: the container row, the outline, the three interaction rows
 * and the disabled rows, all built from ./tokens.json + the system roles. */
function variantTokens(
  variant: keyof CardTokenContract,
  containerRole: RoleName,
  disabled: { color: RoleName | null; outline: RoleName | null },
): ComponentDefaults<CardVariantTokenContract> {
  const v = VARIANTS[variant];
  const state = (
    kind: "hover" | "focus" | "pressed",
    outline: RoleName | null,
  ): ComponentDefaults<CardStateTokenContract> => ({
    stateLayer: {
      color: colorRef("onSurface"),
      opacity: (md) => md.sys.state[kind].stateLayerOpacity,
    },
    container: { elevation: elevationRef(v.elevation[kind]) },
    outline: { color: outline === null ? null : colorRef(outline) },
  });
  return {
    container: {
      color: colorRef(containerRole),
      elevation: elevationRef(v.elevation.rest),
      shape: (md) => md.sys.shape.corner[CORNER],
    },
    outline: {
      color: variant === "outlined" ? colorRef("outlineVariant") : null,
      width: v.outlineWidth,
    },
    hover: state("hover", variant === "outlined" ? "outlineVariant" : null),
    // The outlined set's ONE per-state border change: focus → on-surface.
    focus: state("focus", variant === "outlined" ? "onSurface" : null),
    pressed: state("pressed", variant === "outlined" ? "outlineVariant" : null),
    disabled: {
      container: {
        color: disabled.color === null ? null : colorRef(disabled.color),
        elevation: elevationRef(v.elevation.disabled),
        opacity: 0.38,
      },
      outline: {
        color: disabled.outline === null ? null : colorRef(disabled.outline),
        opacity: disabled.outline === null ? 0 : 0.12,
      },
    },
  };
}

/** `md.comp.<variant>Card.*` — the Card family's token definitions, CHECKED
 * against the contract above. */
export const CARD_TOKENS: ComponentDefaults<CardTokenContract> = {
  elevated: variantTokens("elevated", "surfaceContainerLow", {
    color: "surface",
    outline: null,
  }),
  filled: variantTokens("filled", "surfaceContainerHighest", {
    color: "surfaceVariant",
    outline: null,
  }),
  outlined: variantTokens("outlined", "surface", {
    color: null,
    outline: "outline",
  }),
};
