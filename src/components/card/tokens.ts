/**
 * The Card family's component tokens (md.comp.card.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("surfaceContainerHighest")` → `sys.color.surfaceContainerHighest`,
 * resolved in the scope that reads the card) or an explicit DERIVATION
 * (`layer("surfaceVariant", 0.38)` → the filled disabled container). Geometry,
 * elevation, shapes and behavior stay in ./tokens.json — this file owns
 * the color tables only.
 *
 * Leaf contracts: the outlined border leaves (`outline`, `focusOutline`) are
 * `AnimatedColor` — their every consumer is a View `borderColor` slot, which
 * nsh animates, so a theme may override them with an `AnimatedNode`. Every
 * other leaf stays `StaticColor`: the containers/state layers also feed
 * `blend(...)` composites and the ripple/`withAlpha` pressed ink (md.comp.card
 * rows are shared by the flat hover/focus layers), and the disabled rows are
 * `withAlpha` derivations.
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
 *   Opacities resolve through `STATE_LAYER_OPACITY` in ./theme (hover 0.08 /
 *   focus 0.1 / pressed 0.1); hover/focus render as flat blends on the element
 *   and pressed renders as the ripple.
 * - **elevated disabled**: container `surface` @0.38. androidx composites that
 *   row over `DisabledContainerColor` ITSELF (surface@0.38 over surface — a
 *   self-composite; compositing a color over itself is that color, so
 *   `withAlpha(surface, 0.38)` is pixel-equal). No conflict.
 * - **filled disabled**: container `surface-variant` @0.38 (the exact hub row;
 *   `md-surface-variant` joined theme.json + ROLE_TOKEN on the coordinator's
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
 *   md.comp.card.<variant>.{container,stateLayer,outline,focusOutline}
 *   md.comp.card.<variant>.disabled.{container,outline}
 */

import { derive } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentTokenTree, Derive } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A STATIC reference to a system color role. Returning the NODE (not its
 * value) is what keeps the token a live reference instead of a copied string.
 * STATIC because the card's containers/state layers feed `blend(...)` state
 * composites, the non-Android ripple ink and the Android `android.ripple`
 * color (`withAlpha`) — none of which accept an AnimatedNode. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is a View `borderColor` — nsh animates
 * border colors, so the node passes through unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens. */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.card.*` — the Card family's color token definitions. */
export const CARD_TOKENS = {
  elevated: {
    container: color("surfaceContainerLow"),
    stateLayer: color("onSurface"),
    // Elevated cards have no border (the enabled/disabled outline rows are
    // absent from the set).
    outline: null,
    focusOutline: null,
    disabled: {
      container: layer("surface", 0.38),
      outline: null,
    },
  },
  filled: {
    container: color("surfaceContainerHighest"),
    stateLayer: color("onSurface"),
    outline: null,
    focusOutline: null,
    disabled: {
      // The exact hub row (themeGap RESOLVED 2026-10-30).
      container: layer("surfaceVariant", 0.38),
      outline: null,
    },
  },
  outlined: {
    container: color("surface"),
    stateLayer: color("onSurface"),
    outline: animatedColor("outlineVariant"),
    // FOCUS swaps the border to on-surface (the one per-state change).
    focusOutline: animatedColor("onSurface"),
    disabled: {
      // No outlined disabled.container row: the container keeps the enabled
      // surface.
      container: null,
      outline: layer("outline", 0.12),
    },
  },
};

/** The Card token tree's type (what ./card's color resolver reads). */
export type CardTokenTree = ComponentTokenTree<typeof CARD_TOKENS>;
