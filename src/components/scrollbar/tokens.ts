/**
 * The Scrollbar's component tokens (md.comp.scrollbar.*).
 *
 * These are the token DEFINITIONS: the thumb color is a REFERENCE to a system
 * role (`color("outline")` → `sys.color.outline`, resolved in the scope that
 * reads the scrollbar), the thumb opacity and the transparent track are
 * literals. Thickness, the thumb length clamp, the track insets and the fade
 * timings stay in ./tokens.json; the color columns are not in the
 * JSON any more.
 *
 * ## Where the rows come from
 *
 * m3.material.io has NO scrollbar page (catalog-only), so every row comes from
 * androidx material3 `Scrollbar.kt` / `NonInteractiveScrollbarDefaults`
 * (2026). No hub rows exist to invent:
 *
 * - **thumb**: `colorScheme.outline` at `ThumbOpacity` = 0.7f. The color and
 *   the opacity stay separate leaves because androidx publishes them as
 *   separate rows (the bottom-sheet scrim.color/opacity precedent); the
 *   renderer composes them with `withAlpha`.
 * - **track**: `Color.Transparent` — the default.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.scrollbar.thumb.{color,opacity}
 *   md.comp.scrollbar.track
 *
 * Leaf contracts: everything here stays `StaticColor` — the thumb color is
 * composed with `thumb.opacity` through `withAlpha` in the renderer (the
 * two androidx rows stay separate leaves by design), and the `track` leaf
 * is the transparent default the component documents rather than paints
 * (the painted track comes from the public `trackColor` prop, which lands
 * directly in a View `backgroundColor` and is typed `AnimatedColor`).
 */

import type { ComponentTokenTree } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** `md.comp.scrollbar.*` — the non-interactive scrollbar's token definitions. */
export const SCROLLBAR_TOKENS = {
  thumb: {
    // NonInteractiveScrollbarDefaults.thumbColor = colorScheme.outline.
    color: color("outline"),
    // NonInteractiveScrollbarDefaults.ThumbOpacity = 0.7f.
    opacity: 0.7,
  },
  // NonInteractiveScrollbarDefaults.trackColor = Color.Transparent.
  track: "transparent",
};

/** The Scrollbar token tree's type (what ./scrollbar's color resolver reads). */
export type ScrollbarTokenTree = ComponentTokenTree<typeof SCROLLBAR_TOKENS>;
